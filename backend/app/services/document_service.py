"""Document business logic and authorization rules."""

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.document import Document
from app.repositories.document_repository import DocumentRepository
from app.repositories.share_repository import ShareRepository
from app.schemas.document import DocumentCreate, DocumentUpdate
from app.utils.html import html_to_text


class DocumentService:
    """Coordinates document CRUD with access control."""

    def __init__(
        self,
        document_repository: DocumentRepository,
        share_repository: ShareRepository,
    ) -> None:
        self._documents = document_repository
        self._shares = share_repository

    # ---- queries -------------------------------------------------------

    def list_owned(self, user_id: int) -> list[Document]:
        return self._documents.list_owned(user_id)

    def list_shared(self, user_id: int) -> list[Document]:
        return self._documents.list_shared_with(user_id)

    def search(self, user_id: int, query: str) -> list[Document]:
        query = query.strip()
        if not query:
            return []
        return self._documents.search_accessible(user_id, query)

    def get_for_reader(self, document_id: int, user_id: int) -> Document:
        """Return a document the user is allowed to view (owner or shared)."""
        document = self._require_document(document_id)
        if document.owner_id != user_id and self._shares.get(document_id, user_id) is None:
            raise ForbiddenError("You do not have access to this document")
        return document

    # ---- commands ------------------------------------------------------

    def create(self, owner_id: int, payload: DocumentCreate) -> Document:
        return self._documents.create(
            title=payload.title,
            content=payload.content,
            content_text=html_to_text(payload.content),
            owner_id=owner_id,
        )

    def update(self, document_id: int, user_id: int, payload: DocumentUpdate) -> Document:
        """Update title and/or content. Owner or shared collaborators may edit."""
        document = self.get_for_editor(document_id, user_id)
        if payload.title is not None:
            document.title = payload.title
        if payload.content is not None:
            document.content = payload.content
            document.content_text = html_to_text(payload.content)
        return self._documents.update(document)

    def delete(self, document_id: int, user_id: int) -> None:
        """Delete a document. Only the owner may delete."""
        document = self._require_document(document_id)
        if document.owner_id != user_id:
            raise ForbiddenError("Only the owner can delete this document")
        self._documents.delete(document)

    def get_for_editor(self, document_id: int, user_id: int) -> Document:
        """Return a document the user is allowed to edit (owner or shared)."""
        document = self._require_document(document_id)
        if document.owner_id != user_id and self._shares.get(document_id, user_id) is None:
            raise ForbiddenError("You do not have access to this document")
        return document

    # ---- helpers -------------------------------------------------------

    def _require_document(self, document_id: int) -> Document:
        document = self._documents.get_by_id(document_id)
        if document is None:
            raise NotFoundError("Document not found")
        return document
