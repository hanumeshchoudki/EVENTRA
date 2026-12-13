from tests.helpers import admin_headers, create_event, user_headers


def test_booking_qr_token_verifies_without_exposing_attendee_data(client, db):
    admin = admin_headers(client, db)
    event = create_event(client, admin)
    user = user_headers(client)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user,
    ).json()

    response = client.get(f"/api/bookings/verify/{booking['verification_token']}")
    assert response.status_code == 200
    assert response.json() == {
        "valid": True,
        "status": "confirmed",
        "event_name": event["name"],
        "event_starts_at": event["starts_at"],
        "tickets": 2,
    }


def test_cancelled_and_tampered_ticket_tokens_are_not_valid(client, db):
    admin = admin_headers(client, db)
    event = create_event(client, admin)
    user = user_headers(client)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=user,
    ).json()
    token = booking["verification_token"]

    assert client.post(f"/api/bookings/{booking['id']}/cancel", headers=user).status_code == 200
    cancelled = client.get(f"/api/bookings/verify/{token}").json()
    assert cancelled["valid"] is False
    assert cancelled["status"] == "cancelled"

    changed_token = token[:-1] + ("A" if token[-1] != "A" else "B")
    invalid = client.get(f"/api/bookings/verify/{changed_token}").json()
    assert invalid["valid"] is False
    assert invalid["status"] == "invalid"
    assert invalid["event_name"] is None
