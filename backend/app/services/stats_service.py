"""Admin analytics. Every number comes from the bookings table, nothing is invented."""
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.core.timeutils import utc_now
from app.models.booking import Booking
from app.models.event import Event
from app.schemas.stats import AdminStats, EventPerformance, StatsTotals


def admin_stats(db: Session) -> AdminStats:
    confirmed = Booking.status == "confirmed"
    per_event = db.execute(
        select(
            Event.id, Event.code, Event.name, Event.seats_available,
            func.coalesce(func.sum(case((confirmed, Booking.tickets), else_=0)), 0).label("tickets"),
            func.coalesce(func.sum(case((confirmed, Booking.total_price), else_=0)), 0).label("revenue"),
        )
        .outerjoin(Booking, Booking.event_id == Event.id)
        .group_by(Event.id)
        .order_by(func.coalesce(func.sum(case((confirmed, Booking.total_price), else_=0)), 0).desc(), Event.id)
    ).all()

    counts = dict(db.execute(select(Booking.status, func.count()).group_by(Booking.status)).all())
    open_seats = db.scalar(
        select(func.coalesce(func.sum(Event.seats_available), 0)).where(Event.starts_at > utc_now())
    )
    totals = StatsTotals(
        events=len(per_event),
        confirmed_bookings=counts.get("confirmed", 0),
        cancelled_bookings=counts.get("cancelled", 0),
        tickets_sold=sum(int(r.tickets) for r in per_event),
        revenue=float(sum(r.revenue for r in per_event)),
        seats_available=int(open_seats),
    )
    events = [
        EventPerformance(id=r.id, code=r.code, name=r.name, tickets_sold=int(r.tickets),
                         revenue=float(r.revenue), seats_available=r.seats_available)
        for r in per_event
    ]
    return AdminStats(totals=totals, events=events)
