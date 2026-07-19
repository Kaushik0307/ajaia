"""Tests for document CRUD, persistence and authorization."""

from fastapi.testclient import TestClient


def _create_document(client: TestClient, headers: dict[str, str], title="My Doc") -> dict:
    response = client.post(
        "/api/documents",
        json={"title": title, "content": "<p>Hello world</p>"},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_create_document(client: TestClient, owner_headers: dict[str, str]) -> None:
    doc = _create_document(client, owner_headers, "First")
    assert doc["title"] == "First"
    assert doc["content"] == "<p>Hello world</p>"
    assert doc["owner"]["email"] == "omkar@example.com"


def test_list_owned_documents(client: TestClient, owner_headers: dict[str, str]) -> None:
    _create_document(client, owner_headers, "Doc A")
    _create_document(client, owner_headers, "Doc B")
    response = client.get("/api/documents", headers=owner_headers)
    assert response.status_code == 200
    titles = {d["title"] for d in response.json()}
    assert {"Doc A", "Doc B"}.issubset(titles)


def test_get_and_update_document(client: TestClient, owner_headers: dict[str, str]) -> None:
    doc = _create_document(client, owner_headers)
    doc_id = doc["id"]

    update = client.patch(
        f"/api/documents/{doc_id}",
        json={"title": "Renamed", "content": "<p>Updated <strong>content</strong></p>"},
        headers=owner_headers,
    )
    assert update.status_code == 200
    assert update.json()["title"] == "Renamed"

    fetched = client.get(f"/api/documents/{doc_id}", headers=owner_headers)
    assert fetched.status_code == 200
    assert "Updated" in fetched.json()["content"]


def test_delete_document(client: TestClient, owner_headers: dict[str, str]) -> None:
    doc = _create_document(client, owner_headers)
    doc_id = doc["id"]
    deleted = client.delete(f"/api/documents/{doc_id}", headers=owner_headers)
    assert deleted.status_code == 204
    missing = client.get(f"/api/documents/{doc_id}", headers=owner_headers)
    assert missing.status_code == 404


def test_title_required_validation(client: TestClient, owner_headers: dict[str, str]) -> None:
    response = client.post(
        "/api/documents", json={"title": "   ", "content": ""}, headers=owner_headers
    )
    assert response.status_code == 422


def test_title_max_length_validation(client: TestClient, owner_headers: dict[str, str]) -> None:
    response = client.post(
        "/api/documents", json={"title": "x" * 101, "content": ""}, headers=owner_headers
    )
    assert response.status_code == 422


def test_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/documents")
    assert response.status_code == 401


def test_non_owner_cannot_access(
    client: TestClient, owner_headers: dict[str, str], other_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    response = client.get(f"/api/documents/{doc['id']}", headers=other_headers)
    assert response.status_code == 403


def test_non_owner_cannot_delete(
    client: TestClient, owner_headers: dict[str, str], other_headers: dict[str, str]
) -> None:
    doc = _create_document(client, owner_headers)
    response = client.delete(f"/api/documents/{doc['id']}", headers=other_headers)
    assert response.status_code == 403
