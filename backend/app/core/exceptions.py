"""Domain-level exceptions.

Services raise these framework-agnostic errors. The API layer registers
handlers (see ``app.main``) that translate them into proper HTTP responses,
keeping business logic decoupled from FastAPI.
"""


class DomainError(Exception):
    """Base class for expected, user-facing domain errors."""

    status_code: int = 400
    detail: str = "Bad request"

    def __init__(self, detail: str | None = None) -> None:
        super().__init__(detail or self.detail)
        if detail:
            self.detail = detail


class NotFoundError(DomainError):
    status_code = 404
    detail = "Resource not found"


class ForbiddenError(DomainError):
    status_code = 403
    detail = "You do not have permission to perform this action"


class ConflictError(DomainError):
    status_code = 409
    detail = "Conflict with the current state of the resource"


class ValidationError(DomainError):
    status_code = 422
    detail = "Validation failed"


class AuthenticationError(DomainError):
    status_code = 401
    detail = "Invalid credentials"
