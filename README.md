# SwiftParcel Courier Booking & Tracking System

**ITUE301 Advanced Web Development Frameworks — Set A**  
**Roll number:** 24DCE002 · **Batch:** A  
**Repository:** [Nayan0172/itue301-exam-24DCE002-A](https://github.com/Nayan0172/itue301-exam-24DCE002-A)

SwiftParcel is a full-stack courier booking and tracking application. Customers can book and view parcels, see calculated charges, and cancel a booking before it leaves the booked state. Agents can update hub availability and advance parcel delivery status. The React/Vite frontend uses an Express API backed by MongoDB and Mongoose.

## Technologies

- Frontend: React 18, Vite, React Router, Fetch API
- Backend: Node.js, Express 4, JWT, bcryptjs
- Database: MongoDB with Mongoose
- Supporting packages: node-cache, dotenv, cors, Supertest, Node.js test runner

## Features

- Customer login and protected customer/agent routes.
- Parcel booking with a live estimate and a server-calculated final charge.
- Parcel cards, status filters, and owner-only cancellation without refetching the list.
- Agent-only hub availability and forward-only parcel status updates.
- In-memory 60-second hub caching and asynchronous parcel-booked notification events.
- Idempotent seed data for three hubs, including one unavailable hub.
- Lazy-loaded agent page, input validation, structured API errors, and request timing logs.

## Project structure

```text
.
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   ├── models/                 # Customer, Hub, Parcel
│   ├── routes/
│   ├── scripts/                # seedHubs.js, measureCache.js
│   ├── test/api.test.js
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── src/components/
│   ├── src/context/AuthContext.jsx
│   ├── src/pages/
│   ├── src/services/api.js
│   ├── src/App.jsx
│   └── src/main.jsx
├── scripts/generate-report.py
├── 24DCE002_SetA_Report.pdf
├── .env.example
└── README.md
```

## Install and run

Requirements: Node.js 18 or later, npm, and a running local MongoDB service.

From the project root in PowerShell:

```powershell
npm install
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env` with:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=<a-long-random-private-secret>
```

Replace the JWT placeholder with a random value; for example, generate one with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `frontend/.env` to:

```dotenv
VITE_API_URL=http://localhost:5000/api/v1
```

Seed hubs once (re-running is safe):

```powershell
npm run seed
```

Start the API and frontend in separate terminals, both from the repository root:

```powershell
npm start
```

```powershell
npm run dev
```

Open the Vite URL printed in the frontend terminal, normally `http://localhost:5173`. To run checks:

```powershell
npm test
npm run build
npm audit
```

`npm test` connects to a uniquely named local test database and drops only that test database when the test finishes. Do not put real secrets in tracked files; `.env` files are ignored by Git.

### Register a customer and create an agent

Customer registration is available through `POST /api/v1/auth/register`. A successful registration always receives the `customer` role; the request cannot assign a privileged role.

Create an agent account separately in MongoDB after registering a user. For example, in `mongosh`:

```javascript
use swiftparcel
db.customers.updateOne(
  { email: "agent@example.com" },
  { $set: { role: "agent" } }
)
```

The agent can then sign in through the login page. Never promote an untrusted account.

## MongoDB

The default local database URI is `mongodb://127.0.0.1:27017/swiftparcel`. The same Mongoose schemas work with MongoDB Atlas; replace `MONGO_URI` with an Atlas URI and keep credentials only in the ignored backend `.env`.

The application defines three business collections:

- **Customer**: name, unique lowercase email, excluded-by-default password hash, optional phone, and `customer`/`agent`/`admin` role.
- **Hub**: name, city, six-digit pincode, and operational flag.
- **Parcel**: unique tracking ID, customer and hub references, destination, 0.1–30 kg weight, service, charge, and delivery status.

All schemas use Mongoose timestamps. Parcel also has the compound `{ customerId: 1, createdAt: -1 }` index. Mongoose schema validation is mapped to HTTP 400; duplicate-key error 11000 is mapped to HTTP 409. Responses do not expose password hashes or MongoDB internals.

The seed script upserts Ahmedabad Central Hub, Surat Distribution Hub, and Vadodara South Hub. The Vadodara hub is seeded as non-operational; repeat seeding preserves three hub documents instead of adding duplicates.

## API contract

All endpoints are under `/api/v1`. Protected requests use `Authorization: Bearer <JWT>`. Login tokens expire after one hour.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a customer (role is always customer). |
| POST | `/auth/login` | Public | Verify credentials and return JWT/customer details. |
| GET | `/hubs` | Public | List hubs; cached for 60 seconds. |
| PATCH | `/hubs/:id` | Agent | Set `isOperational` to a boolean and invalidate the hub cache. |
| POST | `/parcels` | Customer | Validate and book a parcel; server computes charge and tracking ID. |
| GET | `/parcels/my` | Customer | List the signed-in customer’s newest parcels with populated hub name/city. |
| PATCH | `/parcels/:id/cancel` | Owner customer | Cancel only a parcel still in `booked` status. |
| PATCH | `/parcels/:id/status` | Agent | Advance exactly one step in the delivery lifecycle. |

### Authentication, authorization, and middleware

Passwords are hashed with bcryptjs. Login signs a one-hour JWT containing the customer ID and role. `authGuard` verifies Bearer tokens and attaches `{ id, role }`; `authorize` enforces customer/agent access. Registration ignores any client-provided role.

Middleware is mounted in this order: request logger, JSON parser, API routers, JSON 404 handler, and final JSON error handler. The logger uses the response `finish` event and prints method, full path, status, and elapsed milliseconds. Validation errors return 400, duplicate keys 409, missing/invalid/expired JWTs 401, and role/ownership denials 403. Stack traces are not sent to clients.

### Parcel rules

- The API validates non-empty destination, numeric weight from 0.1 through 30 kg, and `standard` or `express` service before querying MongoDB.
- Booking requires an existing operational origin hub. The server ignores a submitted charge and computes `Math.round(50 + 20 × weightKg)` for standard or `Math.round((50 + 20 × weightKg) × 1.5)` for express.
- A tracking ID uses the `SP` prefix, timestamp, and random digits. A new parcel is saved as `booked`.
- Customers see only their own parcels. Owners may cancel only while status is `booked`.
- Agents may progress only `booked → in-transit → out-for-delivery → delivered`. Backward, skipped, delivered-again, and cancelled-parcel transitions are rejected.

## Richardson Maturity Model

SwiftParcel’s API is **Level 2**: it exposes resource-based URLs for customers’ parcels and hubs and uses HTTP methods such as GET, POST, and PATCH with appropriate status codes.  
It does not implement Level 3 hypermedia controls; clients use the documented routes and status transitions.

## Lazy loading and bundle measurements

`AgentPanel` is imported with `React.lazy()` and rendered inside `Suspense` with the “Loading agent tools…” fallback. The production build creates an independent AgentPanel JavaScript chunk. The comparison below was built from the same application source with the page temporarily imported eagerly for the baseline, and lazily for the final measurement.

| Build | Main JavaScript bundle | Separate AgentPanel chunk |
|---|---:|---:|
| Before lazy loading | 196.31 kB (64.33 kB gzip) | No |
| After lazy loading | 197.35 kB (64.81 kB gzip) | 0.35 kB (0.23 kB gzip) |

For this very small placeholder page, the lazy-loader overhead makes the entry bundle 1.04 kB larger; the 0.35 kB AgentPanel chunk is deferred until the `/agent` route is opened. The measurements show code splitting, not a reduction in total bytes for this small component.

## Hub cache measurements

Three MISS requests and three HIT requests were measured against the local MongoDB-backed API using the Node/Supertest loopback harness (`npm run measure:cache --workspace backend`). The script clears `hubs:all` before each MISS, confirms the `X-Cache` response header, and records actual elapsed request times; results are local-environment observations, not Postman measurements.

| Request | Response time |
|---|---:|
| MISS 1 | 30.41 ms |
| MISS 2 | 5.91 ms |
| MISS 3 | 4.84 ms |
| **Average MISS** | **13.72 ms** |
| HIT 1 | 2.87 ms |
| HIT 2 | 2.59 ms |
| HIT 3 | 2.45 ms |
| **Average HIT** | **2.64 ms** |

In this local run, cache hits were faster on average because they served the hub list from node-cache rather than querying MongoDB; these timings are environment-specific.

### Event-driven notification

After a parcel is saved, the API emits `parcel-booked` with tracking ID, destination, and customer email. A shared `EventEmitter` listener logs `[NOTIFY] start`, waits two seconds to simulate an SMS, then logs `[NOTIFY] done`; errors are caught in the listener. The event work is not awaited by the HTTP handler.

Actual integration-test console excerpt (timestamps UTC):

```text
[2026-12-08T08:45:25.469Z] [NOTIFY] start SP1796719525463170367
[POST] [/api/v1/parcels] [201] [11 ms]
[2026-12-08T08:45:27.474Z] [NOTIFY] done SP1796719525463170367
```

### Scaling analysis

With three backend instances, each process has its own node-cache, so hub updates can leave other instances serving stale, inconsistent entries.  
In-process EventEmitter notifications exist only in the process that handled the booking and are not shared across instances.  
Use Redis for shared cache invalidation/data and RabbitMQ or Redis Streams for durable, shared background jobs.  
These shared services let API instances remain stateless and interchangeable behind the load balancer.

## Verification and testing

The executed backend integration test covers registration, duplicate registration (409), password login, invalid credentials, missing/invalid/expired JWTs, customer/agent authorization, hub caching and invalidation, invalid and non-operational hub bookings, server-side charge calculation, customer parcel listing and hub population, parcel ownership, cancellation rules, status progression/rejection, invalid ObjectId, Mongoose pincode validation, and 404 handling. The test also observed notification completion after the 201 response logger entry.

Verified in this workspace:

- `npm test`: passed against local MongoDB; 1 integration scenario passed with the listed endpoint assertions.
- `npm run build`: passed; AgentPanel emitted as a separate chunk.
- `npm audit`: zero known vulnerabilities at install/audit time.
- Local MongoDB service: running; the idempotent seed script left three hub records after a repeat run.
- Live HTTP smoke checks: Vite served the frontend and `GET /api/v1/hubs` returned 200 with three hubs.

The browser automation runner was unavailable because its Chromium executable was not installed. No Postman/Thunder Client or MongoDB Compass screenshots were captured. The PDF includes labeled screenshot placeholders and the capture steps below; do not treat them as captured evidence.

## Screenshot evidence checklist

Capture genuine screenshots and replace the labeled placeholders in the report when those desktop tools are available:

1. **My parcels/cards/filter:** sign in with a customer who has bookings, open `/my-parcels`, show cards, coloured badges, and the status filter.
2. **Booking 201:** in Postman/Thunder Client send `POST http://localhost:5000/api/v1/parcels` with a customer Bearer token and valid hub ID; capture the 201 response and tracking ID.
3. **Validation error:** send a booking with invalid weight or a non-operational hub; capture the 400 response.
4. **Build chunk:** run `npm run build` and capture the terminal output showing `AgentPanel-*.js`.
5. **Lazy network request:** in browser DevTools Network, enable Slow 3G, load a non-agent page and record requests; then open `/agent` as an agent and capture the AgentPanel chunk request appearing only at that time.
6. **Cache headers:** request `GET /api/v1/hubs` twice in Postman/Thunder Client; capture `X-Cache: MISS` and then `X-Cache: HIT`.
7. **Notification ordering:** capture backend console output showing the POST 201 request log before `[NOTIFY] done`.
8. **MongoDB document:** create a parcel through the API, open MongoDB Compass at `swiftparcel.parcels`, and capture the saved document (hide credentials/personal data).

## Repository

The submission repository is public: [https://github.com/Nayan0172/itue301-exam-24DCE002-A](https://github.com/Nayan0172/itue301-exam-24DCE002-A). Check the `main` branch commit history for the final submission commit SHA.
