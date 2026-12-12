# EVENTRA: Discover. Book. Experience.

A full-stack event ticket booking platform built for the Incubyte TDD Kata (Event Ticket Booking System).
Users browse and book events; admins manage events and seats. The focus is **correctness first**: seats can
never be oversold, prices are locked at booking time, and a booking can never restore seats twice.

## Table of contents
1. [Features](#features) · 2. [Tech stack](#tech-stack) · 3. [Architecture](#architecture) · 4. [Database](#database-design)
5. [Setup](#setup) · 6. [Environment variables](#environment-variables) · 7. [API](#api-documentation)
8. [Tests](#running-the-tests) · 9. [Screenshots](#screenshots) · 10. [My AI Usage](#my-ai-usage) · 11. [Known limitations](#known-limitations)

## Features

**Required by the assessment (all implemented)**
- Register and log in with JWT; passwords hashed with bcrypt; roles `user` and `admin`.
- Admin: create, update, delete events, and add seats (`POST /api/events/:id/add-seats`).
- Unique event code (rejected on create *and* update with a clear 409 error).
- List upcoming events; search by name, venue, category, date range and price range.
- Book tickets (whole number >= 1, not above available seats); seats decrease; no booking of started events.
- Booking record: user, event, tickets, total price (price at booking time x tickets), timestamp, status.
- Cancel: owner only, only before the event starts, never twice; seats are returned.
- React + Tailwind SPA: register/login, dashboard, search/filter, **Book button with ticket chooser that is disabled when sold out or started**, My Bookings with Cancel, admin add/update/delete events and add seats.

**Engineering differentiators**
- **Concurrency-safe booking**: one atomic `UPDATE ... WHERE seats_available >= n ... RETURNING price`. Proven by multi-threaded tests (20 buyers, 5 seats, exactly 5 succeed).
- **Price integrity**: unit and total price are stored on the booking; later price changes never alter history.
- **Atomic cancellation**: conditional `UPDATE ... WHERE status='confirmed'`; seats restored in the same transaction, so a double or simultaneous cancel restores seats once.
- Database `CHECK` constraints (seats >= 0, tickets >= 1, price >= 0, valid category/status/role), unique constraints, indexes, Alembic migration.
- Timezone-aware: every timestamp is `timestamptz` in UTC; naive datetimes are rejected; the UI shows local time.
- One error shape everywhere: `{"detail": "message"}`.

**Product extras (secondary, built on real data only)**
- Booking reference (`EVT-XXXXXXXX`) and a digital ticket page with booking history timeline (confirmed, cancelled).
- Live seat availability (the UI re-fetches every 10 to 15 seconds).
- Event popularity = real confirmed tickets sold. Admin analytics (`GET /api/admin/stats`): bookings, tickets, revenue, open seats, per-event performance.
- Not included: personalised recommendations (skipped to keep the core reliable).

## Tech stack
| Layer | Tools |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS 3, React Router 6, Axios, Lucide icons |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, PyJWT, bcrypt, Alembic |
| Database | PostgreSQL 16 |
| Tests | Pytest + FastAPI TestClient + pytest-cov (real PostgreSQL), Vitest + Testing Library |
| Tooling | Git, Docker Compose (database), VS Code, Postman |

## Architecture
```
backend/app/
  api/        thin route handlers (HTTP only)
  schemas/    Pydantic request/response models and validation
  models/     SQLAlchemy tables and constraints
  services/   ALL business rules (auth, events, booking, stats)
  core/       settings, security (JWT/bcrypt), auth dependencies, errors, time helper
  db/         engine and session
  seed.py     admin account and demo data
backend/alembic/   migrations      backend/tests/   pytest suite
frontend/src/
  api/ (axios client + service functions)  context/ (auth, toasts)  hooks/ (polling, debounce)
  components/ (reusable UI)  pages/ (route screens)  utils/ (formatting + rules)  test/
```
Why this shape: routes stay thin, rules live in services (easy to test, no FastAPI imports), and services raise
domain errors (`NotFound`, `Conflict`, ...) that one handler in `main.py` converts to HTTP responses.

### Why overbooking is impossible (PostgreSQL strategy)
```sql
UPDATE events SET seats_available = seats_available - :n
WHERE id = :id AND seats_available >= :n AND starts_at > :now
RETURNING price;
```
PostgreSQL locks the row during an UPDATE. If two buyers race for the last seats, the second waits, re-reads the
fresh `seats_available`, matches zero rows and is rejected with 409. There is no "read then write" gap for
another request to slip into. The booking row is inserted in the same transaction, and a `CHECK (seats_available >= 0)`
constraint is a second safety net. Cancellation uses the same idea on the booking row (`status='confirmed'` in the WHERE clause).

### Timezone policy
The API accepts only timezone-aware datetimes (e.g. `2027-01-10T18:30:00+05:30` or `...Z`), stores `timestamptz`
and compares in UTC. The browser converts to the viewer's local time for display and sends UTC from forms.

## Database design
```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : makes
  EVENTS ||--o{ BOOKINGS : has
  USERS { int id PK  string email UK  string password_hash  string role  string name  timestamptz created_at }
  EVENTS { int id PK  string code UK  string name  string venue  string category  timestamptz starts_at  numeric price  int seats_available  text description }
  BOOKINGS { int id PK  string reference UK  int user_id FK  int event_id FK  int tickets  numeric unit_price  numeric total_price  string status  timestamptz booked_at  timestamptz cancelled_at }
```
Constraints: `events.code` unique; `seats_available >= 0`; `price >= 0`; category in an allowed list;
`bookings.tickets >= 1`; status in (`confirmed`,`cancelled`); `reference` unique; foreign keys; indexes on
`events(starts_at)`, `events(category)`, `bookings(user_id)`, `bookings(event_id)`. An event with confirmed
bookings cannot be deleted (409); an event with only cancelled bookings can (they are removed with it).

## Setup

Prerequisites: Python 3.12+, Node 20+, Docker Desktop (or a local PostgreSQL 16).

### 1. Database
```bash
docker compose up -d          # starts PostgreSQL on :5432 with databases eventra and eventra_test
```
(No Docker? Create a user `eventra`/`eventra` and databases `eventra` and `eventra_test` in your own PostgreSQL.)

### 2. Backend
```bash
cd backend
python -m venv venv
# Windows:  venv\Scripts\activate        macOS/Linux:  source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                       # Windows: copy .env.example .env  (then edit JWT_SECRET)
alembic upgrade head                       # create tables
python -m app.seed --demo                  # admin + demo user + 8 sample events
uvicorn app.main:app --reload --port 8000
```
API docs (Swagger): http://localhost:8000/docs

Seeded logins: admin `admin@eventra.dev` / `Admin@12345` (from `.env`), demo user `demo@eventra.dev` / `Demo@12345`.

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

## Environment variables
| Variable | Where | Meaning |
|---|---|---|
| `DATABASE_URL` | backend | SQLAlchemy URL of the app database |
| `TEST_DATABASE_URL` | backend (tests) | database used by pytest (data is wiped) |
| `JWT_SECRET` | backend | long random string; change it in production |
| `JWT_EXPIRE_MINUTES` | backend | token lifetime (default 120) |
| `CORS_ORIGINS` | backend | comma-separated allowed frontend origins |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | backend | account created by `python -m app.seed` |
| `VITE_API_URL` | frontend | API base, default `http://localhost:8000/api` |

## API documentation
All routes are under `/api`. Everything except register, login and health needs `Authorization: Bearer <token>`.
Errors always look like `{"detail": "message"}` (validation errors also include an `errors` list).

| Method | Route | Who | Purpose | Main errors |
|---|---|---|---|---|
| POST | `/auth/register` | public | create account (role is always `user`) | 409 email taken, 422 |
| POST | `/auth/login` | public | returns `access_token` + user | 401 |
| GET | `/auth/me` | user | current user | 401 |
| POST | `/events` | admin | create event `{code,name,venue,category,starts_at,price,seats_available,description?}` | 409 duplicate code, 400 past date, 403 |
| GET | `/events` | user | upcoming events, soonest first | 401 |
| GET | `/events/search` | user | `name, venue, category, start_date, end_date, min_price, max_price` (all optional, combined with AND) | 400 inverted range, 422 |
| GET | `/events/{id}` | user | one event | 404 |
| PUT | `/events/{id}` | admin | partial update | 409 duplicate code, 404, 403 |
| DELETE | `/events/{id}` | admin | delete (204) | 409 has confirmed bookings, 404 |
| POST | `/events/{id}/book` | user | `{ "tickets": 2 }` | 422 invalid number, 409 sold out / not enough seats, 400 started, 404 |
| POST | `/events/{id}/add-seats` | admin | `{ "seats": 50 }` | 422, 400 started, 404, 403 |
| GET | `/bookings/me` | user | my bookings, newest first | 401 |
| POST | `/bookings/{id}/cancel` | owner | cancel and restore seats | 403 not owner, 400 started, 409 already cancelled, 404 |
| GET | `/admin/stats` | admin | analytics | 403 |

A Postman collection is easy to build from the Swagger page at `/docs`.

## Running the tests
PostgreSQL must be running (tests use `TEST_DATABASE_URL`, default `eventra_test`).
```bash
cd backend && python -m pytest --cov=app --cov-report=term     # 81 tests
cd frontend && npm test                                        # 19 tests
```
The full results of the last run (including coverage) are in [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

Backend tests cover: registration/login/JWT, duplicate event codes (create + update), admin authorization,
ticket validation (0, negative, decimal, string, boolean, too many), booking, sold-out, past events, concurrent
bookings and cancellations, seat restoration, unauthorised and duplicate cancellation, cancellation after start,
price integrity, search and filters, add-seats, admin stats.

## Screenshots
Add your own screenshots to `docs/screenshots/` after running the app, then keep these links:

![Landing](docs/screenshots/landing.png)
![Event discovery](docs/screenshots/events.png)
![Booking](docs/screenshots/booking.png)
![Digital ticket](docs/screenshots/ticket.png)
![My bookings](docs/screenshots/my-bookings.png)
![Admin dashboard](docs/screenshots/admin.png)

## My AI Usage
**Tools used:** Claude (Anthropic) in a chat session. All sessions are saved unedited in `prompts/`.

**How I used it:** I gave Claude the assessment PDF and my requirements, and it produced the plan, the architecture
and the code. Claude generated the backend, the tests and the frontend. The backend was built test-first:
for each feature Claude wrote the failing tests, ran them to see them fail, then wrote the implementation and ran
them again (see the `test:` then `feat:` commit pairs in the Git history). Every AI-assisted commit has a
`Co-authored-by: Claude <noreply@anthropic.com>` trailer.

**What I did myself:** <!-- EDIT: describe honestly what YOU did: reading and running the code, changes you made, bugs you found, decisions you took. -->

**Reflection:** <!-- EDIT: write this in your own words (speed, what you learned, what you would double-check, where AI was wrong or needed correction). -->

## Known limitations
- Admin dashboard lists upcoming events only; past events cannot be edited from the UI.
- Events with confirmed bookings cannot be deleted (by design). There is no refund or payment step.
- No personalised recommendations; live availability uses polling (10 to 15 s), not WebSockets.
- Event "images" are category artwork (gradients and icons), not uploaded photos.
- No refresh tokens or password reset; access tokens expire after 120 minutes.
- Rate limiting is not implemented.

## Deployment (optional)
Backend: any host that runs Python and PostgreSQL (for example Render): set the env vars above, run
`alembic upgrade head`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Frontend: `npm run build`, deploy `dist/`
to Vercel or Netlify with `VITE_API_URL` pointing at the backend, and add the frontend URL to `CORS_ORIGINS`.
