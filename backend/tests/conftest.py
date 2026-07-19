"""Shared pytest fixtures.

Each test runs against a fresh in-memory SQLite database so tests are fully
isolated and never touch the developer's local ``docflow.db``.
"""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.db.base import Base
from app.db.seed import seed_users
from app.main import app

# In-memory SQLite shared across connections within a single test.
_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Provide a clean database schema seeded with the demo users."""
    Base.metadata.create_all(bind=_engine)
    session = TestingSessionLocal()
    seed_users(session)
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=_engine)


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """A TestClient wired to the test database (startup events disabled)."""

    def override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    # Instantiate WITHOUT the context manager so the startup event (which would
    # create/seed the real file database) never fires during tests.
    test_client = TestClient(app, raise_server_exceptions=True)
    try:
        yield test_client
    finally:
        app.dependency_overrides.clear()


def _auth_headers(client: TestClient, email: str = "omkar@example.com") -> dict[str, str]:
    """Log in as a seeded user and return an Authorization header."""
    response = client.post(
        "/api/auth/login", json={"email": email, "password": "password123"}
    )
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def owner_headers(client: TestClient) -> dict[str, str]:
    return _auth_headers(client, "omkar@example.com")


@pytest.fixture()
def other_headers(client: TestClient) -> dict[str, str]:
    return _auth_headers(client, "demo@example.com")
