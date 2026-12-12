"""Create the admin account and (optionally) demo events.

Usage (from the backend folder):
    python -m app.seed            # admin only
    python -m app.seed --demo     # admin + demo user + sample events
Safe to run more than once.
"""
import sys
from datetime import timedelta

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.core.timeutils import utc_now
from app.db.session import SessionLocal
from app.models.event import Event
from app.models.user import User

DEMO_EVENTS = [
    ("NEON-001", "Neon Nights Festival", "Palace Grounds, Bangalore", "concert", 12, 1499, 400,
     "Two stages, ten indie and electronic acts, one long night."),
    ("DEVS-002", "Build Summit 2027", "BIEC, Bangalore", "conference", 20, 2499, 250,
     "A one-day conference on shipping reliable software."),
    ("CRIC-003", "Charity T20 Cup", "Chinnaswamy Stadium, Bangalore", "sports", 9, 350, 1200,
     "An evening T20 match with proceeds going to local schools."),
    ("HAML-004", "Hamlet Reimagined", "Ranga Shankara, Bangalore", "theatre", 6, 600, 120,
     "A modern retelling in English and Kannada."),
    ("LAFF-005", "Standup Saturday", "Good Shepherd Auditorium, Bangalore", "comedy", 4, 799, 180,
     "Five comedians, one stage, no filter."),
    ("CODE-006", "Hands-on FastAPI Workshop", "91springboard, Koramangala", "workshop", 15, 0, 40,
     "Build and test a REST API in an afternoon. Free entry."),
    ("JAZZ-007", "Blue Note Jazz Evening", "Bangalore International Centre", "concert", 30, 1200, 150,
     "Live jazz quartet with dinner seating."),
    ("RUN-008", "Cubbon Park 10K", "Cubbon Park, Bangalore", "sports", 40, 500, 800,
     "Timed 10K run through the city's green heart."),
]


def seed(demo: bool = False) -> None:
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.email == settings.admin_email.lower())):
            db.add(User(name="EVENTRA Admin", email=settings.admin_email.lower(),
                        password_hash=hash_password(settings.admin_password), role="admin"))
            print(f"Created admin {settings.admin_email}")
        if demo:
            if not db.scalar(select(User).where(User.email == "demo@eventra.dev")):
                db.add(User(name="Demo User", email="demo@eventra.dev",
                            password_hash=hash_password("Demo@12345"), role="user"))
                print("Created demo user demo@eventra.dev")
            for code, name, venue, category, days, price, seats, description in DEMO_EVENTS:
                if not db.scalar(select(Event).where(Event.code == code)):
                    db.add(Event(code=code, name=name, venue=venue, category=category,
                                 starts_at=utc_now() + timedelta(days=days, hours=3), price=price,
                                 seats_available=seats, description=description))
                    print(f"Created event {code}")
        db.commit()


if __name__ == "__main__":
    seed(demo="--demo" in sys.argv)
