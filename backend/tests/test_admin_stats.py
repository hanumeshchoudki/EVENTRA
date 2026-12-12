"""GET /api/admin/stats: analytics computed from real bookings."""
from tests.helpers import admin_headers, create_event, user_headers


def test_stats_are_admin_only(client, db):
    assert client.get("/api/admin/stats").status_code == 401
    assert client.get("/api/admin/stats", headers=user_headers(client)).status_code == 403


def test_stats_with_no_data(client, db):
    body = client.get("/api/admin/stats", headers=admin_headers(client, db)).json()
    assert body["totals"] == {
        "events": 0, "confirmed_bookings": 0, "cancelled_bookings": 0,
        "tickets_sold": 0, "revenue": 0.0, "seats_available": 0,
    }
    assert body["events"] == []


def test_stats_reflect_bookings_and_cancellations(client, db):
    admin = admin_headers(client, db)
    rock = create_event(client, admin, code="ROCK", price="500", seats_available=100)
    jazz = create_event(client, admin, code="JAZZ", price="200", seats_available=50)
    user = user_headers(client)
    client.post(f"/api/events/{rock['id']}/book", json={"tickets": 4}, headers=user)
    cancelled = client.post(f"/api/events/{jazz['id']}/book", json={"tickets": 2}, headers=user).json()
    client.post(f"/api/events/{jazz['id']}/book", json={"tickets": 3}, headers=user)
    client.post(f"/api/bookings/{cancelled['id']}/cancel", headers=user)

    body = client.get("/api/admin/stats", headers=admin).json()
    assert body["totals"]["events"] == 2
    assert body["totals"]["confirmed_bookings"] == 2
    assert body["totals"]["cancelled_bookings"] == 1
    assert body["totals"]["tickets_sold"] == 7
    assert body["totals"]["revenue"] == 4 * 500 + 3 * 200
    assert body["totals"]["seats_available"] == (100 - 4) + (50 - 3)

    by_code = {e["code"]: e for e in body["events"]}
    assert by_code["ROCK"]["tickets_sold"] == 4 and by_code["ROCK"]["revenue"] == 2000.0
    assert by_code["JAZZ"]["tickets_sold"] == 3 and by_code["JAZZ"]["revenue"] == 600.0
    assert body["events"][0]["code"] == "ROCK"  # best performing first
