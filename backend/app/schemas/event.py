from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, Field, StrictInt, field_validator, model_validator

Category = Literal["concert", "conference", "sports", "theatre", "comedy", "workshop"]
Price = Annotated[Decimal, Field(ge=0, le=1_000_000, max_digits=10, decimal_places=2)]
Seats = Annotated[StrictInt, Field(ge=0, le=1_000_000)]
Code = Annotated[str, Field(min_length=1, max_length=30)]


def _clean_code(value: str | None) -> str | None:
    if value is None:
        return value
    value = value.strip().upper()
    if not value or not all(ch.isalnum() or ch in "-_" for ch in value):
        raise ValueError("Event code may only contain letters, numbers, - and _")
    return value


class EventCreate(BaseModel):
    code: Code
    name: str = Field(min_length=1, max_length=150)
    venue: str = Field(min_length=1, max_length=150)
    category: Category
    starts_at: AwareDatetime  # must include a timezone offset, e.g. +05:30 or Z
    price: Price
    seats_available: Seats
    description: str = Field(default="", max_length=2000)

    _code = field_validator("code")(_clean_code)

    @field_validator("name", "venue")
    @classmethod
    def _strip(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value.strip()


class EventUpdate(BaseModel):
    code: Code | None = None
    name: str | None = Field(default=None, min_length=1, max_length=150)
    venue: str | None = Field(default=None, min_length=1, max_length=150)
    category: Category | None = None
    starts_at: AwareDatetime | None = None
    price: Price | None = None
    seats_available: Seats | None = None
    description: str | None = Field(default=None, max_length=2000)

    _code = field_validator("code")(_clean_code)

    @model_validator(mode="after")
    def _no_nulls(self):
        for name in self.model_fields_set:
            if getattr(self, name) is None:
                raise ValueError(f"{name} cannot be null")
        return self


class AddSeatsRequest(BaseModel):
    seats: Annotated[StrictInt, Field(ge=1, le=100_000)]


class EventOut(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    category: str
    description: str
    starts_at: datetime
    price: float
    seats_available: int
    tickets_sold: int
    has_started: bool
