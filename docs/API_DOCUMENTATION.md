# SwiftParcel API Documentation

**Base URL:** `http://localhost:5000/api/v1`  
**API Maturity:** Richardson Maturity Model Level 2 (Resource URIs, HTTP Verbs, Semantic Status Codes)

---

## 1. Health Check

### `GET /api/v1/health`
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "status": "ok",
    "db": "connected"
  }
  ```

---

## 2. Authentication (`/api/v1/auth`)

### `POST /api/v1/auth/register`
- **Access:** Public
- **Notes:** Hashes password with `bcrypt` (10 salt rounds). Ignores any `role` sent by the client and always sets `role: "customer"`. Never returns password hash.
- **Request Body:**
  ```json
  {
    "name": "Harsh Jethva",
    "email": "harsh@example.com",
    "password": "Password@123",
    "phone": "9876543210"
  }
  ```
- **Success (`201 Created`):**
  ```json
  {
    "success": true,
    "data": {
      "id": "6755...",
      "name": "Harsh Jethva",
      "email": "harsh@example.com",
      "phone": "9876543210",
      "role": "customer"
    }
  }
  ```
- **Errors:** `400` (password < 6 chars or Mongoose `ValidationError`), `409` (`Email is already registered`).

### `POST /api/v1/auth/login`
- **Access:** Public
- **Notes:** Verifies password with `bcrypt.compare()` and issues a JWT containing `{ id, role }` with `expiresIn: '1h'`.
- **Request Body:**
  ```json
  {
    "email": "harsh@example.com",
    "password": "Password@123"
  }
  ```
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "token": "<jwt-token>",
    "customer": {
      "id": "6755...",
      "name": "Harsh Jethva",
      "email": "harsh@example.com",
      "phone": "9876543210",
      "role": "customer"
    }
  }
  ```
- **Errors:** `400` (missing email/password), `401` (`Invalid email or password`).

---

## 3. Hubs (`/api/v1/hubs`)

### `GET /api/v1/hubs`
- **Access:** Public
- **Caching:** Cached in `node-cache` under key `hubs:all` with 60-second TTL. Sets `X-Cache: MISS` (MongoDB) or `X-Cache: HIT` (cache).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "data": [
      {
        "_id": "6b17...",
        "name": "Anand Central Hub",
        "city": "Anand",
        "pincode": "388001",
        "isOperational": true
      }
    ]
  }
  ```

### `PATCH /api/v1/hubs/:id`
- **Access:** Protected (`authGuard`, `authorize('agent')`)
- **Notes:** Toggles `isOperational` and invalidates `hubs:all` cache key.
- **Success (`200 OK`):** `{ "success": true, "data": { ...updatedHub } }`
- **Errors:** `400` (`CastError` on invalid ObjectId), `401` (missing/invalid JWT), `403` (role is not `agent`), `404` (`Hub not found`).

---

## 4. Parcels (`/api/v1/parcels`)

### `POST /api/v1/parcels`
- **Access:** Protected (`authGuard`, `authorize('customer')`, `validateParcel`)
- **Business Rules:**
  - Rejects (`400`) if `originHubId` does not exist or `isOperational === false`.
  - Computes `charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))` on the server, ignoring any client-supplied `charge`.
  - Generates unique `trackingId` (`SP` + timestamp + 3 random digits).
  - Emits `parcel-booked` asynchronously on `parcelEvents` and returns `201` immediately without waiting for the 2-second SMS listener.
- **Request Body:**
  ```json
  {
    "originHubId": "6b17d2e2ccc11acdc8c025ec",
    "destinationCity": "Mumbai",
    "weightKg": 2,
    "serviceType": "express"
  }
  ```
- **Success (`201 Created`):** `{ "success": true, "data": { ...parcel, "charge": 135, "status": "booked" } }`
- **Errors:** `400` (validation/hub not operational), `401`, `403`.

### `GET /api/v1/parcels/my`
- **Access:** Protected (`authGuard`, `authorize('customer')`)
- **Notes:** Filters by `customerId: req.user.id`, sorts newest first (`{ createdAt: -1 }`), and populates `originHubId` (`name`, `city`).
- **Success (`200 OK`):** `{ "success": true, "data": [ ...parcels ] }`

### `PATCH /api/v1/parcels/:id/cancel`
- **Access:** Protected (`authGuard`) — Owner only
- **Notes:** Accepts MongoDB `_id` or `trackingId`. Returns `403` if `parcel.customerId !== req.user.id`. Returns `400` if `parcel.status !== 'booked'`.
- **Success (`200 OK`):** `{ "success": true, "data": { ...parcel, "status": "cancelled" } }`

### `PATCH /api/v1/parcels/:id/status`
- **Access:** Protected (`authGuard`, `authorize('agent')`)
- **Business Rules:** Enforces forward-only status flow: `['booked', 'in-transit', 'out-for-delivery', 'delivered']`. Any backward or skipped transition returns `400`.
- **Request Body:** `{ "status": "in-transit" }`
- **Success (`200 OK`):** `{ "success": true, "data": { ...parcel, "status": "in-transit" } }`
