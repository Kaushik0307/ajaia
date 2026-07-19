"""File-upload business logic: validate and convert to a document."""

from pathlib import PurePath

from app.core.exceptions import ValidationError
from app.models.document import Document
from app.repositories.document_repository import DocumentRepository
from app.schemas.document import TITLE_MAX_LENGTH
from app.utils.html import html_to_text, text_to_html
from app.utils.markdown import markdown_to_html

# Supported upload types, keyed by lowercase file extension.
_SUPPORTED_EXTENSIONS = {".txt", ".md", ".markdown"}
_MAX_BYTES = 1_000_000  # 1 MB safety limit


class UploadService:
    """Turns an uploaded text/markdown file into an editable document."""

    def __init__(self, document_repository: DocumentRepository) -> None:
        self._documents = document_repository

    def create_document_from_file(
        self, owner_id: int, filename: str, raw_bytes: bytes
    ) -> Document:
        extension = PurePath(filename or "").suffix.lower()

        if extension not in _SUPPORTED_EXTENSIONS:
            raise ValidationError(
                "Unsupported file type. Please upload a .txt or .md file."
            )

        if len(raw_bytes) > _MAX_BYTES:
            raise ValidationError("File is too large. Maximum size is 1 MB.")

        try:
            text = raw_bytes.decode("utf-8")
        except UnicodeDecodeError:
            raise ValidationError("File must be valid UTF-8 text.")

        if extension in {".md", ".markdown"}:
            content = markdown_to_html(text)
        else:
            content = text_to_html(text)

        title = self._derive_title(filename)

        return self._documents.create(
            title=title,
            content=content,
            content_text=html_to_text(content),
            owner_id=owner_id,
        )

    @staticmethod
    def _derive_title(filename: str) -> str:
        """Use the file's base name (without extension) as the document title."""
        stem = PurePath(filename or "Untitled").stem.strip() or "Untitled"
        return stem[:TITLE_MAX_LENGTH]
