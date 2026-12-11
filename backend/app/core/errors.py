"""Domain errors raised by services and turned into HTTP responses in main.py.

Services never import FastAPI; they raise these errors instead. This keeps
business rules independent from the web layer (easy to test and reuse).
"""


class AppError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class BadRequest(AppError):
    status_code = 400


class Unauthorized(AppError):
    status_code = 401


class Forbidden(AppError):
    status_code = 403


class NotFound(AppError):
    status_code = 404


class Conflict(AppError):
    status_code = 409
