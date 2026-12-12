"""ORM models. Importing this package registers every table on Base.metadata."""
from app.models.booking import Booking  # noqa: F401
from app.models.event import Event  # noqa: F401
from app.models.user import User  # noqa: F401
