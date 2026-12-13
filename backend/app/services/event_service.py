"""Event rules: unique codes, admin CRUD, upcoming list, search, add seats."""
from collections.abc import Iterable

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import BadRequest, Conflict, NotFound
from app.core.timeutils import utc_now
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.event import EventCreate, EventOut, EventUpdate
from app.services.event_images import delete_image, image_url


def tickets_sold(db: Session, event_ids: Iterable[int]) -> dict[int, int]:
    """Real popularity data: tickets in confirmed bookings, per event."""
    ids = list(event_ids)
    if not ids:
        return {}
    rows = db.execute(
        select(Booking.event_id, func.coalesce(func.sum(Booking.tickets), 0))
        .where(Booking.event_id.in_(ids), Booking.status == "confirmed")
        .group_by(Booking.event_id)
    ).all()
    return {event_id: int(total) for event_id, total in rows}


def to_out(event: Event, sold: int) -> EventOut:
    return EventOut(
        id=event.id, code=event.code, name=event.name, venue=event.venue,
        category=event.category, description=event.description or "",
        image_url=image_url(event.id), image_credit=event.image_credit, image_source=event.image_source,
        starts_at=event.starts_at, price=float(event.price),
        seats_available=event.seats_available, tickets_sold=sold,
        has_started=event.starts_at <= utc_now(),
    )


def to_out_many(db: Session, events: list[Event]) -> list[EventOut]:
    sold = tickets_sold(db, (e.id for e in events))
    return [to_out(e, sold.get(e.id, 0)) for e in events]


def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFound("Event not found")
    return event


def _ensure_code_free(db: Session, code: str, exclude_id: int | None = None) -> None:
    query = select(Event.id).where(Event.code == code)
    if exclude_id is not None:
        query = query.where(Event.id != exclude_id)
    if db.scalar(query) is not None:
        raise Conflict(f"Event code {code} is already in use")


def _ensure_future(starts_at) -> None:
    if starts_at <= utc_now():
        raise BadRequest("Event date and time must be in the future")


def _commit(db: Session, event: Event, code: str) -> Event:
    try:
        db.commit()
    except IntegrityError:  # unique constraint is the final safety net
        db.rollback()
        raise Conflict(f"Event code {code} is already in use")
    db.refresh(event)
    return event


def create_event(db: Session, data: EventCreate) -> Event:
    _ensure_code_free(db, data.code)
    _ensure_future(data.starts_at)
    values = data.model_dump()
    if values["image_source"] is not None:
        values["image_source"] = str(values["image_source"])
    event = Event(**values)
    db.add(event)
    return _commit(db, event, data.code)


def update_event(db: Session, event_id: int, data: EventUpdate) -> Event:
    event = get_event(db, event_id)
    changes = data.model_dump(exclude_unset=True)
    if changes.get("image_source") is not None:
        changes["image_source"] = str(changes["image_source"])
    if "code" in changes:
        _ensure_code_free(db, changes["code"], exclude_id=event.id)
    if "starts_at" in changes:
        _ensure_future(changes["starts_at"])
    for field, value in changes.items():
        setattr(event, field, value)
    return _commit(db, event, event.code)


def delete_event(db: Session, event_id: int) -> None:
    event = get_event(db, event_id)
    active = db.scalar(
        select(func.count()).select_from(Booking)
        .where(Booking.event_id == event.id, Booking.status == "confirmed")
    )
    if active:
        raise Conflict("This event has confirmed bookings. Ask attendees to cancel first.")
    db.delete(event)
    db.commit()
    delete_image(event_id)


def list_upcoming(db: Session) -> list[Event]:
    return list(db.scalars(select(Event).where(Event.starts_at > utc_now()).order_by(Event.starts_at, Event.id)))


def search_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date=None,
    end_date=None,
    min_price=None,
    max_price=None,
) -> list[Event]:
    """Upcoming events matching ALL given filters (filters are optional)."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise BadRequest("min_price cannot be greater than max_price")
    if start_date is not None and end_date is not None and start_date > end_date:
        raise BadRequest("start_date cannot be after end_date")

    query = select(Event).where(Event.starts_at > utc_now())
    # autoescape=True makes '%' and '_' behave as plain characters.
    if name and name.strip():
        query = query.where(Event.name.icontains(name.strip(), autoescape=True))
    if venue and venue.strip():
        query = query.where(Event.venue.icontains(venue.strip(), autoescape=True))
    if category:
        query = query.where(Event.category == category)
    if start_date is not None:
        query = query.where(Event.starts_at >= start_date)
    if end_date is not None:
        query = query.where(Event.starts_at <= end_date)
    if min_price is not None:
        query = query.where(Event.price >= min_price)
    if max_price is not None:
        query = query.where(Event.price <= max_price)
    return list(db.scalars(query.order_by(Event.starts_at, Event.id)))


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Atomically add seats (seats = seats + n), so concurrent admin calls never lose updates."""
    get_event(db, event_id)
    row = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.starts_at > utc_now())
        .values(seats_available=Event.seats_available + seats)
        .returning(Event.id)
        .execution_options(synchronize_session=False)
    ).first()
    if row is None:
        db.rollback()
        raise BadRequest("This event has already started, so seats cannot be added")
    db.commit()
    db.expire_all()
    return get_event(db, event_id)
