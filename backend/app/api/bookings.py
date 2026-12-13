from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.booking import BookingOut, TicketVerificationOut
from app.services import booking_service as svc
from app.services.ticket_verification import read_token
from app.models.booking import Booking
from sqlalchemy import select
from sqlalchemy.orm import joinedload

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/verify/{token}", response_model=TicketVerificationOut)
def verify_ticket(token: str, db: Session = Depends(get_db)):
    parsed = read_token(token)
    if parsed is None:
        return TicketVerificationOut(
            valid=False, status="invalid", event_name=None, event_starts_at=None, tickets=None
        )
    booking_id, reference = parsed
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.id == booking_id, Booking.reference == reference)
    )
    if booking is None:
        return TicketVerificationOut(
            valid=False, status="invalid", event_name=None, event_starts_at=None, tickets=None
        )
    confirmed = booking.status == "confirmed"
    return TicketVerificationOut(
        valid=confirmed,
        status=booking.status,
        event_name=booking.event.name,
        event_starts_at=booking.event.starts_at,
        tickets=booking.tickets,
    )


@router.get("/me", response_model=list[BookingOut])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [svc.to_out(b) for b in svc.list_user_bookings(db, user.id)]


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(booking_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return svc.to_out(svc.cancel_booking(db, user.id, booking_id))
