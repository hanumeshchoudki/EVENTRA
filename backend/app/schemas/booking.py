from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StrictInt


class BookRequest(BaseModel):
    # StrictInt: rejects "2", 2.5 and true. The value must be a real whole number >= 1.
    tickets: Annotated[StrictInt, Field(ge=1, le=100_000)]


class BookingEvent(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    image_url: str | None


class BookingOut(BaseModel):
    id: int
    reference: str
    event: BookingEvent
    tickets: int
    unit_price: float
    total_price: float
    status: str
    booked_at: datetime
    cancelled_at: datetime | None
    can_cancel: bool
    verification_token: str


class TicketVerificationOut(BaseModel):
    valid: bool
    status: Literal["confirmed", "cancelled", "invalid"]
    event_name: str | None
    event_starts_at: datetime | None
    tickets: int | None
