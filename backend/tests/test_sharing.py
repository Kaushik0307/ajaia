"""Tests for the document sharing flow and its validation rules."""

from fastapi.testclient import TestClient


def _create_document(client: TestClient, headers: dict[str, str]) -> dict:
    response = client.post(
        "/api/documents",
        json={"title": "Shared Doc", "content": "<p>content</p>"},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_owner_can_share_and_recipient_sees_it(
    client: TestClient, owner_headers: dict[str, str], other_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)

    share = client.post(
        f"/api/documents/{doc['id']}/shares",
        json={"email": "demo@example.com"},
        headers=owner_headers,
    )
    assert share.status_code == 201
    assert share.json()["user"]["email"] == "demo@example.com"

    shared_list = client.get("/api/documents/shared", headers=other_headers)
    assert shared_list.status_code == 200
    assert any(d["id"] == doc["id"] for d in shared_list.json())

    # Recipient can open the shared document.
    opened = client.get(f"/api/documents/{doc['id']}", headers=other_headers)
    assert opened.status_code == 200


def test_cannot_share_with_self(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    response = client.post(
        f"/api/documents/{doc['id']}/shares",
        json={"email": "omkar@example.com"},
        headers=owner_headers,
    )
    assert response.status_code == 422


def test_cannot_share_twice(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    payload = {"email": "demo@example.com"}
    first = client.post(f"/api/documents/{doc['id']}/shares", json=payload, headers=owner_headers)
    assert first.status_code == 201
    second = client.post(f"/api/documents/{doc['id']}/shares", json=payload, headers=owner_headers)
    assert second.status_code == 409


def test_share_with_unknown_email(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    response = client.post(
        f"/api/documents/{doc['id']}/shares",
        json={"email": "nobody@example.com"},
        headers=owner_headers,
    )
    assert response.status_code == 404


def test_non_owner_cannot_share(
    client: TestClient, owner_headers: dict[str, str], other_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    response = client.post(
        f"/api/documents/{doc['id']}/shares",
        json={"email": "demo@example.com"},
        headers=other_headers,
    )
    assert response.status_code == 403


def test_revoke_share(
    client: TestClient, owner_headers: dict[str, str], other_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    share = client.post(
        f"/api/documents/{doc['id']}/shares",
        json={"email": "demo@example.com"},
        headers=owner_headers,
    )
    user_id = share.json()["user"]["id"]

    revoked = client.delete(
        f"/api/documents/{doc['id']}/shares/{user_id}", headers=owner_headers
    )
    assert revoked.status_code == 204

    # After revoke the recipient loses access.
    opened = client.get(f"/api/documents/{doc['id']}", headers=other_headers)
    assert opened.status_code == 403
