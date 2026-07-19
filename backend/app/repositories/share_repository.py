"""Data-access layer for document shares."""

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.share import DocumentShare


class ShareRepository:
    """CRUD operations for :class:`DocumentShare`."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get(self, document_id: int, user_id: int) -> DocumentShare | None:
        stmt = select(DocumentShare).where(
            DocumentShare.document_id == document_id,
            DocumentShare.user_id == user_id,
        )
        return self._db.scalar(stmt)

    def list_for_document(self, document_id: int) -> list[DocumentShare]:
        stmt = (
            select(DocumentShare)
            .options(joinedload(DocumentShare.user))
            .where(DocumentShare.document_id == document_id)
            .order_by(DocumentShare.created_at.asc())
        )
        return list(self._db.scalars(stmt).all())

    def create(self, *, document_id: int, user_id: int) -> DocumentShare:
        share = DocumentShare(document_id=document_id, user_id=user_id)
        self._db.add(share)
        self._db.commit()
        self._db.refresh(share)
        return share

    def delete(self, share: DocumentShare) -> None:
        self._db.delete(share)
        self._db.commit()
