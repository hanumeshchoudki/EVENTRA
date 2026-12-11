"""Registration, login and JWT protection."""
import jwt

from app.core.config import settings
from tests.helpers import PASSWORD, register


def test_register_creates_user_and_returns_token(client):
    response = register(client)
    assert response.status_code == 201
    body = response.json()
    assert body["user"]["email"] == "user@test.dev"
    assert body["user"]["role"] == "user"
    assert "password" not in body["user"] and "password_hash" not in body["user"]
    assert body["access_token"]


def test_password_is_stored_hashed(client, db):
    from app.models.user import User

    register(client)
    user = db.query(User).filter_by(email="user@test.dev").one()
    assert user.password_hash != PASSWORD
    assert user.password_hash.startswith("$2")


def test_register_rejects_duplicate_email(client):
    register(client)
    response = register(client)
    assert response.status_code == 409
    assert "already registered" in response.json()["detail"]


def test_register_ignores_role_in_body(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Sneaky", "email": "x@test.dev", "password": PASSWORD, "role": "admin"},
    )
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "user"


def test_register_validates_input(client):
    response = client.post(
        "/api/auth/register", json={"name": "", "email": "not-an-email", "password": "123"}
    )
    assert response.status_code == 422


def test_login_returns_jwt_with_user_id(client):
    register(client)
    response = client.post("/api/auth/login", json={"email": "user@test.dev", "password": PASSWORD})
    assert response.status_code == 200
    token = response.json()["access_token"]
    claims = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    assert claims["sub"]
    assert claims["role"] == "user"


def test_login_rejects_wrong_password(client):
    register(client)
    response = client.post("/api/auth/login", json={"email": "user@test.dev", "password": "Wrong@123"})
    assert response.status_code == 401


def test_login_rejects_unknown_email(client):
    response = client.post("/api/auth/login", json={"email": "ghost@test.dev", "password": PASSWORD})
    assert response.status_code == 401


def test_me_requires_valid_token(client):
    assert client.get("/api/auth/me").status_code == 401
    bad = client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-token"})
    assert bad.status_code == 401


def test_me_returns_current_user(client):
    token = register(client).json()["access_token"]
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["email"] == "user@test.dev"
