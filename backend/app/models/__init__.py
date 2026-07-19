"""ORM models package.

Importing the models here ensures they are registered on the shared
``Base.metadata`` before ``create_all`` / Alembic autogeneration runs.
"""

from app.models.document import Document
from app.models.share import DocumentShare
from app.models.user import User

__all__ = ["User", "Document", "DocumentShare"]
