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

**Product extras (built on real data only)**
- Booking reference (`EVT-XXXXXXXX`), downloadable digital tickets, a QR verification page, and a booking history timeline.
- Signed QR verification links; confirmed tickets verify as valid and cancelled or unknown tickets do not.
- Admin event-photo uploads with JPEG/WebP validation and photographer/source credit fields.
- Quick date/free filters, sorting, saved events, sharing, calendar downloads, venue map links, and start countdowns.
- Same-category related events are selected from existing event search results; there is no personalized ranking.
- Live seat availability (the UI re-fetches every 10 to 15 seconds).
- Event popularity = real confirmed tickets sold. Admin analytics (`GET /api/admin/stats`): bookings, tickets, revenue, open seats, per-event performance.

## Tech stack
| Layer | Tools |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS 3, React Router 6, Axios, Lucide icons, qrcode.react |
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

User accounts, events, and bookings are stored in PostgreSQL. The local Docker setup keeps database files in
the named `eventra_pgdata` volume, which survives normal container restarts; `docker compose down -v` removes it.
Uploaded event-photo files are stored under `backend/uploads/events`, while saved-event IDs and the login token
are kept in browser `localStorage`, not PostgreSQL.

## Setup

Prerequisites: Python 3.12+, Node 20+, Docker Desktop (or a local PostgreSQL 16).

### 1. Database
```bash
docker compose up -d          # starts PostgreSQL on :5433 with databases eventra and eventra_test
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

The local setup may also use port `8001` if port `8000` is occupied. The frontend `.env` must use the same
backend port as `VITE_API_URL`.

Seeded logins: admin `admin@eventra.dev` / `Admin@12345` (from `.env`), demo user `demo@eventra.dev` / `Demo@12345`.

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

For testing QR scans from a phone on the same Wi-Fi, use the computer's LAN IPv4 address (find it with `ipconfig`);
`localhost` and `127.0.0.1` refer to the phone itself. Set `VITE_PUBLIC_APP_URL=http://<computer-ip>:5173` and
`VITE_API_URL=http://<computer-ip>:8000/api` in `frontend/.env`, and add
`http://<computer-ip>:5173` to backend `CORS_ORIGINS`. Restart both servers with
`uvicorn app.main:app --host 0.0.0.0 --port 8000` and
`npm run dev -- --host 0.0.0.0`; allow ports 5173 and 8000 through the local firewall. In a deployed site, the
QR uses the current site origin unless `VITE_PUBLIC_APP_URL` is explicitly set.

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
| `VITE_PUBLIC_APP_URL` | frontend | optional ticket QR origin; defaults to the current page origin |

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
| GET | `/events/{id}/image` | public | serve an uploaded event photo | 404 |
| PUT | `/events/{id}/image` | admin | upload JPEG/WebP photo (requires credit and source) | 400, 404, 403, 413, 415 |
| PUT | `/events/{id}` | admin | partial update | 409 duplicate code, 404, 403 |
| DELETE | `/events/{id}` | admin | delete (204) | 409 has confirmed bookings, 404 |
| POST | `/events/{id}/book` | user | `{ "tickets": 2 }` | 422 invalid number, 409 sold out / not enough seats, 400 started, 404 |
| POST | `/events/{id}/add-seats` | admin | `{ "seats": 50 }` | 422, 400 started, 404, 403 |
| GET | `/bookings/me` | user | my bookings, newest first | 401 |
| POST | `/bookings/{id}/cancel` | owner | cancel and restore seats | 403 not owner, 400 started, 409 already cancelled, 404 |
| GET | `/bookings/verify/{token}` | public | verify a signed ticket token | invalid status returned |
| GET | `/admin/stats` | admin | analytics | 403 |

A Postman collection is easy to build from the Swagger page at `/docs`.

