"""Registration and login rules."""
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import Conflict, Unauthorized
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest


def _normalise(email: str) -> str:
    return email.strip().lower()


def register_user(db: Session, data: RegisterRequest) -> tuple[User, str]:
    email = _normalise(data.email)
    if db.scalar(select(User).where(User.email == email)):
        raise Conflict("This email is already registered")
    user = User(name=data.name.strip(), email=email, password_hash=hash_password(data.password), role="user")
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # two registrations racing for the same email
        db.rollback()
        raise Conflict("This email is already registered")
    db.refresh(user)
    return user, create_access_token(user.id, user.role)


def authenticate(db: Session, data: LoginRequest) -> tuple[User, str]:
    user = db.scalar(select(User).where(User.email == _normalise(data.email)))
    if not user or not verify_password(data.password, user.password_hash):
        raise Unauthorized("Incorrect email or password")
    return user, create_access_token(user.id, user.role)
