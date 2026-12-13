"""Signed, read-only ticket verification tokens."""
import base64
import hashlib
import hmac
import json

from app.core.config import settings


def issue_token(booking_id: int, reference: str) -> str:
    payload = json.dumps(
        {"booking_id": booking_id, "reference": reference},
        separators=(",", ":"),
        sort_keys=True,
    ).encode("utf-8")
    encoded = base64.urlsafe_b64encode(payload).rstrip(b"=").decode("ascii")
    signature = hmac.new(settings.jwt_secret.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
    encoded_signature = base64.urlsafe_b64encode(signature).rstrip(b"=").decode("ascii")
    return f"{encoded}.{encoded_signature}"


def read_token(token: str) -> tuple[int, str] | None:
    if len(token) > 512:
        return None
    try:
        encoded, encoded_signature = token.split(".", 1)
        payload_bytes = encoded.encode("ascii")
        signature = base64.urlsafe_b64decode(encoded_signature + "=" * (-len(encoded_signature) % 4))
        expected = hmac.new(settings.jwt_secret.encode("utf-8"), payload_bytes, hashlib.sha256).digest()
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)))
        if not isinstance(payload, dict):
            return None
        booking_id = payload.get("booking_id")
        reference = payload.get("reference")
        if type(booking_id) is not int or booking_id < 1 or not isinstance(reference, str):
            return None
        return booking_id, reference
    except (ValueError, UnicodeDecodeError, json.JSONDecodeError):
        return None
