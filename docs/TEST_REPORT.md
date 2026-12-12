# Test report

Generated on 2026-12-12 by running the commands below on a real PostgreSQL 16 database. Nothing in this file is hand-written output.

## Backend (pytest + pytest-cov)

```
cd backend && python -m pytest --cov=app --cov-report=term -v
```

```text
---------- coverage: platform linux, python 3.12.3-final-0 -----------
Name                              Stmts   Miss  Cover
-----------------------------------------------------
app/__init__.py                       0      0   100%
app/api/__init__.py                   0      0   100%
app/api/admin.py                     10      0   100%
app/api/auth.py                      19      0   100%
app/api/bookings.py                  14      0   100%
app/api/events.py                    39      0   100%
app/core/__init__.py                  0      0   100%
app/core/config.py                   14      0   100%
app/core/deps.py                     19      1    95%
app/core/errors.py                   15      0   100%
app/core/security.py                 20      0   100%
app/core/timeutils.py                 3      0   100%
app/db/__init__.py                    0      0   100%
app/db/base.py                        2      0   100%
app/db/session.py                    11      0   100%
app/main.py                          32      0   100%
app/models/__init__.py                3      0   100%
app/models/booking.py                22      0   100%
app/models/event.py                  20      0   100%
app/models/user.py                   13      0   100%
app/schemas/__init__.py               0      0   100%
app/schemas/auth.py                  18      0   100%
app/schemas/booking.py               23      0   100%
app/schemas/event.py                 61      4    93%
app/schemas/stats.py                 18      0   100%
app/seed.py                          26     26     0%
app/services/__init__.py              0      0   100%
app/services/auth_service.py         27      3    89%
app/services/booking_service.py      62      2    97%
app/services/event_service.py        97      4    96%
app/services/stats_service.py        14      0   100%
-----------------------------------------------------
TOTAL                               602     40    93%
============================= 81 passed in 58.33s ==============================
```

## Frontend (Vitest)

```
cd frontend && npm test
```

```text
 ✓ src/test/components.test.tsx > EventCard Book button > is enabled for an open event and calls onBook
 ✓ src/test/components.test.tsx > EventCard Book button > is disabled when sold out
 ✓ src/test/components.test.tsx > EventCard Book button > is disabled when the event has started
 ✓ src/test/components.test.tsx > BookingRow Cancel button > shows Cancel for a confirmed upcoming booking
 ✓ src/test/components.test.tsx > BookingRow Cancel button > hides Cancel for cancelled bookings
 ✓ src/test/components.test.tsx > BookingRow Cancel button > hides Cancel once the event has started
 ✓ src/test/components.test.tsx > BookingTimeline > shows the cancellation step only for cancelled bookings
 ✓ src/test/components.test.tsx > validateEventForm > accepts a valid form
 ✓ src/test/components.test.tsx > validateEventForm > flags every bad field
 ✓ src/test/format.test.ts > availability rules > is open when seats remain and the event is in the future
 ✓ src/test/format.test.ts > availability rules > is low with 10 or fewer seats
 ✓ src/test/format.test.ts > availability rules > is sold out at zero seats
 ✓ src/test/format.test.ts > availability rules > is started when the time has passed, even if the server flag is stale
 ✓ src/test/format.test.ts > canCancelBooking > allows confirmed bookings before the event starts
 ✓ src/test/format.test.ts > canCancelBooking > blocks cancelled bookings and started events
 ✓ src/test/format.test.ts > formatting and params > shows free events as Free and prices in rupees
 ✓ src/test/format.test.ts > formatting and params > builds only the filters that are set
 ✓ src/test/format.test.ts > formatting and params > sends date filters as ISO strings covering the whole day
 ✓ src/test/format.test.ts > formatting and params > round-trips a date into a datetime-local value
 Test Files  2 passed (2)
      Tests  19 passed (19)
```

Notes: coverage is 93% overall; app/seed.py (a one-off setup script) is intentionally not covered.
