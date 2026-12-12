"""Proof that PostgreSQL never lets two buyers take the same last seats.

Each thread uses its OWN database session/connection and all threads start at
the same moment (Barrier), so the requests really race each other.
"""
import threading
from concurrent.futures import ThreadPoolExecutor

from app.core.errors import AppError
from app.db.session import SessionLocal
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.services import booking_service
from tests.helpers import admin_headers, create_event, user_headers


def _race(event_id: int, user_id: int, tickets_each: int, workers: int):
    barrier = threading.Barrier(workers)

    def attempt(_):
        db = SessionLocal()
        try:
            barrier.wait()
            booking_service.book_tickets(db, user_id, event_id, tickets_each)
            return "ok"
        except AppError as exc:
            return type(exc).__name__
        finally:
            db.close()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(attempt, range(workers)))


def _prepare(client, db, seats):
    event = create_event(client, admin_headers(client, db), seats_available=seats)
    user_headers(client)
    user_id = db.query(User).filter_by(email="user@test.dev").one().id
    return event["id"], user_id


def test_twenty_buyers_fight_for_five_seats_exactly_five_succeed(client, db):
    event_id, user_id = _prepare(client, db, seats=5)
    results = _race(event_id, user_id, tickets_each=1, workers=20)

    assert results.count("ok") == 5
    assert results.count("Conflict") == 15
    db.expire_all()
    assert db.get(Event, event_id).seats_available == 0
    assert db.query(Booking).filter_by(event_id=event_id, status="confirmed").count() == 5


def test_multi_ticket_race_never_oversells(client, db):
    event_id, user_id = _prepare(client, db, seats=5)
    results = _race(event_id, user_id, tickets_each=2, workers=8)  # 8 x 2 tickets for 5 seats

    assert results.count("ok") == 2  # only 4 of 5 seats can be sold in pairs
    db.expire_all()
    assert db.get(Event, event_id).seats_available == 1
    sold = sum(b.tickets for b in db.query(Booking).filter_by(event_id=event_id))
    assert sold == 4
