"""Booking tickets: validation, seats, past/sold-out events, price snapshot."""
from datetime import timedelta

import pytest

from app.core.timeutils import utc_now
from app.models.booking import Booking
from app.models.event import Event
from tests.helpers import admin_headers, create_event, user_headers


@pytest.fixture
def setup(client, db):
    admin = admin_headers(client, db)
    event = create_event(client, admin)
    return {"admin": admin, "event": event, "user": user_headers(client)}


def seats_left(client, setup):
    return client.get(f"/api/events/{setup['event']['id']}", headers=setup["user"]).json()["seats_available"]


def test_book_tickets_creates_confirmed_booking_and_reduces_seats(client, setup):
    event_id = setup["event"]["id"]
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=setup["user"])
    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert body["unit_price"] == 499.0
    assert body["total_price"] == 998.0
    assert body["status"] == "confirmed"
    assert body["reference"].startswith("EVT-")
    assert body["booked_at"]
    assert body["event"]["id"] == event_id
    assert seats_left(client, setup) == 98


def test_booking_requires_login_and_existing_event(client, setup):
    event_id = setup["event"]["id"]
    assert client.post(f"/api/events/{event_id}/book", json={"tickets": 1}).status_code == 401
    assert client.post("/api/events/9999/book", json={"tickets": 1}, headers=setup["user"]).status_code == 404


@pytest.mark.parametrize("bad", [0, -1, 2.5, "2", True, None, "abc", [1]])
def test_invalid_ticket_counts_are_rejected_and_seats_do_not_change(client, setup, bad):
    event_id = setup["event"]["id"]
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": bad}, headers=setup["user"])
    assert response.status_code == 422
    assert seats_left(client, setup) == 100


def test_missing_ticket_field_is_rejected(client, setup):
    response = client.post(f"/api/events/{setup['event']['id']}/book", json={}, headers=setup["user"])
    assert response.status_code == 422


def test_cannot_book_more_than_available_seats(client, setup):
    event_id = setup["event"]["id"]
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": 101}, headers=setup["user"])
    assert response.status_code == 409
    assert "100" in response.json()["detail"]
    assert seats_left(client, setup) == 100


def test_can_book_exactly_all_remaining_seats_then_event_is_sold_out(client, setup):
    event_id = setup["event"]["id"]
    assert client.post(f"/api/events/{event_id}/book", json={"tickets": 100}, headers=setup["user"]).status_code == 201
    assert seats_left(client, setup) == 0
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"])
    assert response.status_code == 409
    assert "sold out" in response.json()["detail"].lower()


def test_cannot_book_an_event_that_already_started(client, db, setup):
    event_id = setup["event"]["id"]
    db.get(Event, event_id).starts_at = utc_now() - timedelta(minutes=1)
    db.commit()
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"])
    assert response.status_code == 400
    assert "started" in response.json()["detail"].lower()
    db.expire_all()
    assert db.get(Event, event_id).seats_available == 100


def test_my_bookings_lists_only_my_bookings_newest_first(client, setup):
    event_id = setup["event"]["id"]
    other = user_headers(client, email="other@test.dev")
    client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"])
    client.post(f"/api/events/{event_id}/book", json={"tickets": 3}, headers=setup["user"])
    client.post(f"/api/events/{event_id}/book", json={"tickets": 5}, headers=other)

    mine = client.get("/api/bookings/me", headers=setup["user"]).json()
    assert [b["tickets"] for b in mine] == [3, 1]
    assert all(b["can_cancel"] for b in mine)
    theirs = client.get("/api/bookings/me", headers=other).json()
    assert [b["tickets"] for b in theirs] == [5]
    assert client.get("/api/bookings/me").status_code == 401


def test_price_change_does_not_alter_existing_bookings(client, setup):
    event_id = setup["event"]["id"]
    client.post(f"/api/events/{event_id}/book", json={"tickets": 2}, headers=setup["user"])
    client.put(f"/api/events/{event_id}", json={"price": "999.00"}, headers=setup["admin"])

    old = client.get("/api/bookings/me", headers=setup["user"]).json()[0]
    assert old["unit_price"] == 499.0 and old["total_price"] == 998.0

    new = client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"]).json()
    assert new["unit_price"] == 999.0 and new["total_price"] == 999.0


def test_event_reports_tickets_sold_from_real_bookings(client, setup):
    event_id = setup["event"]["id"]
    client.post(f"/api/events/{event_id}/book", json={"tickets": 4}, headers=setup["user"])
    event = client.get(f"/api/events/{event_id}", headers=setup["user"]).json()
    assert event["tickets_sold"] == 4


def test_event_with_confirmed_bookings_cannot_be_deleted(client, db, setup):
    event_id = setup["event"]["id"]
    client.post(f"/api/events/{event_id}/book", json={"tickets": 1}, headers=setup["user"])
    response = client.delete(f"/api/events/{event_id}", headers=setup["admin"])
    assert response.status_code == 409
    assert db.query(Booking).count() == 1
