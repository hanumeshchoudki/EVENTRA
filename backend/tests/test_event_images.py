from tests.helpers import admin_headers, create_event, user_headers


def test_admin_can_upload_and_serve_a_local_event_photo(client, db, monkeypatch, tmp_path):
    from app.services import event_images

    monkeypatch.setattr(event_images, "IMAGE_DIR", tmp_path)
    admin = admin_headers(client, db)
    event = create_event(
        client,
        admin,
        image_credit="Photo Artist",
        image_source="https://unsplash.com/photos/example",
    )
    photo = b"\xff\xd8\xfflocal-jpeg-content"

    upload = client.put(
        f"/api/events/{event['id']}/image",
        content=photo,
        headers={**admin, "Content-Type": "image/jpeg"},
    )
    assert upload.status_code == 200
    assert upload.json()["image_url"].startswith(f"events/{event['id']}/image?")

    served = client.get(f"/api/events/{event['id']}/image")
    assert served.status_code == 200
    assert served.content == photo
    assert served.headers["content-type"] == "image/jpeg"
    assert client.get(f"/api/events/{event['id']}", headers=user_headers(client)).json()["image_url"]

    assert client.delete(f"/api/events/{event['id']}", headers=admin).status_code == 204
    assert not list(tmp_path.iterdir())


def test_event_photo_requires_admin_and_valid_image_type(client, db):
    admin = admin_headers(client, db)
    event = create_event(
        client,
        admin,
        image_credit="Photo Artist",
        image_source="https://www.pexels.com/photo/example",
    )
    path = f"/api/events/{event['id']}/image"

    denied = client.put(path, content=b"not an image", headers={"Content-Type": "image/jpeg"})
    assert denied.status_code == 401
    unsupported = client.put(path, content=b"content", headers={**admin, "Content-Type": "image/png"})
    assert unsupported.status_code == 415
    too_large = client.put(
        path,
        content=b"\xff\xd8\xff" + b"x" * 250_000,
        headers={**admin, "Content-Type": "image/jpeg"},
    )
    assert too_large.status_code == 413


def test_event_photo_source_requires_an_approved_host(client, db):
    response = client.post(
        "/api/events",
        json={
            "code": "PHOTO",
            "name": "Photo Event",
            "venue": "Venue",
            "category": "concert",
            "starts_at": "2035-01-01T10:00:00Z",
            "price": "10",
            "seats_available": 10,
            "image_credit": "Photo Artist",
            "image_source": "https://unsplash.com.attacker.test/photo",
        },
        headers=admin_headers(client, db),
    )
    assert response.status_code == 422
