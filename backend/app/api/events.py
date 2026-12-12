from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from pydantic import AwareDatetime
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.db.session import get_db
from app.models.user import User
from app.schemas.booking import BookingOut, BookRequest
from app.schemas.event import AddSeatsRequest, Category, EventCreate, EventOut, EventUpdate
from app.services import booking_service, event_service as svc

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def list_events(db: Session = Depends(get_db)):
    return svc.to_out_many(db, svc.list_upcoming(db))


# NOTE: /search must be declared before /{event_id} so "search" is not read as an id.
@router.get("/search", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def search_events(
    db: Session = Depends(get_db),
    name: Annotated[str | None, Query(max_length=150)] = None,
    venue: Annotated[str | None, Query(max_length=150)] = None,
    category: Category | None = None,
    start_date: AwareDatetime | None = None,
    end_date: AwareDatetime | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
):
    events = svc.search_events(
        db, name=name, venue=venue, category=category, start_date=start_date,
        end_date=end_date, min_price=min_price, max_price=max_price,
    )
    return svc.to_out_many(db, events)


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
def create_event(data: EventCreate, db: Session = Depends(get_db)):
    return svc.to_out(svc.create_event(db, data), 0)


@router.get("/{event_id}", response_model=EventOut, dependencies=[Depends(get_current_user)])
def get_event(event_id: int, db: Session = Depends(get_db)):
    return svc.to_out_many(db, [svc.get_event(db, event_id)])[0]


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(event_id: int, data: EventUpdate, db: Session = Depends(get_db)):
    return svc.to_out_many(db, [svc.update_event(db, event_id, data)])[0]


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_admin)])
def delete_event(event_id: int, db: Session = Depends(get_db)):
    svc.delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_event(event_id: int, data: BookRequest, user: User = Depends(get_current_user),
               db: Session = Depends(get_db)):
    booking = booking_service.book_tickets(db, user.id, event_id, data.tickets)
    return booking_service.to_out(booking)


@router.post("/{event_id}/add-seats", response_model=EventOut, dependencies=[Depends(require_admin)])
def add_seats(event_id: int, data: AddSeatsRequest, db: Session = Depends(get_db)):
    return svc.to_out_many(db, [svc.add_seats(db, event_id, data.seats)])[0]
