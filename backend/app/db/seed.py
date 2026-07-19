"""Seed the database with the two demo users (and sample content).

Idempotent: running it multiple times will not create duplicates.
"""

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.document import Document
from app.models.user import User
from app.utils.html import html_to_text

SEED_USERS = [
    {"email": "omkar@example.com", "full_name": "Omkar", "password": "password123"},
    {"email": "demo@example.com", "full_name": "Demo User", "password": "password123"},
]

_WELCOME_HTML = (
    "<h2>Welcome to DocFlow</h2>"
    "<p>This is a sample document to get you started. Try <strong>bold</strong>, "
    "<em>italic</em>, and <u>underline</u> formatting using the toolbar above.</p>"
    "<ul><li>Create new documents</li><li>Upload .txt or .md files</li>"
    "<li>Share documents with your teammate</li></ul>"
    "<p>Changes autosave two seconds after you stop typing.</p>"
)


def seed_users(db: Session) -> None:
    """Create the seeded users if they do not already exist."""
    for data in SEED_USERS:
        existing = db.query(User).filter(User.email == data["email"]).first()
        if existing is None:
            db.add(
                User(
                    email=data["email"],
                    full_name=data["full_name"],
                    hashed_password=hash_password(data["password"]),
                )
            )
    db.commit()


def seed_sample_document(db: Session) -> None:
    """Give the primary user one welcome document for a nicer first run."""
    owner = db.query(User).filter(User.email == "omkar@example.com").first()
    if owner is None:
        return
    has_docs = db.query(Document).filter(Document.owner_id == owner.id).first()
    if has_docs is None:
        db.add(
            Document(
                title="Welcome to DocFlow",
                content=_WELCOME_HTML,
                content_text=html_to_text(_WELCOME_HTML),
                owner_id=owner.id,
            )
        )
        db.commit()


def run_seed() -> None:
    """Entry point used at startup and via ``python -m app.db.seed``."""
    db = SessionLocal()
    try:
        seed_users(db)
        seed_sample_document(db)
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
    print("Database seeded with demo users.")
