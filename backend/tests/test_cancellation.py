"""Cancellation: owner only, before start, never twice, seats restored once."""
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest

from app.core.errors import AppError
from app.core.timeutils import utc_now
from app.db.session import SessionLocal
from app.models.event import Event
from app.models.user import User
from app.services import booking_service
from tests.helpers import admin_headers, create_event, user_headers


@pytest.fixture
def setup(client, db):
    admin = admin_headers(client, db)
    event = create_event(client, admin, seats_available=10)
    user = user_headers(client)
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user).json()
    return {"admin": admin, "event": event, "user": user, "booking": booking}


def seats(client, s):
    return client.get(f"/api/events/{s['event']['id']}", headers=s["admin"]).json()["seats_available"]


def test_owner_can_cancel_and_seats_are_restored(client, setup):
    assert seats(client, setup) == 7
    response = client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=setup["user"])
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "cancelled"
    assert body["cancelled_at"]
    assert body["can_cancel"] is False
    assert seats(client, setup) == 10


def test_other_user_cannot_cancel_someone_elses_booking(client, setup):
    other = user_headers(client, email="other@test.dev")
    response = client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=other)
    assert response.status_code == 403
    assert seats(client, setup) == 7
    mine = client.get("/api/bookings/me", headers=setup["user"]).json()
    assert mine[0]["status"] == "confirmed"


def test_admin_cannot_cancel_a_users_booking(client, setup):
    response = client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=setup["admin"])
    assert response.status_code == 403


def test_cancel_requires_login_and_existing_booking(client, setup):
    assert client.post(f"/api/bookings/{setup['booking']['id']}/cancel").status_code == 401
    assert client.post("/api/bookings/9999/cancel", headers=setup["user"]).status_code == 404


def test_booking_cannot_be_cancelled_twice_and_seats_restore_once(client, setup):
    url = f"/api/bookings/{setup['booking']['id']}/cancel"
    assert client.post(url, headers=setup["user"]).status_code == 200
    second = client.post(url, headers=setup["user"])
    assert second.status_code == 409
    assert "already cancelled" in second.json()["detail"].lower()
    assert seats(client, setup) == 10  # not 13


def test_cannot_cancel_after_event_has_started(client, db, setup):
    db.get(Event, setup["event"]["id"]).starts_at = utc_now() - timedelta(minutes=1)
    db.commit()
    response = client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=setup["user"])
    assert response.status_code == 400
    assert "started" in response.json()["detail"].lower()
    db.expire_all()
    assert db.get(Event, setup["event"]["id"]).seats_available == 7
    mine = client.get("/api/bookings/me", headers=setup["user"]).json()
    assert mine[0]["status"] == "confirmed" and mine[0]["can_cancel"] is False


def test_seats_can_be_booked_again_after_cancellation(client, setup):
    client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=setup["user"])
    again = client.post(f"/api/events/{setup['event']['id']}/book", json={"tickets": 10}, headers=setup["user"])
    assert again.status_code == 201
    assert seats(client, setup) == 0


def test_cancelled_bookings_stay_in_history_with_original_price(client, setup):
    client.post(f"/api/bookings/{setup['booking']['id']}/cancel", headers=setup["user"])
    client.put(f"/api/events/{setup['event']['id']}", json={"price": "1200"}, headers=setup["admin"])
    mine = client.get("/api/bookings/me", headers=setup["user"]).json()
    assert mine[0]["status"] == "cancelled"
    assert mine[0]["total_price"] == 1497.0  # 3 x 499, unchanged


def test_simultaneous_cancellations_restore_seats_exactly_once(client, db, setup):
    booking_id = setup["booking"]["id"]
    user_id = db.query(User).filter_by(email="user@test.dev").one().id
    workers = 10
    barrier = threading.Barrier(workers)

    def attempt(_):
        session = SessionLocal()
        try:
            barrier.wait()
            booking_service.cancel_booking(session, user_id, booking_id)
            return "ok"
        except AppError as exc:
            return type(exc).__name__
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(attempt, range(workers)))

    assert results.count("ok") == 1
    assert results.count("Conflict") == workers - 1
    db.expire_all()
    assert db.get(Event, setup["event"]["id"]).seats_available == 10
