"""Document sharing endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.deps import CurrentUser, get_share_service
from app.schemas.share import ShareCreate, ShareRead
from app.services.share_service import ShareService

router = APIRouter(prefix="/documents/{document_id}/shares", tags=["sharing"])

ServiceDep = Annotated[ShareService, Depends(get_share_service)]


@router.get("", response_model=list[ShareRead])
def list_shares(
    document_id: int, current_user: CurrentUser, service: ServiceDep
) -> list:
    """List the users a document is shared with (owner only)."""
    return service.list_shares(document_id, current_user.id)


@router.post("", response_model=ShareRead, status_code=status.HTTP_201_CREATED)
def create_share(
    document_id: int,
    payload: ShareCreate,
    current_user: CurrentUser,
    service: ServiceDep,
) -> ShareRead:
    """Share a document with another user by email (owner only)."""
    return service.share_by_email(document_id, current_user.id, payload.email)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_share(
    document_id: int,
    user_id: int,
    current_user: CurrentUser,
    service: ServiceDep,
) -> None:
    """Revoke a user's access to a document (owner only)."""
    service.revoke(document_id, current_user.id, user_id)
