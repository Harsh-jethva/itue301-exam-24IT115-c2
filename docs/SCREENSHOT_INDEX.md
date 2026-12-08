# SwiftParcel Screenshot & Evidence Index

## 1. Captured Genuine Browser Screenshots (`docs/screenshots/`)

| Filename | Description | Requirement Proved | Status |
| --- | --- | --- | --- |
| `01_login_page.png` | Login & Register page at `/` | Task 1: `LoginPage` & `/` route | Captured |
| `02_parcel_booking_form.png` | `BookParcelPage` with hub dropdown & live `Estimated charge: ₹135` | Task 1: Controlled inputs + derived estimate | Captured |
| `03_parcel_booked_success.png` | `BookParcelPage` showing server-returned `trackingId` | Task 2: `POST /api/v1/parcels` integration | Captured |
| `04_my_parcels_page.png` | `MyParcelsPage` showing `ParcelCard`s with coloured status pills, `EXPRESS` tag, `Cancel` button | Task 1 & 2: `ParcelCard`, `GET /parcels/my` | Captured |
| `05_my_parcels_filtered.png` | `MyParcelsPage` filtered by `booked` via client-side dropdown | Task 2: Client-side `.filter()` dropdown | Captured |
| `06_parcel_cancelled.png` | `MyParcelsPage` after clicking `Cancel` (status updated to `cancelled` in state) | Task 2: `PATCH /parcels/:id/cancel` state update | Captured |
| `07_agent_panel_lazy_loaded.png` | `AgentPanel` loaded via `React.lazy` + `Suspense` under Slow 3G CDP throttling | Task 2: Lazy loading & `agent` role guard | Captured |
| `08_responsive_mobile_view.png` | `MyParcelsPage` rendered at 390×844 mobile viewport | Frontend responsive layout | Captured |

## 2. Screenshots Requiring Manual Capture by Student

The following desktop/cloud UI screenshots cannot be captured authentically without your interactive Postman desktop session, MongoDB Atlas/Compass login, or Chrome DevTools UI:

| Expected Screenshot (Exam Report) | Status | How to Capture |
| --- | --- | --- |
| Postman: `POST /api/v1/parcels` returning `201` | **Missing (Manual Capture Required)** | Import `docs/postman/SwiftParcel_API_Collection.json` in Postman and screenshot the `201` response. |
| Postman: `400` or `409` error response (Task 4) | **Missing (Manual Capture Required)** | Run `POST /auth/register` twice (`409`) or `POST /parcels` invalid (`400`) in Postman and screenshot. |
| Postman: `GET /api/v1/hubs` `X-Cache: MISS` & `HIT` headers | **Missing (Manual Capture Required)** | Run `GET /hubs` in Postman, open the **Headers** tab, and screenshot `X-Cache: MISS` then `HIT`. |
| Vite Build Output + DevTools Network tab (Slow 3G) | **Partially Captured** | Build output & CDP Slow 3G chunk loading verified in `PERFORMANCE_REPORT.md`; capture a DevTools UI screenshot if required by faculty. |
| Backend Console Log (`[POST] ... [201]` before `[NOTIFY] done`) | **Captured as Text Log** | Exact console log recorded in `TEST_REPORT.md` & `PERFORMANCE_REPORT.md`; screenshot your terminal window if needed. |
| MongoDB Compass / Atlas showing a saved `Parcel` document | **Missing (Manual Capture Required)** | Open MongoDB Atlas / Compass → `Parcel` collection and screenshot a saved document. |
