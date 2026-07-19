"""Sharing business logic and its validation rules."""

from app.core.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
)
from app.models.share import DocumentShare
from app.repositories.document_repository import DocumentRepository
from app.repositories.share_repository import ShareRepository
from app.repositories.user_repository import UserRepository


class ShareService:
    """Grants and lists access to documents."""

    def __init__(
        self,
        document_repository: DocumentRepository,
        share_repository: ShareRepository,
        user_repository: UserRepository,
    ) -> None:
        self._documents = document_repository
        self._shares = share_repository
        self._users = user_repository

    def list_shares(self, document_id: int, owner_id: int) -> list[DocumentShare]:
        self._require_owned_document(document_id, owner_id)
        return self._shares.list_for_document(document_id)

    def share_by_email(self, document_id: int, owner_id: int, email: str) -> DocumentShare:
        """Share a document with another user identified by email.

        Enforces: owner-only sharing, target user must exist, cannot share with
        self, and no duplicate shares.
        """
        document = self._require_owned_document(document_id, owner_id)

        target = self._users.get_by_email(email)
        if target is None:
            raise NotFoundError("No user found with that email address")

        if target.id == document.owner_id:
            raise ValidationError("You cannot share a document with yourself")

        if self._shares.get(document_id, target.id) is not None:
            raise ConflictError("This document is already shared with that user")

        return self._shares.create(document_id=document_id, user_id=target.id)

    def revoke(self, document_id: int, owner_id: int, target_user_id: int) -> None:
        self._require_owned_document(document_id, owner_id)
        share = self._shares.get(document_id, target_user_id)
        if share is None:
            raise NotFoundError("This document is not shared with that user")
        self._shares.delete(share)

    def _require_owned_document(self, document_id: int, owner_id: int):
        document = self._documents.get_by_id(document_id)
        if document is None:
            raise NotFoundError("Document not found")
        if document.owner_id != owner_id:
            raise ForbiddenError("Only the owner can manage sharing for this document")
        return document
