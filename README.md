# Event Ticket Booking System

A full-stack Event Ticket Booking System built as a TDD kata with a TypeScript/Express + SQLite API and a React + Tailwind single-page application.

Users can register, sign in, discover upcoming events, filter them by name/venue/category/date/price, book tickets, and cancel their own bookings. Administrators can create, update, and delete events and top up seat inventory.

---

## 1. Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js 22, TypeScript, Express 4 |
| Database | SQLite (file-based, real on-disk database via `better-sqlite3`) |
| Auth | JWT access tokens (`jsonwebtoken`) + bcrypt password hashing |
| Validation | Zod schemas at the HTTP boundary |
| Frontend | React 18, TypeScript, React Router 6, Tailwind CSS 3, Vite 6, lucide-react |
| Backend tests | Jest + Supertest (HTTP-level integration tests against a real SQLite file per suite) |
| Frontend tests | Vitest + Testing Library + jsdom |

### Architecture

```
backend/src
├── app.ts                  # Express app factory (database injected for tests)
├── server.ts               # Process entry point (creates DB, seeds admin, listens)
├── config/env.ts           # Environment loading + validation
├── db/
│   ├── database.ts         # Connection + schema (users, events, bookings)
│   └── seed.ts             # Admin bootstrap + demo event seed script
├── errors/AppError.ts      # Typed HTTP errors
├── middleware/
│   ├── auth.ts             # Bearer-token authentication + admin guard
│   └── errorHandler.ts     # Consistent { error: { message, code } } responses
├── modules/
│   ├── auth/               # Schemas, service, routes
│   ├── users/              # User repository
│   ├── events/             # Schemas, repository, service, routes
│   └── bookings/           # Schemas, repository, service, routes
├── types/                  # Domain models + Express request augmentation
└── utils/                  # JWT, async wrapper, IDs, SQLite helpers

frontend/src
├── App.tsx                 # Route tree
├── context/AuthContext.tsx # Session persistence + login/register/logout
├── lib/api.ts              # Typed fetch client + ApiError
├── lib/format.ts           # Currency/date formatting + start-time helpers
├── components/             # Layout, route guards, modal, banners, event card, booking modal
└── pages/                  # Home, Login, Register, Dashboard, My bookings, Admin events
```

The backend follows a layered, SOLID-friendly shape: routes parse/validate input, services own business rules, repositories own SQL. Business invariants that touch seat counts run inside SQLite transactions.

---

## 2. Local setup

### Prerequisites

- Node.js 20+ (tested on 22.17)
- npm 10+

### Backend

```bash
cd backend
npm install
copy .env.example .env        # Windows (cp .env.example .env on macOS/Linux)
npm run seed                  # creates the admin account + demo events
npm run dev                   # http://localhost:4000
```

