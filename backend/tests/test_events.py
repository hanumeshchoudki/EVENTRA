"""Event management: admin-only writes, unique codes, upcoming list."""
from datetime import timedelta

from app.core.timeutils import utc_now
from app.models.event import Event
from tests.helpers import admin_headers, event_payload, user_headers


def test_admin_can_create_event(client, db):
    response = client.post("/api/events", json=event_payload(), headers=admin_headers(client, db))
    assert response.status_code == 201
    body = response.json()
    assert body["id"] and body["code"] == "EVT001"
    assert body["seats_available"] == 100
    assert body["price"] == 499.0
    assert body["category"] == "concert"


def test_event_code_is_normalised_to_uppercase(client, db):
    response = client.post("/api/events", json=event_payload(code=" evt-abc "), headers=admin_headers(client, db))
    assert response.json()["code"] == "EVT-ABC"


def test_normal_user_cannot_create_event(client):
    response = client.post("/api/events", json=event_payload(), headers=user_headers(client))
    assert response.status_code == 403


def test_events_require_authentication(client):
    assert client.post("/api/events", json=event_payload()).status_code == 401
    assert client.get("/api/events").status_code == 401


def test_duplicate_event_code_is_rejected_on_create(client, db):
    headers = admin_headers(client, db)
    client.post("/api/events", json=event_payload(), headers=headers)
    response = client.post("/api/events", json=event_payload(code="evt001", name="Other"), headers=headers)
    assert response.status_code == 409
    assert "EVT001" in response.json()["detail"]


def test_duplicate_event_code_is_rejected_on_update(client, db):
    headers = admin_headers(client, db)
    client.post("/api/events", json=event_payload(code="A1"), headers=headers)
    second = client.post("/api/events", json=event_payload(code="B1"), headers=headers).json()
    response = client.put(f"/api/events/{second['id']}", json={"code": "A1"}, headers=headers)
    assert response.status_code == 409


def test_update_can_keep_its_own_code(client, db):
    headers = admin_headers(client, db)
    event = client.post("/api/events", json=event_payload(), headers=headers).json()
    response = client.put(f"/api/events/{event['id']}", json={"code": "EVT001", "price": "650"}, headers=headers)
    assert response.status_code == 200
    assert response.json()["price"] == 650.0


def test_create_validates_fields(client, db):
    headers = admin_headers(client, db)
    bad_inputs = [
        {"price": "-1"},
        {"seats_available": -5},
        {"category": "party"},
        {"name": ""},
        {"starts_at": "2030-01-01T10:00:00"},  # no timezone -> ambiguous, rejected
    ]
    for override in bad_inputs:
        response = client.post("/api/events", json=event_payload(**override), headers=headers)
        assert response.status_code == 422, override


def test_cannot_create_event_in_the_past(client, db):
    past = (utc_now() - timedelta(hours=1)).isoformat()
    response = client.post("/api/events", json=event_payload(starts_at=past), headers=admin_headers(client, db))
    assert response.status_code == 400


def test_list_returns_only_upcoming_events_sorted_by_date(client, db):
    headers = admin_headers(client, db)
    later = (utc_now() + timedelta(days=20)).isoformat()
    sooner = (utc_now() + timedelta(days=2)).isoformat()
    client.post("/api/events", json=event_payload(code="LATER", starts_at=later), headers=headers)
    client.post("/api/events", json=event_payload(code="SOON", starts_at=sooner), headers=headers)
    db.add(Event(code="OLD", name="Old", venue="V", category="sports",
                 starts_at=utc_now() - timedelta(days=1), price=100, seats_available=5))
    db.commit()

    response = client.get("/api/events", headers=user_headers(client))
    assert response.status_code == 200
    assert [e["code"] for e in response.json()] == ["SOON", "LATER"]


def test_get_event_by_id(client, db):
    headers = admin_headers(client, db)
    event = client.post("/api/events", json=event_payload(), headers=headers).json()
    response = client.get(f"/api/events/{event['id']}", headers=headers)
    assert response.status_code == 200
    assert response.json()["tickets_sold"] == 0
    assert client.get("/api/events/9999", headers=headers).status_code == 404


def test_normal_user_cannot_update_or_delete(client, db):
    event = client.post("/api/events", json=event_payload(), headers=admin_headers(client, db)).json()
    headers = user_headers(client)
    assert client.put(f"/api/events/{event['id']}", json={"name": "Hacked"}, headers=headers).status_code == 403
    assert client.delete(f"/api/events/{event['id']}", headers=headers).status_code == 403


def test_admin_can_update_event(client, db):
    headers = admin_headers(client, db)
    event = client.post("/api/events", json=event_payload(), headers=headers).json()
    response = client.put(f"/api/events/{event['id']}", json={"name": "Indie Night Reloaded"}, headers=headers)
    assert response.status_code == 200
    assert response.json()["name"] == "Indie Night Reloaded"
    assert client.put("/api/events/9999", json={"name": "x"}, headers=headers).status_code == 404


def test_admin_can_delete_event(client, db):
    headers = admin_headers(client, db)
    event = client.post("/api/events", json=event_payload(), headers=headers).json()
    assert client.delete(f"/api/events/{event['id']}", headers=headers).status_code == 204
    assert client.get(f"/api/events/{event['id']}", headers=headers).status_code == 404
    assert client.delete(f"/api/events/{event['id']}", headers=headers).status_code == 404
