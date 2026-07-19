"""Data-access layer for documents."""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.document import Document
from app.models.share import DocumentShare


class DocumentRepository:
    """CRUD and query operations for :class:`Document`."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_id(self, document_id: int) -> Document | None:
        stmt = (
            select(Document)
            .options(joinedload(Document.owner))
            .where(Document.id == document_id)
        )
        return self._db.scalar(stmt)

    def list_owned(self, owner_id: int) -> list[Document]:
        stmt = (
            select(Document)
            .options(joinedload(Document.owner))
            .where(Document.owner_id == owner_id)
            .order_by(Document.updated_at.desc())
        )
        return list(self._db.scalars(stmt).all())

    def list_shared_with(self, user_id: int) -> list[Document]:
        stmt = (
            select(Document)
            .options(joinedload(Document.owner))
            .join(DocumentShare, DocumentShare.document_id == Document.id)
            .where(DocumentShare.user_id == user_id)
            .order_by(Document.updated_at.desc())
        )
        return list(self._db.scalars(stmt).all())

    def search_accessible(self, user_id: int, query: str) -> list[Document]:
        """Search documents the user owns or has shared access to.

        Matches on title or plain-text content (case-insensitive).
        """
        like = f"%{query.lower()}%"
        stmt = (
            select(Document)
            .options(joinedload(Document.owner))
            .outerjoin(DocumentShare, DocumentShare.document_id == Document.id)
            .where(
                or_(Document.owner_id == user_id, DocumentShare.user_id == user_id),
                or_(
                    Document.title.ilike(like),
                    Document.content_text.ilike(like),
                ),
            )
            .order_by(Document.updated_at.desc())
            .distinct()
        )
        return list(self._db.scalars(stmt).all())

    def create(self, *, title: str, content: str, content_text: str, owner_id: int) -> Document:
        document = Document(
            title=title, content=content, content_text=content_text, owner_id=owner_id
        )
        self._db.add(document)
        self._db.commit()
        self._db.refresh(document)
        return document

    def update(self, document: Document) -> Document:
        self._db.add(document)
        self._db.commit()
        self._db.refresh(document)
        return document

    def delete(self, document: Document) -> None:
        self._db.delete(document)
        self._db.commit()
