"""Booking and cancellation rules.

Why overbooking is impossible
-----------------------------
Booking uses ONE atomic SQL statement:

    UPDATE events SET seats_available = seats_available - :n
    WHERE id = :id AND seats_available >= :n AND starts_at > :now
    RETURNING price

PostgreSQL takes a row lock for the UPDATE. If two buyers race for the last
seats, the second one waits, re-checks `seats_available >= :n` against the
fresh value and updates zero rows, so it is rejected. A CHECK constraint
(seats_available >= 0) is a second safety net. The booking row is inserted in
the same transaction, so seats and bookings can never disagree.

Cancellation flips status confirmed -> cancelled with a conditional UPDATE and
restores seats in the same transaction. A second cancel matches zero rows, so
seats can never be restored twice.
"""
import secrets

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.core.errors import BadRequest, Conflict, Forbidden, NotFound
from app.core.timeutils import utc_now
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.booking import BookingEvent, BookingOut
from app.services.event_images import image_url
from app.services.ticket_verification import issue_token

STARTED_BOOKING_MSG = "This event has already started and can no longer be booked"
_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no look-alike characters (0/O, 1/I)


def new_reference() -> str:
    return "EVT-" + "".join(secrets.choice(_ALPHABET) for _ in range(8))


def can_cancel(booking: Booking) -> bool:
    return booking.status == "confirmed" and booking.event.starts_at > utc_now()


def to_out(booking: Booking) -> BookingOut:
    event = booking.event
    return BookingOut(
        id=booking.id, reference=booking.reference,
        event=BookingEvent(id=event.id, code=event.code, name=event.name, venue=event.venue,
                           category=event.category, starts_at=event.starts_at, image_url=image_url(event.id)),
        tickets=booking.tickets, unit_price=float(booking.unit_price),
        total_price=float(booking.total_price), status=booking.status,
        booked_at=booking.booked_at, cancelled_at=booking.cancelled_at,
        can_cancel=can_cancel(booking), verification_token=issue_token(booking.id, booking.reference),
    )


def book_tickets(db: Session, user_id: int, event_id: int, tickets: int) -> Booking:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFound("Event not found")
    now = utc_now()
    if event.starts_at <= now:
        raise BadRequest(STARTED_BOOKING_MSG)

    # Atomic check-and-decrement (see module docstring).
    row = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets, Event.starts_at > now)
        .values(seats_available=Event.seats_available - tickets)
        .returning(Event.price)
        .execution_options(synchronize_session=False)
    ).first()

    if row is None:
        db.rollback()
        db.expire_all()
        fresh = db.get(Event, event_id)
        if fresh is None:
            raise NotFound("Event not found")
        if fresh.starts_at <= utc_now():
            raise BadRequest(STARTED_BOOKING_MSG)
        if fresh.seats_available == 0:
            raise Conflict("This event is sold out")
        raise Conflict(f"Only {fresh.seats_available} seat(s) left. Choose {fresh.seats_available} or fewer")

    unit_price = row.price  # price snapshot taken inside the same transaction
    booking = Booking(
        reference=new_reference(), user_id=user_id, event_id=event_id, tickets=tickets,
        unit_price=unit_price, total_price=unit_price * tickets, status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    return list(db.scalars(
        select(Booking).options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    ))


def cancel_booking(db: Session, user_id: int, booking_id: int) -> Booking:
    booking = db.scalar(select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id))
    if booking is None:
        raise NotFound("Booking not found")
    if booking.user_id != user_id:
        raise Forbidden("You can only cancel your own bookings")
    now = utc_now()
    if booking.event.starts_at <= now:
        raise BadRequest("This event has already started, so the booking can no longer be cancelled")

    event_id, tickets = booking.event_id, booking.tickets
    # Conditional update: only one caller can flip confirmed -> cancelled.
    flipped = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == "confirmed")
        .values(status="cancelled", cancelled_at=now)
        .returning(Booking.id)
        .execution_options(synchronize_session=False)
    ).first()
    if flipped is None:
        db.rollback()
        raise Conflict("This booking is already cancelled")

    # Same transaction: seats come back only if the flip above succeeded.
    db.execute(
        update(Event).where(Event.id == event_id)
        .values(seats_available=Event.seats_available + tickets)
        .execution_options(synchronize_session=False)
    )
    db.commit()
    db.expire_all()
    return db.scalar(select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id))
