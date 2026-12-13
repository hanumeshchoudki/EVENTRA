from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from pydantic import AwareDatetime
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.core.errors import BadRequest
from app.db.session import get_db
from app.models.user import User
from app.schemas.booking import BookingOut, BookRequest
from app.schemas.event import AddSeatsRequest, Category, EventCreate, EventImageOut, EventOut, EventUpdate
from app.services import booking_service, event_service as svc
from app.services import event_images

router = APIRouter(prefix="/api/events", tags=["events"])


async def _read_event_image(request: Request) -> tuple[str, bytes]:
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if content_type not in {"image/webp", "image/jpeg"}:
        raise HTTPException(status_code=415, detail="Upload a WebP or JPEG photo.")

    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > event_images.MAX_IMAGE_BYTES:
                raise HTTPException(status_code=413, detail="Event photos must be smaller than 250 KB.")
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid Content-Length header.") from exc

    chunks: list[bytes] = []
    size = 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > event_images.MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="Event photos must be smaller than 250 KB.")
        chunks.append(chunk)
    if not chunks:
        raise HTTPException(status_code=400, detail="The uploaded photo is empty.")
    return content_type, b"".join(chunks)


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


@router.get("/{event_id}/image")
def get_event_image(event_id: int, db: Session = Depends(get_db)):
    svc.get_event(db, event_id)
    path = event_images.image_path(event_id)
    if path is None:
        raise HTTPException(status_code=404, detail="This event does not have a custom photo.")
    return FileResponse(
        path,
        media_type="image/webp" if path.suffix == ".webp" else "image/jpeg",
        headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"},
    )


@router.put("/{event_id}/image", response_model=EventImageOut, dependencies=[Depends(require_admin)])
async def upload_event_image(event_id: int, request: Request, db: Session = Depends(get_db)):
    event = svc.get_event(db, event_id)
    if not event.image_credit or not event.image_source:
        raise HTTPException(status_code=400, detail="Add the photographer credit and source link before uploading.")
    content_type, data = await _read_event_image(request)
    try:
        event_images.save_image(event_id, content_type, data)
    except BadRequest as exc:
        raise HTTPException(status_code=400, detail=exc.message) from exc
    return EventImageOut(image_url=event_images.image_url(event_id))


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
