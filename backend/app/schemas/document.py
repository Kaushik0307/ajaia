"""Document schemas with validation rules."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.user import UserRead

TITLE_MAX_LENGTH = 100


class DocumentBase(BaseModel):
    """Fields shared across document create/update payloads."""

    title: str = Field(..., min_length=1, max_length=TITLE_MAX_LENGTH)

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str) -> str:
        """Ensure the title is not just whitespace."""
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title is required")
        return cleaned


class DocumentCreate(DocumentBase):
    """Payload for creating a new document."""

    content: str = ""


class DocumentUpdate(BaseModel):
    """Payload for updating an existing document.

    All fields are optional so the client can autosave content alone or
    rename the title independently.
    """

    title: str | None = Field(default=None, min_length=1, max_length=TITLE_MAX_LENGTH)
    content: str | None = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, value: str | None) -> str | None:
        if value is None:
            return value
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title is required")
        return cleaned


class DocumentSummary(BaseModel):
    """Lightweight document representation for dashboard lists."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    owner_id: int
    created_at: datetime
    updated_at: datetime
    owner: UserRead


class DocumentRead(DocumentSummary):
    """Full document representation including content."""

    content: str
