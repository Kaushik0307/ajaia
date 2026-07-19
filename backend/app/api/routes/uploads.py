"""File upload endpoint."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile, status

from app.api.deps import CurrentUser, get_upload_service
from app.schemas.document import DocumentRead
from app.services.upload_service import UploadService

router = APIRouter(prefix="/uploads", tags=["uploads"])


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_document(
    current_user: CurrentUser,
    service: Annotated[UploadService, Depends(get_upload_service)],
    file: Annotated[UploadFile, File(description="A .txt or .md file")],
) -> DocumentRead:
    """Upload a .txt or .md file and convert it into an editable document."""
    raw_bytes = await file.read()
    return service.create_document_from_file(
        owner_id=current_user.id,
        filename=file.filename or "",
        raw_bytes=raw_bytes,
    )
