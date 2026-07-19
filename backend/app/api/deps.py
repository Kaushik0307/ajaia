"""FastAPI dependency providers.

This module wires the layers together: it builds repositories from the request
database session, injects them into services, and resolves the current user
from the bearer token. Wiring lives here (not in routes) so routes stay thin.
"""

from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AuthenticationError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.user import User
from app.repositories.document_repository import DocumentRepository
from app.repositories.share_repository import ShareRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.services.document_service import DocumentService
from app.services.share_service import ShareService
from app.services.upload_service import UploadService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_PREFIX}/auth/login")

DbSession = Annotated[Session, Depends(get_db)]


# ---- repositories ------------------------------------------------------

def get_user_repository(db: DbSession) -> UserRepository:
    return UserRepository(db)


def get_document_repository(db: DbSession) -> DocumentRepository:
    return DocumentRepository(db)


def get_share_repository(db: DbSession) -> ShareRepository:
    return ShareRepository(db)


# ---- services ----------------------------------------------------------

def get_auth_service(
    users: Annotated[UserRepository, Depends(get_user_repository)],
) -> AuthService:
    return AuthService(users)


def get_document_service(
    documents: Annotated[DocumentRepository, Depends(get_document_repository)],
    shares: Annotated[ShareRepository, Depends(get_share_repository)],
) -> DocumentService:
    return DocumentService(documents, shares)


def get_share_service(
    documents: Annotated[DocumentRepository, Depends(get_document_repository)],
    shares: Annotated[ShareRepository, Depends(get_share_repository)],
    users: Annotated[UserRepository, Depends(get_user_repository)],
) -> ShareService:
    return ShareService(documents, shares, users)


def get_upload_service(
    documents: Annotated[DocumentRepository, Depends(get_document_repository)],
) -> UploadService:
    return UploadService(documents)


# ---- current user ------------------------------------------------------

def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> User:
    """Resolve and return the authenticated user from the JWT."""
    subject = decode_access_token(token)
    if subject is None:
        raise AuthenticationError("Could not validate credentials")
    try:
        user_id = int(subject)
    except (TypeError, ValueError):
        raise AuthenticationError("Could not validate credentials")
    return auth_service.get_current_user(user_id)


CurrentUser = Annotated[User, Depends(get_current_user)]
