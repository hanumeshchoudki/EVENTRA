"""POST /api/events/:id/add-seats (admin only)."""
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest

from app.core.timeutils import utc_now
from app.db.session import SessionLocal
from app.models.event import Event
from app.services import event_service
from tests.helpers import admin_headers, create_event, user_headers


@pytest.fixture
def setup(client, db):
    admin = admin_headers(client, db)
    return {"admin": admin, "user": user_headers(client), "event": create_event(client, admin, seats_available=10)}


def test_admin_can_add_seats(client, setup):
    response = client.post(f"/api/events/{setup['event']['id']}/add-seats", json={"seats": 50}, headers=setup["admin"])
    assert response.status_code == 200
    assert response.json()["seats_available"] == 60


def test_adding_seats_reopens_a_sold_out_event(client, setup):
    event_id = setup["event"]["id"]
    client.post(f"/api/events/{event_id}/book", json={"tickets": 10}, headers=setup["user"])
    assert client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"]).status_code == 409
    client.post(f"/api/events/{event_id}/add-seats", json={"seats": 5}, headers=setup["admin"])
    assert client.post(f"/api/events/{event_id}/book", json={"tickets": 5}, headers=setup["user"]).status_code == 201


def test_normal_user_and_anonymous_cannot_add_seats(client, setup):
    url = f"/api/events/{setup['event']['id']}/add-seats"
    assert client.post(url, json={"seats": 5}, headers=setup["user"]).status_code == 403
    assert client.post(url, json={"seats": 5}).status_code == 401


@pytest.mark.parametrize("bad", [0, -5, 1.5, "5", True, None])
def test_invalid_seat_numbers_are_rejected(client, setup, bad):
    event_id = setup["event"]["id"]
    response = client.post(f"/api/events/{event_id}/add-seats", json={"seats": bad}, headers=setup["admin"])
    assert response.status_code == 422
    assert client.get(f"/api/events/{event_id}", headers=setup["admin"]).json()["seats_available"] == 10


def test_add_seats_unknown_event_is_404(client, setup):
    assert client.post("/api/events/9999/add-seats", json={"seats": 5}, headers=setup["admin"]).status_code == 404


def test_cannot_add_seats_to_an_event_that_started(client, db, setup):
    db.get(Event, setup["event"]["id"]).starts_at = utc_now() - timedelta(hours=1)
    db.commit()
    response = client.post(f"/api/events/{setup['event']['id']}/add-seats", json={"seats": 5}, headers=setup["admin"])
    assert response.status_code == 400


def test_simultaneous_add_seats_do_not_lose_updates(client, db, setup):
    event_id = setup["event"]["id"]
    barrier = threading.Barrier(10)

    def add(_):
        session = SessionLocal()
        try:
            barrier.wait()
            event_service.add_seats(session, event_id, 5)
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=10) as pool:
        list(pool.map(add, range(10)))
    db.expire_all()
    assert db.get(Event, event_id).seats_available == 60
