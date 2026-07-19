"""Sharing schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr

from app.schemas.user import UserRead


class ShareCreate(BaseModel):
    """Payload for sharing a document with another user by email."""

    email: EmailStr


class ShareRead(BaseModel):
    """A single access grant on a document."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    document_id: int
    created_at: datetime
    user: UserRead
