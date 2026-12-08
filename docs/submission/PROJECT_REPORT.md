# SwiftParcel — Courier Booking & Tracking System
**CHARUSAT | CSPIT / DEPSTAR | ITUE301: Advanced Web Development Frameworks (Set A)**  
**Student Roll Number:** `24IT115` | **Date:** 08/12/2026

---

## Table of Contents
1. Title Page
2. Abstract
3. Introduction
4. Problem Statement
5. Objectives
6. Functional Requirements
7. Non-Functional Requirements
8. Technology Stack
9. System Architecture
10. Backend Architecture
11. Frontend Architecture
12. Database Schema
13. API Documentation
14. Authentication and Authorization
15. Middleware
16. Parcel Charge Calculation
17. Parcel Status Workflow
18. Caching Implementation
19. EventEmitter Implementation
20. Lazy Loading
21. Testing Methodology
22. Actual Test Results
23. Performance Evaluation
24. Screenshots and Evidence References
25. Limitations
26. Future Enhancements
27. Conclusion

---

## 1. Title Page
- **Project Title:** SwiftParcel — Courier Booking & Tracking System
- **Course:** ITUE301: Advanced Web Development Frameworks (B.Tech. Semester 5, AY 2026-27)
- **Institution:** Charotar University of Science and Technology (CHARUSAT)
- **Set:** Set A
- **Roll Number:** `24IT115`

## 2. Abstract
SwiftParcel is a full-stack courier booking and parcel tracking web application built with React (Vite), Express.js, and MongoDB (Mongoose). It replaces manual phone bookings and spreadsheet tracking with role-based JWT authentication, server-side charge calculation, strict parcel status transitions, in-memory hub caching (`node-cache`), asynchronous event-driven notifications (`EventEmitter`), and route-level code splitting (`React.lazy` + `Suspense`).

## 3. Introduction
Regional courier operations require real-time visibility for customers, controlled status transitions for delivery agents, and low-latency responses for frequently accessed reference data such as hub lists. SwiftParcel addresses these needs using a decoupled REST API and single-page React client.

## 4. Problem Statement
SwiftParcel previously booked parcels over the phone and tracked them in a spreadsheet. Customers had no visibility into parcel status, delivery agents risked overwriting each other's updates, and the hub list slowed down during peak traffic.

## 5. Objectives
- Provide a React SPA with protected customer routes and a lazy-loaded agent panel.
- Expose a RESTful Express API with JWT authentication and role-based access control.
- Enforce Mongoose schema validation, indexing, and server-side business rules.
- Improve read performance with `node-cache` (60s TTL) and decouple SMS notifications using Node.js `EventEmitter`.

## 6. Functional Requirements
- Customer registration (forced `customer` role) and login.
- Hub listing and agent-only hub operational toggling.
- Parcel booking with operational hub check, server-side charge calculation, and tracking ID generation.
- Customer parcel listing, client-side status filtering, and self-cancellation (`booked` only).
- Agent-only forward-only parcel status updates.

## 7. Non-Functional Requirements
- Passwords hashed with `bcrypt` and never returned in API responses (`select: false`).
- Stateless JWT authentication (`1h` expiry).
- Structured JSON error responses without stack traces.
- Non-blocking `201` booking response while background notifications execute asynchronously.

## 8. Technology Stack
- **Frontend:** React 18.3.1, Vite 6.4.6, React Router DOM 6.28.0
- **Backend:** Node.js v24.14.1, Express.js 4.21.2
- **Database:** MongoDB Atlas with Mongoose 8.x
- **Security & Utilities:** `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`, `dotenv`, `cors`

## 9. System Architecture
```text
[React + Vite SPA (:5173)]  --HTTP/JSON + Bearer JWT-->  [Express.js API (:5000)]
                                                               |
            +--------------------------------------------------+--------------------------------------------------+
            |                                                  |                                                  |
     [node-cache (60s)]                                [MongoDB Atlas]                                  [EventEmitter]
     (hubs:all cache)                         (Customer, Hub, Parcel collections)                       (2s async SMS log)
```

## 10. Backend Architecture
Organized cleanly into `config/db.js`, `models/`, `middleware/`, `routes/`, `events/`, `listeners/`, `utils/`, `seed/`, `app.js`, and `server.js`.

## 11. Frontend Architecture
Organized into `context/AuthContext.jsx`, `components/` (`NavBar`, `ParcelCard`, `ProtectedRoute`), and `pages/` (`LoginPage`, `BookParcelPage`, `MyParcelsPage`, lazy-loaded `AgentPanel`).

