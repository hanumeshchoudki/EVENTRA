"""Small helpers shared by tests."""
from datetime import timedelta

from app.core.security import hash_password
from app.core.timeutils import utc_now
from app.models.user import User

PASSWORD = "Secret@123"


def register(client, email="user@test.dev", name="Test User", password=PASSWORD):
    return client.post(
        "/api/auth/register", json={"name": name, "email": email, "password": password}
    )


def user_headers(client, email="user@test.dev"):
    register(client, email=email)
    token = client.post(
        "/api/auth/login", json={"email": email, "password": PASSWORD}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def admin_headers(client, db, email="admin@test.dev"):
    db.add(User(name="Admin", email=email, password_hash=hash_password(PASSWORD), role="admin"))
    db.commit()
    token = client.post(
        "/api/auth/login", json={"email": email, "password": PASSWORD}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def event_payload(**overrides):
    data = {
        "code": "EVT001",
        "name": "Indie Night Live",
        "venue": "Palace Grounds, Bangalore",
        "category": "concert",
        "starts_at": (utc_now() + timedelta(days=10)).isoformat(),
        "price": "499.00",
        "seats_available": 100,
        "description": "An evening of indie bands.",
    }
    data.update(overrides)
    return data


def create_event(client, headers, **overrides):
    """Create an event through the admin API and return its JSON."""
    response = client.post("/api/events", json=event_payload(**overrides), headers=headers)
    assert response.status_code == 201, response.text
    return response.json()
