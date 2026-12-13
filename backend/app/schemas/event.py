from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal
from urllib.parse import urlparse

from pydantic import AwareDatetime, BaseModel, Field, HttpUrl, StrictInt, field_validator, model_validator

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


def _clean_event_text(value: str | None) -> str | None:
    if value is None:
        return value
    value = value.strip()
    if not value:
        raise ValueError("must not be blank")
    return value


def _validate_approved_image_source(value: HttpUrl | None) -> HttpUrl | None:
    if value is None:
        return value
    host = urlparse(str(value)).hostname or ""
    if not (host == "unsplash.com" or host.endswith(".unsplash.com") or host == "pexels.com" or host.endswith(".pexels.com")):
        raise ValueError("Photo sources must be Unsplash or Pexels.")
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
    image_credit: str | None = Field(default=None, max_length=150)
    image_source: HttpUrl | None = None

    _code = field_validator("code")(_clean_code)

    @field_validator("name", "venue", "image_credit")
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return _clean_event_text(value)

    @field_validator("image_source")
    @classmethod
    def _approved_image_source(cls, value: HttpUrl | None) -> HttpUrl | None:
        return _validate_approved_image_source(value)

    @model_validator(mode="after")
    def _image_credit_matches_source(self):
        if bool(self.image_credit) != bool(self.image_source):
            raise ValueError("Add both a photographer credit and an Unsplash or Pexels source link.")
        return self


class EventUpdate(BaseModel):
    code: Code | None = None
    name: str | None = Field(default=None, min_length=1, max_length=150)
    venue: str | None = Field(default=None, min_length=1, max_length=150)
    category: Category | None = None
    starts_at: AwareDatetime | None = None
    price: Price | None = None
    seats_available: Seats | None = None
    description: str | None = Field(default=None, max_length=2000)
    image_credit: str | None = Field(default=None, max_length=150)
    image_source: HttpUrl | None = None

    _code = field_validator("code")(_clean_code)

    @field_validator("name", "venue", "image_credit")
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        return _clean_event_text(value)

    @field_validator("image_source")
    @classmethod
    def _approved_image_source(cls, value: HttpUrl | None) -> HttpUrl | None:
        return _validate_approved_image_source(value)

    @model_validator(mode="after")
    def _no_nulls(self):
        for name in self.model_fields_set:
            if getattr(self, name) is None:
                raise ValueError(f"{name} cannot be null")
        return self

    @model_validator(mode="after")
    def _image_credit_matches_source(self):
        if ("image_credit" in self.model_fields_set) != ("image_source" in self.model_fields_set):
            raise ValueError("Update both the photographer credit and photo source together.")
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
    image_url: str | None
    image_credit: str | None
    image_source: str | None
    starts_at: datetime
    price: float
    seats_available: int
    tickets_sold: int
    has_started: bool


class EventImageOut(BaseModel):
    image_url: str
