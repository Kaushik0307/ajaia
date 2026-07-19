"""Document CRUD and search endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import CurrentUser, get_document_service
from app.schemas.document import (
    DocumentCreate,
    DocumentRead,
    DocumentSummary,
    DocumentUpdate,
)
from app.services.document_service import DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])

ServiceDep = Annotated[DocumentService, Depends(get_document_service)]


@router.get("", response_model=list[DocumentSummary])
def list_owned_documents(current_user: CurrentUser, service: ServiceDep) -> list:
    """List documents owned by the current user."""
    return service.list_owned(current_user.id)


@router.get("/shared", response_model=list[DocumentSummary])
def list_shared_documents(current_user: CurrentUser, service: ServiceDep) -> list:
    """List documents shared with the current user."""
    return service.list_shared(current_user.id)


@router.get("/search", response_model=list[DocumentSummary])
def search_documents(
    current_user: CurrentUser,
    service: ServiceDep,
    q: Annotated[str, Query(min_length=1, description="Search term")],
) -> list:
    """Search accessible documents by title or content (bonus feature)."""
    return service.search(current_user.id, q)


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
def create_document(
    payload: DocumentCreate, current_user: CurrentUser, service: ServiceDep
) -> DocumentRead:
    """Create a new document owned by the current user."""
    return service.create(current_user.id, payload)


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(
    document_id: int, current_user: CurrentUser, service: ServiceDep
) -> DocumentRead:
    """Open a single document (owner or shared collaborator)."""
    return service.get_for_reader(document_id, current_user.id)


@router.patch("/{document_id}", response_model=DocumentRead)
def update_document(
    document_id: int,
    payload: DocumentUpdate,
    current_user: CurrentUser,
    service: ServiceDep,
) -> DocumentRead:
    """Update a document's title and/or content (used by autosave)."""
    return service.update(document_id, current_user.id, payload)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int, current_user: CurrentUser, service: ServiceDep
) -> None:
    """Delete a document (owner only)."""
    service.delete(document_id, current_user.id)
