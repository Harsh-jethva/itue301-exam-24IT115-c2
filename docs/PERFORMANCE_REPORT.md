# SwiftParcel Performance Report

## 1. Test Environment
- **OS:** Windows 11
- **Runtime:** Node.js v24.14.1
- **Database:** MongoDB Atlas (3-node replica set)
- **Cache:** `node-cache` (in-memory, `stdTTL: 60` seconds, key `hubs:all`)
- **Frontend Bundler:** Vite 6.4.6

---

## 2. `GET /api/v1/hubs` Cache Performance (Measured Live)

Three `X-Cache: MISS` requests (after startup and after `PATCH /api/v1/hubs/:id` cache invalidations) and three `X-Cache: HIT` requests were measured against the running backend connected to MongoDB Atlas:

| Request # | `X-Cache: MISS` Client Time (ms) | `X-Cache: MISS` Server Time (ms) | `X-Cache: HIT` Client Time (ms) | `X-Cache: HIT` Server Time (ms) |
| --- | ---: | ---: | ---: | ---: |
| 1 | 48.26 ms | 46 ms | 1.60 ms | 1 ms |
| 2 | 22.68 ms | 23 ms | 1.39 ms | 0 ms |
| 3 | 28.14 ms | 27 ms | 1.51 ms | 1 ms |
| **Average** | **33.03 ms** | **32.0 ms** | **1.50 ms** | **0.67 ms** |

**Interpretation:** `X-Cache: HIT` responses are ~22× faster on the client (and nearly instantaneous on the server) because `node-cache` serves the hub array directly from memory, eliminating the MongoDB Atlas network round-trip and query execution.

---

## 3. Asynchronous EventEmitter Performance (Measured Live)

From the live backend console log during `POST /api/v1/parcels`:

```text
[NOTIFY] start | 2026-12-08T10:11:04.168Z | Sending SMS for SP1796724664116425 to Mumbai (qa_1796724663413@swiftparcel.test)
[POST] [/api/v1/parcels] [201] [77 ms]
...
[NOTIFY] done  | 2026-12-08T10:11:06.174Z | SMS sent for SP1796724664116425
```

The HTTP `201 Created` response completed in **77 ms**, while the simulated 2-second SMS notification finished asynchronously **2,006 ms** later (`10:11:06.174Z`) without blocking the API caller.

---

## 4. Frontend Bundle Size & Lazy Loading

Output from `npm run build` (`vite build`):

| Artifact | Raw Size | Gzip Size | Purpose |
| --- | ---: | ---: | --- |
| `dist/index.html` | 0.43 kB | 0.30 kB | Entry HTML |
| `dist/assets/index-DJ8RjB3N.css` | 3.97 kB | 1.34 kB | Application styles |
| `dist/assets/index-tDvI8zWL.js` | 177.55 kB | 57.58 kB | Main customer bundle |
| `dist/assets/AgentPanel-Dg7dOuqu.js` | **1.95 kB** | **0.93 kB** | Lazy-loaded `AgentPanel` chunk |

`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` inside `<Suspense>`. Customers browsing `/`, `/book`, and `/my-parcels` never download `AgentPanel-*.js`; it is fetched only when an authenticated `agent` opens `/agent`.

---

## 5. Limitations
- `node-cache` and `EventEmitter` are in-process and suited for a single Node.js instance; horizontal scaling across multiple instances requires Redis and a distributed message queue (e.g., BullMQ/RabbitMQ).
