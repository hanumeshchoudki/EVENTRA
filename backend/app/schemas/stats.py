from pydantic import BaseModel


class StatsTotals(BaseModel):
    events: int
    confirmed_bookings: int
    cancelled_bookings: int
    tickets_sold: int
    revenue: float
    seats_available: int


class EventPerformance(BaseModel):
    id: int
    code: str
    name: str
    tickets_sold: int
    revenue: float
    seats_available: int


class AdminStats(BaseModel):
    totals: StatsTotals
    events: list[EventPerformance]