Environment variables (`backend/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `NODE_ENV` | `development` | Selects dev/test database |
| `DATABASE_PATH` | `./data/dev.db` | SQLite file for development |
| `TEST_DATABASE_PATH` | `./data/test.db` | SQLite file for tests |
| `JWT_SECRET` | `dev-secret-change-me` | Token signing secret |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `ADMIN_NAME` | `System Admin` | Seeded admin name |
| `ADMIN_EMAIL` | `admin@events.local` | Seeded admin email |
| `ADMIN_PASSWORD` | `AdminPassword123!` | Seeded admin password |

Useful scripts:

```bash
npm run dev            # tsx watch server
npm run build          # tsc -> dist/
npm start              # run compiled server
npm test               # Jest integration suite
npm run test:coverage  # Jest + coverage report
npm run seed           # idempotent admin + demo events
```

### Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api to :4000)
```

Useful scripts:

```bash
npm run dev            # Vite dev server
npm run build          # type-check + production build
npm test               # Vitest suite
npm run test:watch     # watch mode
```

Demo credentials after seeding:

- **Admin:** `admin@events.local` / `AdminPassword123!`
- **User:** register any account from `/register`

---

## 3. API reference

All responses are JSON. Errors always use:

```json
{ "error": { "message": "Human readable message", "code": "MACHINE_CODE" } }
```

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a normal user account, returns `{ token, user }` |
| POST | `/api/auth/login` | Public | Authenticate, returns `{ token, user }` |

Registration always creates the `user` role; admin accounts are provisioned by the seed script.

### Events

The kata lists events as protected resources, so every event endpoint requires a valid bearer token. Writes additionally require the `admin` role.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/events` | User | Upcoming events (start time in the future), ordered by date |
| GET | `/api/events/search` | User | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Partially update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event (`204`) |
| POST | `/api/events/:id/add-seats` | Admin | Increase `seatsAvailable` by `seats` |

Event body:

```json
{
  "code": "CONC-001",
  "name": "Arijit Singh Live",
  "venue": "Gachibowli Indoor Stadium, Hyderabad",
  "category": "concert",
  "dateTime": "2026-09-18T18:30:00.000Z",
  "price": 2499,
  "seatsAvailable": 500
}
```

`category` is one of `concert`, `conference`, `sports`, `theatre`. Codes are normalised to uppercase and compared case-insensitively.

### Bookings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/events/:id/book` | User | Book `{ "tickets": 2 }`; decrements seats atomically |
| GET | `/api/bookings/me` | User | The caller's bookings, newest first, with the event embedded |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel before the event starts and refund seats |

Example:

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@events.local","password":"AdminPassword123!"}'

curl http://localhost:4000/api/events \
  -H "Authorization: Bearer <token>"
```

### Business rules enforced

| Rule | Where it lives |
| --- | --- |
| Unique, case-insensitive event code (create + update) | `EventService.assertCodeAvailable` + DB unique index + conflict translation |
| `tickets` whole number ≥ 1 and ≤ seats available; availability unchanged on rejection | Zod schema + `BookingService.book` guarded `UPDATE ... WHERE seats_available >= ?` inside a transaction |
| Past events cannot be booked | `BookingService.book` (`EVENT_PAST`) |
| Booking stores user, event, tickets, price snapshot, timestamp, status | `bookings` table + `total_price` rounded snapshot |
| Only the owner can cancel, only before start, never twice; seats refunded | `BookingService.cancel` (`FORBIDDEN`, `EVENT_ALREADY_STARTED`, `ALREADY_CANCELLED`) |

### Data model

- `users(id, name, email UNIQUE, password_hash, role, created_at)`
- `events(id, code UNIQUE, name, venue, category, date_time, price, seats_available, created_at)`
- `bookings(id, user_id, event_id, tickets, total_price, booked_at, status)` with FKs to users/events

---

## 4. Frontend experience

- Public landing page at `/` explains the product, shows the event categories and how booking works, and offers **Sign in** / **Create account** actions. Signed-in visitors get a **Go to dashboard** shortcut instead.
- Flow: public home (`/`) → sign in (`/login`) or register (`/register`) → dashboard (`/dashboard`). `/bookings` and `/admin` stay behind the auth guard, and `/admin` additionally requires the admin role.
- Split-screen login/register screens with inline validation and API error banners.
- Dashboard hero with live event count and a filter panel (name, venue, category, price range, date range).
- Event cards show category, code, venue, schedule, remaining seats, price, and a **Book tickets** action that is disabled when sold out or already started.
- Booking modal enforces 1..available seats, shows the live total, and reports backend errors.
- **My bookings** shows status, tickets, total, booking date, and a **Cancel** action only when the booking is confirmed and the event has not started.
- **Manage events** (admin) is a table with create/edit modal, delete confirmation, and an add-seats dialog.
- Auth token + user are persisted in `localStorage`; a `401` clears the session and returns to login.

---

## 5. Testing

### Backend

```bash
cd backend
npm test
npm run test:coverage
```

The suite is black-box: each test creates an isolated on-disk SQLite database in a temp directory, boots the real Express app, and exercises HTTP endpoints with Supertest. Suite coverage includes:

- Auth: registration, hashing, duplicate email, validation, login success/failure, admin escalation blocked.
- Events: auth guards, admin guard, create/update/delete, case-insensitive unique codes, upcoming-only listing, every search filter, invalid filters.
- Bookings: seat decrement, last-seat booking, invalid ticket counts, oversell rejection with unchanged availability, past-event rejection, ownership checks, double-cancel, post-start cancel rejection, seat refunds.

### Frontend

```bash
cd frontend
npm test
```

Vitest + Testing Library cover the public landing page, routing guards, event-card disabled states, booking modal ticket math + errors, dashboard search wiring, login/registration + session persistence, the API client, my-bookings cancellation, and admin event creation.

### Test report

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- |
| Backend — Jest + Supertest | 51 passing | 94.33% | 64.42% | 96.66% | 94.33% |
| Frontend — Vitest + Testing Library | 33 passing | 88.87% | 80.28% | 66.66% | 88.87% |

Both suites run against real infrastructure: the backend uses an isolated on-disk SQLite file per suite (no in-memory fakes), and the frontend exercises the real React tree with the API client mocked only at the network boundary.

---

## 6. Screenshots

Screenshots are stored in [`docs/screenshots`](docs/screenshots) and are captured from the running application.

| Screen | Preview |
| --- | --- |
| Home (public landing) | ![Home](docs/screenshots/home.jpeg) |
| Login | ![Login](docs/screenshots/login.jpeg) |
| Dashboard | ![Dashboard](docs/screenshots/dashboard.jpeg) |
| Booking modal | ![Booking modal](docs/screenshots/booking-modal.jpeg) |
| My bookings | ![My bookings](docs/screenshots/my-bookings.jpeg) |
| Admin console | ![Admin console](docs/screenshots/admin.jpeg) |

---

## 7. TDD and commit history

The backend was built red → green, one vertical slice at a time. Each feature has a failing-test commit followed by the implementation commit:

```
test(backend): define auth API contract (red)
feat(backend): implement token-based authentication (green)
test(backend): define events and search API contract (red)
feat(backend): implement event CRUD, search, and seat management (green)
test(backend): define bookings, cancellation, and seat-ledger contract (red)
feat(backend): implement bookings, atomic seat ledger, and cancellation (green)
test(frontend): define UI contract for routing, booking, and admin flows (red)
feat(frontend): build the full event booking SPA (green)
test(frontend): define public home, API client, and registration contract (red)
feat(frontend): add public landing page and dashboard routing (green)
```

Every commit that used AI assistance carries a `Co-authored-by: opencode <noreply@opencode.ai>` trailer.

---

## 8. My AI Usage

### Tools used

- **OpenCode** desktop coding agent (model: Big Pickle) inside the project workspace.
- Built-in **browser automation** for live end-to-end verification and screenshots.
- **Jest/Supertest**, **Vitest/Testing Library**, and **tsc** as the verification loop.

### How AI was used

1. **Scaffolding** — the initial Express/Vite skeleton, tooling, and schema were generated and then reviewed.
2. **Test-first backend slices** — for each module I described the contract (request, response, error codes, edge cases) and had the agent write Supertest tests first, confirm they failed for the right reason, then implement the repository/service/route layers until green.
3. **Business-rule hardening** — the agent proposed the guarded `UPDATE ... WHERE seats_available >= ?` pattern inside a transaction for oversell safety, and explicit domain error codes for each rule.
4. **Frontend implementation** — pages, components, Tailwind styling, auth persistence, and 401 handling were generated from a written feature brief, then verified in the browser.
5. **Debugging** — failing tests (e.g. a test helper that read past events through the upcoming-only API) were triaged by the agent and fixed at the right layer.
6. **Documentation** — this README, the API table, and the test report were drafted by the agent from the actual implementation.

### Reflection

- **What worked well:** tests as a contract made the backend predictable; the agent could iterate on a slice without regressing earlier behaviour. Running the real app in a browser caught integration issues that unit tests cannot (proxy, token persistence, modal flow).
- **Where I stayed in control:** I reviewed every generated diff, insisted on real-database integration tests rather than mocks, and rejected shortcuts such as in-memory databases or trusting client-side validation.
- **Lessons:** TDD with an AI pair works best when the failing test is committed before the implementation, because it makes the red state observable and prevents “tests that were written to match the code”. The commit history is the audit trail.
- **Limitations:** AI-generated UI needs human taste checks (spacing, responsive breakpoints, copy). The screenshots were captured from the running build to keep documentation honest.

---

## 9. Deliverable notes

- The repository history contains the scaffold plus the red/green feature commits.
- To produce a Git bundle: `git bundle create event-ticket-booking.bundle --all`.
- The app is fully local; no external services are required beyond npm install.
