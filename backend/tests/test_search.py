"""GET /api/events/search: name, venue, category, date range, price range."""
from datetime import timedelta

import pytest

from app.core.timeutils import utc_now
from app.models.event import Event
from tests.helpers import user_headers


def _add(db, code, name, venue, category, days, price):
    db.add(Event(code=code, name=name, venue=venue, category=category,
                 starts_at=utc_now() + timedelta(days=days), price=price, seats_available=10))


@pytest.fixture
def seeded(db):
    _add(db, "C1", "Rock Revival", "Palace Grounds", "concert", 5, 800)
    _add(db, "C2", "Jazz Evenings", "Blue Note Hall", "concert", 15, 1500)
    _add(db, "T1", "Hamlet Reimagined", "Rangashankara", "theatre", 8, 400)
    _add(db, "S1", "City Marathon", "Cubbon Park", "sports", 30, 0)
    _add(db, "OLD", "Rock Throwback", "Palace Grounds", "concert", -3, 300)  # past: never listed
    db.commit()


def codes(response):
    return sorted(e["code"] for e in response.json())


def test_search_without_filters_returns_all_upcoming(client, seeded):
    response = client.get("/api/events/search", headers=user_headers(client))
    assert response.status_code == 200
    assert codes(response) == ["C1", "C2", "S1", "T1"]


def test_search_requires_login(client):
    assert client.get("/api/events/search").status_code == 401


def test_search_by_name_is_case_insensitive_partial(client, seeded):
    response = client.get("/api/events/search", params={"name": "rock"}, headers=user_headers(client))
    assert codes(response) == ["C1"]


def test_search_by_venue(client, seeded):
    response = client.get("/api/events/search", params={"venue": "palace"}, headers=user_headers(client))
    assert codes(response) == ["C1"]


def test_search_by_category(client, seeded):
    response = client.get("/api/events/search", params={"category": "concert"}, headers=user_headers(client))
    assert codes(response) == ["C1", "C2"]


def test_search_by_date_range(client, seeded):
    start = (utc_now() + timedelta(days=6)).isoformat()
    end = (utc_now() + timedelta(days=20)).isoformat()
    response = client.get("/api/events/search", params={"start_date": start, "end_date": end},
                          headers=user_headers(client))
    assert codes(response) == ["C2", "T1"]


def test_search_by_price_range_includes_free_events(client, seeded):
    headers = user_headers(client)
    free = client.get("/api/events/search", params={"max_price": 0}, headers=headers)
    assert codes(free) == ["S1"]
    mid = client.get("/api/events/search", params={"min_price": 400, "max_price": 800}, headers=headers)
    assert codes(mid) == ["C1", "T1"]


def test_filters_combine_with_and(client, seeded):
    response = client.get("/api/events/search", params={"category": "concert", "max_price": 1000},
                          headers=user_headers(client))
    assert codes(response) == ["C1"]


def test_search_with_no_match_returns_empty_list(client, seeded):
    response = client.get("/api/events/search", params={"name": "zzz"}, headers=user_headers(client))
    assert response.status_code == 200 and response.json() == []


def test_search_rejects_inverted_ranges(client, seeded):
    headers = user_headers(client)
    price = client.get("/api/events/search", params={"min_price": 900, "max_price": 100}, headers=headers)
    assert price.status_code == 400
    dates = client.get("/api/events/search", headers=headers, params={
        "start_date": (utc_now() + timedelta(days=9)).isoformat(),
        "end_date": (utc_now() + timedelta(days=2)).isoformat()})
    assert dates.status_code == 400


def test_search_rejects_unknown_category(client, seeded):
    response = client.get("/api/events/search", params={"category": "party"}, headers=user_headers(client))
    assert response.status_code == 422


def test_search_treats_wildcards_as_plain_text(client, seeded):
    response = client.get("/api/events/search", params={"name": "%"}, headers=user_headers(client))
    assert response.json() == []
