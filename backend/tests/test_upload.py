"""Tests for file upload validation and conversion."""

from fastapi.testclient import TestClient


def test_upload_txt_creates_document(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    files = {"file": ("notes.txt", b"Hello line one\nHello line two", "text/plain")}
    response = client.post("/api/uploads", files=files, headers=owner_headers)
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["title"] == "notes"
    assert "Hello line one" in body["content"]


def test_upload_markdown_converts_formatting(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    markdown = b"# Title\n\nSome **bold** and *italic* text\n\n- item one\n- item two"
    files = {"file": ("readme.md", markdown, "text/markdown")}
    response = client.post("/api/uploads", files=files, headers=owner_headers)
    assert response.status_code == 201, response.text
    content = response.json()["content"]
    assert "<h1>Title</h1>" in content
    assert "<strong>bold</strong>" in content
    assert "<ul>" in content


def test_upload_rejects_unsupported_type(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    files = {"file": ("image.png", b"\x89PNG\r\n", "image/png")}
    response = client.post("/api/uploads", files=files, headers=owner_headers)
    assert response.status_code == 422
    assert "Unsupported file type" in response.json()["detail"]


def test_upload_rejects_non_utf8(
    client: TestClient, owner_headers: dict[str, str]
) -> None:
    files = {"file": ("bad.txt", b"\xff\xfe\x00bad", "text/plain")}
    response = client.post("/api/uploads", files=files, headers=owner_headers)
    assert response.status_code == 422


def test_upload_requires_authentication(client: TestClient) -> None:
    files = {"file": ("notes.txt", b"hello", "text/plain")}
    response = client.post("/api/uploads", files=files)
    assert response.status_code == 401