## 12. Database Schema
All three collections use `{ timestamps: true }` and exact collection names:
- **`Customer`**: `name` (required), `email` (required, unique, lowercase), `password` (required, `select: false`), `phone`, `role` (`customer | agent | admin`, default `customer`).
- **`Hub`**: `name` (required), `city` (required), `pincode` (required, `/^\d{6}$/`), `isOperational` (Boolean, default `true`).
- **`Parcel`**: `trackingId` (required, unique), `customerId` (ref `Customer`), `originHubId` (ref `Hub`), `destinationCity` (required), `weightKg` (`0.1`–`30`), `serviceType` (`standard | express`), `charge` (`min: 0`), `status` (`booked | in-transit | out-for-delivery | delivered | cancelled`), compound index `{ customerId: 1, createdAt: -1 }`.

## 13. API Documentation
Exposes 8 core endpoints plus `/api/v1/health` under `/api/v1/` (Richardson Maturity Model Level 2). See `docs/API_DOCUMENTATION.md` for full contracts.

## 14. Authentication and Authorization
- `authGuard` verifies `Authorization: Bearer <token>` and attaches `req.user = { id, role }`.
- `authorize(...roles)` restricts routes to permitted roles (`403` otherwise).

## 15. Middleware
Pipeline order in `app.js`: `requestLogger` → `cors()` → `express.json()` → routers (`validateParcel` on `POST /parcels`) → `notFoundHandler` (`404`) → `errorHandler` (`ValidationError` → `400`, `11000` → `409`, `CastError` → `400`).

## 16. Parcel Charge Calculation
`charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))`.  
Derived live during render in `BookParcelPage.jsx` and recomputed authoritatively on the server in `parcelRoutes.js`.

## 17. Parcel Status Workflow
Forward-only `FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']`. Agents can only advance `nextIndex === currentIndex + 1`; any backward or skipped move returns `400`.

## 18. Caching Implementation
`GET /api/v1/hubs` caches results in `node-cache` (`stdTTL: 60`, key `hubs:all`) and sets `X-Cache: MISS` or `X-Cache: HIT`. `PATCH /api/v1/hubs/:id` deletes `hubs:all`.

## 19. EventEmitter Implementation
`events/parcelEvents.js` exports a singleton `ParcelEvents` instance. `POST /api/v1/parcels` emits `parcel-booked`, handled in `listeners/notificationListener.js` with a 2-second async delay and `try/catch` error isolation.

## 20. Lazy Loading
`AgentPanel` is imported via `React.lazy(() => import('./pages/AgentPanel'))` inside `<Suspense fallback={...}>`, producing a separate `1.95 kB` chunk loaded only when `/agent` is opened.

## 21. Testing Methodology
1. Automated unit & middleware tests (`npm test`, 4 suites).
2. Live E2E API verification against MongoDB Atlas (21 scenarios).
3. Headless Chrome browser E2E verification against Vite production preview (`npx vite preview`).

## 22. Actual Test Results
- `npm test`: **4 passed, 0 failed**.
- Live E2E API tests: **21/21 passed** (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
- Browser E2E: All 8 UI flows verified with `0` page errors.

## 23. Performance Evaluation
- `GET /api/v1/hubs`: `MISS` avg **33.03 ms** vs `HIT` avg **1.50 ms** (~22× faster).
- `POST /api/v1/parcels`: `201` logged in **77 ms**; `[NOTIFY] done` completed **2,006 ms** later.
- Vite build: `index-*.js` = **177.55 kB**, `AgentPanel-*.js` = **1.95 kB**.

## 24. Screenshots and Evidence References
See `docs/screenshots/` (`01_login_page.png` through `08_responsive_mobile_view.png`) and `docs/SCREENSHOT_INDEX.md`.

## 25. Limitations
- In-memory `node-cache` and in-process `EventEmitter` do not share state across multiple Node.js instances (requires Redis + message broker for horizontal scaling).
- Postman desktop and MongoDB Atlas Compass UI screenshots require manual capture by the student.

## 26. Future Enhancements
- Replace `node-cache` with Redis and `EventEmitter` with BullMQ.
- Add real-time parcel tracking timeline and SMS/email provider integration.

## 27. Conclusion
SwiftParcel meets all technical and architectural requirements of CHARUSAT ITUE301 Set A, with verified MongoDB Atlas persistence, security middleware, caching, asynchronous events, and lazy loading.
