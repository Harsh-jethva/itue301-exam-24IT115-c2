# SwiftParcel Test Report

## 1. Test Environment
- **OS:** Windows 11
- **Backend:** Node.js v24.14.1, Express.js 4.21.2, Mongoose 8.x, MongoDB Atlas
- **Frontend:** React 18.3.1, Vite 6.4.6, React Router 6.28.0
- **Automated Unit/Integration Suite:** `node --test tests/backend.test.js`
- **Live E2E API Suite:** Executed against `http://localhost:5000/api/v1` connected to MongoDB Atlas

---

## 2. Automated Backend Test Suite (`npm test`)

| # | Test Case | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| 1 | Mongoose schema validations (`Customer`, `Hub`, `Parcel`) | Invalid pincode, weight > 30, invalid enum rejected; email lowercased | All assertions passed (`5.05 ms`) | PASS |
| 2 | `authGuard`, `authorize`, `validateParcel`, 404 & `errorHandler` | `404` unknown route, `401` missing token, `403` wrong role, `400` invalid parcel | All assertions passed (`53.24 ms`) | PASS |
| 3 | Hub caching (`MISS` → `HIT` → `PATCH` invalidation → `MISS`) | `X-Cache` transitions `MISS` → `HIT` → `MISS` | All assertions passed (`11.24 ms`) | PASS |
| 4 | Parcel charge rule, EventEmitter, cancel & status transitions | 2 kg express = `₹135`, non-owner cancel `403`, skip status `400`, valid move `200`, late cancel `400` | All assertions passed (`9.96 ms`) | PASS |

**Summary:** `4 passed, 0 failed` (`776.22 ms`).

---

## 3. Live End-to-End API Test Results (Against MongoDB Atlas)

| # | Endpoint & Scenario | Expected HTTP | Actual HTTP | Response Time | Status |
|---|---|---|---|---|---|
| 1 | `GET /api/v1/health` | `200` | `200` | `38.37 ms` | PASS |
| 2 | `GET /api/v1/hubs` (Cache MISS #1) | `200`, `X-Cache: MISS` | `200`, `X-Cache: MISS` | `48.26 ms` | PASS |
| 3 | `GET /api/v1/hubs` (Cache HIT #1–#3) | `200`, `X-Cache: HIT` | `200`, `X-Cache: HIT` | `1.39–1.60 ms` | PASS |
| 4 | `POST /api/v1/auth/register` (role `'admin'` ignored) | `201`, `role: 'customer'` | `201`, `role: 'customer'` | `105.32 ms` | PASS |
| 5 | `POST /api/v1/auth/register` (duplicate email) | `409` | `409` | `353.89 ms` | PASS |
| 6 | `POST /api/v1/auth/login` (invalid password) | `401` | `401` | `95.11 ms` | PASS |
| 7 | `POST /api/v1/auth/login` (valid customer) | `200`, JWT returned | `200`, JWT returned | `81.78 ms` | PASS |
| 8 | `GET /api/v1/parcels/my` (missing token) | `401` | `401` | `3.37 ms` | PASS |
| 9 | `POST /api/v1/parcels` (invalid body) | `400` | `400` | `2.65 ms` | PASS |
| 10 | `POST /api/v1/parcels` (non-operational hub) | `400` | `400` | `36.31 ms` | PASS |
| 11 | `POST /api/v1/parcels` (2 kg express, client `charge: 1` ignored) | `201`, `charge: 135` | `201`, `charge: 135` | `77.39 ms` | PASS |
| 12 | `POST /api/v1/parcels` (3 kg standard) | `201`, `charge: 110` | `201`, `charge: 110` | `71.79 ms` | PASS |
| 13 | `GET /api/v1/parcels/my` (authenticated customer) | `200`, sorted newest first | `200`, array returned | `48.60 ms` | PASS |
| 14 | `PATCH /api/v1/parcels/:id/cancel` (owner, `booked`) | `200`, `status: 'cancelled'` | `200`, `status: 'cancelled'` | `48.81 ms` | PASS |
| 15 | `PATCH /api/v1/parcels/:id/cancel` (already cancelled) | `400` | `400` | `24.23 ms` | PASS |
| 16 | `POST /api/v1/auth/login` (agent) | `200`, `role: 'agent'` | `200`, `role: 'agent'` | `75.27 ms` | PASS |
| 17 | `PATCH /api/v1/parcels/:id/status` (skip `booked` → `delivered`) | `400` | `400` | `27.97 ms` | PASS |
| 18 | `PATCH /api/v1/parcels/:id/status` (`booked` → `in-transit`) | `200`, `status: 'in-transit'` | `200`, `status: 'in-transit'` | `67.85 ms` | PASS |
| 19 | `PATCH /api/v1/hubs/:id` (toggle + cache invalidation) | `200`, next GET is `MISS` | `200`, next GET is `MISS` | `52.08 ms` | PASS |
| 20 | `PATCH /api/v1/hubs/invalid-id` (`CastError`) | `400` | `400` | `1.87 ms` | PASS |
| 21 | `GET /api/v1/unknown-route` | `404` | `404` | `0.58 ms` | PASS |

---

## 4. Remaining Known Environmental Notes
- On this Windows 11 network path, individual TLS handshakes to MongoDB Atlas occasionally experience transient `SSL alert number 80`. `config/db.js` handles startup retries automatically (up to 5 attempts) without disabling TLS verification.
