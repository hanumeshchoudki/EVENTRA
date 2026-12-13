"""Local event image storage and URL helpers."""
from pathlib import Path
from tempfile import NamedTemporaryFile

from app.core.errors import BadRequest

MAX_IMAGE_BYTES = 250_000
IMAGE_DIR = Path(__file__).resolve().parents[2] / "uploads" / "events"


def image_path(event_id: int) -> Path | None:
    if event_id < 1:
        return None
    for extension in (".webp", ".jpg"):
        candidate = IMAGE_DIR / f"{event_id}{extension}"
        if candidate.is_file():
            return candidate
    return None


def image_url(event_id: int) -> str | None:
    path = image_path(event_id)
    if path is None:
        return None
    return f"events/{event_id}/image?v={path.stat().st_mtime_ns}"


def save_image(event_id: int, content_type: str, data: bytes) -> Path:
    if len(data) > MAX_IMAGE_BYTES:
        raise BadRequest("Event photos must be smaller than 250 KB.")
    if content_type == "image/webp":
        valid = len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
        extension = ".webp"
    elif content_type == "image/jpeg":
        valid = len(data) >= 4 and data[:3] == b"\xff\xd8\xff"
        extension = ".jpg"
    else:
        raise BadRequest("Upload a WebP or JPEG photo.")
    if not valid:
        raise BadRequest("The uploaded file does not match its image type.")

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    target = IMAGE_DIR / f"{event_id}{extension}"
    temporary_path: Path | None = None
    try:
        with NamedTemporaryFile(dir=IMAGE_DIR, prefix=f".{event_id}-", suffix=".tmp", delete=False) as temporary:
            temporary.write(data)
            temporary_path = Path(temporary.name)
        temporary_path.replace(target)
    finally:
        if temporary_path is not None and temporary_path.exists():
            temporary_path.unlink()

    other_extension = ".jpg" if extension == ".webp" else ".webp"
    other_path = IMAGE_DIR / f"{event_id}{other_extension}"
    if other_path.exists():
        other_path.unlink()
    return target


def delete_image(event_id: int) -> None:
    for extension in (".webp", ".jpg"):
        path = IMAGE_DIR / f"{event_id}{extension}"
        if path.exists():
            path.unlink()
