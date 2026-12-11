"""Time policy: every timestamp is stored and compared in UTC (timestamptz).
The frontend converts to the viewer's local time for display."""
from datetime import datetime, timezone


def utc_now() -> datetime:
    return datetime.now(timezone.utc)
