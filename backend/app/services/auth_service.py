"""Authentication business logic."""

from app.core.exceptions import AuthenticationError, NotFoundError
from app.core.security import create_access_token, verify_password
from app.models.user import User
from app.repositories.user_repository import UserRepository


class AuthService:
    """Handles login and user lookup."""

    def __init__(self, user_repository: UserRepository) -> None:
        self._users = user_repository

    def authenticate(self, email: str, password: str) -> str:
        """Validate credentials and return a signed access token."""
        user = self._users.get_by_email(email)
        if user is None or not verify_password(password, user.hashed_password):
            raise AuthenticationError("Incorrect email or password")
        return create_access_token(subject=user.id)

    def get_current_user(self, user_id: int) -> User:
        """Return the user for an authenticated request."""
        user = self._users.get_by_id(user_id)
        if user is None:
            raise NotFoundError("User not found")
        return user