## Running the tests
PostgreSQL must be running. Tests use the separate `eventra_test` database on port 5433 by default; its
tables are reset by the test fixtures. Do not point `TEST_DATABASE_URL` at the `eventra` application database.
```bash
cd backend && python -m pytest --cov=app --cov-report=term     # 86 tests
cd frontend && npm test                                        # 49 tests
```
The full results of the last run (including coverage) are in [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

Backend tests cover: registration/login/JWT, duplicate event codes (create + update), admin authorization,
ticket validation (0, negative, decimal, string, boolean, too many), booking, sold-out, past events, concurrent
bookings and cancellations, seat restoration, unauthorised and duplicate cancellation, cancellation after start,
price integrity, search and filters, add-seats, admin stats.

## Screenshots

### 1. Landing page
![Landing page](docs/screenshots/01-landing-hero.png)

### 2. Browse events by category
![Browse events by category](docs/screenshots/02-browse-categories.png)

### 3. How it works
![How it works](docs/screenshots/03-how-it-works-footer.png)

### 4. Login
![Login page](docs/screenshots/04-login.png)

### 5. Register
![Registration page](docs/screenshots/05-register.png)

### 6. Events filters
![Events filters](docs/screenshots/06-events-filters.png)

### 7. Event cards
![Event cards](docs/screenshots/07-events-cards.png)

### 8. FAST API workshop listing
![FAST API workshop listing](docs/screenshots/08-event-list-fastapi.png)

### 9. Event detail hero
![FAST API workshop event detail](docs/screenshots/09-fastapi-detail-hero.png)

### 10. Event detail and booking panel
![Event detail and booking panel](docs/screenshots/10-fastapi-detail-booking.png)

### 11. Venue map
![Venue map](docs/screenshots/11-venue-map.png)

### 12. Digital ticket
![Digital ticket](docs/screenshots/12-digital-ticket.png)

### 13. Downloaded ticket
![Downloaded ticket](docs/screenshots/13-downloaded-ticket.png)

## My AI Usage

### Claude AI Chat
The Claude conversation used for the project planning and implementation discussion is available here:

- [Claude shared conversation](https://claude.ai/share/1349da98-2b9e-40fc-9770-a93dbc0f51c5)

### GitHub Copilot Chat
The GitHub Copilot conversation transcript is stored in this repository as an unedited PDF:

- [EVENTRA GitHub Copilot conversations](docs/ai-usage/EVENTRA_GitHub_Copilot_conversations.pdf)

**How I used the AI tools:** I used Claude and GitHub Copilot to plan the architecture, generate and review implementation
ideas, troubleshoot setup and database issues, redesign the frontend, add event-photo and ticket-verification features,
and verify the project through tests and builds. The AI conversations document the prompts, tool activity, implementation
decisions, and validation steps.

**What I did myself:** I selected the project name and direction, `EVENTRA — Discover. Book. Experience.`, and chose the final monochrome visual system with a responsive React, Vite, TypeScript, and Tailwind interface. I reviewed and integrated the generated backend, frontend, database migration, photo handling, QR verification, responsive layouts, test cases, and documentation. I ran the application, used demo accounts, checked PostgreSQL-backed login and event data, tested API endpoints, and reviewed the running pages and downloaded tickets. I also updated the README and final validation evidence.

**Reflection:** AI assistance accelerated planning and implementation, but generated code needed review and repeated validation. I learned to verify database connections, CORS, environment variables, migrations, live API routes, and test results instead of assuming that startup or compilation meant the complete feature worked. The final checks should include a real booking and cancellation flow, authenticated My Bookings and admin views, a QR scan from a network-reachable device, and deployment with persistent database and photo storage.

## Known limitations
- Admin dashboard lists upcoming events only; past events cannot be edited from the UI.
- Events with confirmed bookings cannot be deleted (by design). There is no refund or payment step.
- Related-event suggestions are category-based, not personalized; live availability uses polling (10 to 15 s), not WebSockets.
- Uploaded event photos use local filesystem storage; deployments with ephemeral disks need persistent/shared file storage.
- No refresh tokens or password reset; access tokens expire after 120 minutes.
- Rate limiting is not implemented.

## Deployment (optional)
Deployed public URLs:

- Frontend: https://eventra-fullstack.vercel.app
- Backend: https://eventra-619u.onrender.com
- Health check: https://eventra-619u.onrender.com/api/health

Backend: any host that runs Python and PostgreSQL (for example Render): set the env vars above, run
`alembic upgrade head`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Frontend: `npm run build`, deploy `dist/`
to Vercel or Netlify with `VITE_API_URL` pointing at the backend, and add the frontend URL to `CORS_ORIGINS`.
Use managed PostgreSQL or a persistent database volume in production. Event-photo uploads also need persistent
shared storage because `backend/uploads/events` is local filesystem storage and may be lost on ephemeral hosts.

### Render and Vercel deployment
The repository includes [`render.yaml`](render.yaml) for the FastAPI service and PostgreSQL database, plus
[`frontend/vercel.json`](frontend/vercel.json) for frontend SPA routing.

1. Push this repository to GitHub, open Render, and choose **New > Blueprint**. Select the repository and approve
   `eventra-db` plus `eventra-api`.
2. Set `CORS_ORIGINS` on `eventra-api` to the final Vercel URL. The deployed frontend is
   `https://eventra-fullstack.vercel.app`; add custom domains separately if used.
3. Render runs `alembic upgrade head` and seeds demo data during every build. Change the generated admin password
   after the first deployment and keep `JWT_SECRET` private.
4. Import the `frontend` directory as a Vercel project. Set the Vercel root directory to `frontend`,
   framework preset to Vite, and add `VITE_API_URL=https://<render-service>.onrender.com/api`.
5. Set `VITE_PUBLIC_APP_URL=https://<vercel-domain>` if QR codes must use a deployed public origin. Redeploy the
   frontend after changing build-time Vite variables.
6. Add the final Vercel origin to Render's `CORS_ORIGINS`, then deploy/restart the backend.
