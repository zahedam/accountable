"""Errors the API returns, in one shape the frontend can show next to form fields.

422 responses look like: {"detail": [{"field": "name", "message": "Enter a deal name"}]}
"""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

FRIENDLY_TYPE_MESSAGES = {
    "int_parsing": "Enter a whole number",
    "int_type": "Enter a whole number",
    "date_from_datetime_parsing": "Enter a date",
    "date_parsing": "Enter a date",
    "datetime_parsing": "Enter a date and time",
    "literal_error": "Choose one of the options",
    "extra_forbidden": "This field isn't allowed",
    "string_too_long": "This is too long",
}


class FieldValidationError(Exception):
    """A rule broken by the submitted data, reported against one field."""

    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.field = field
        self.message = message


def not_found(kind: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"That {kind} doesn't exist. It may have been deleted.")


def _field_name(location: tuple) -> str:
    parts = [str(part) for part in location if part not in ("body", "query", "path")]
    return ".".join(parts) or "request"


def _message(error: dict) -> str:
    if error.get("type") == "value_error":
        return str(error.get("msg", "")).removeprefix("Value error, ")
    return FRIENDLY_TYPE_MESSAGES.get(error.get("type", ""), str(error.get("msg", "Check this field")))


def register_error_handlers(application: FastAPI) -> None:
    @application.exception_handler(RequestValidationError)
    async def _validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        details = [{"field": _field_name(error["loc"]), "message": _message(error)} for error in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": details})

    @application.exception_handler(FieldValidationError)
    async def _field_error(_request: Request, exc: FieldValidationError) -> JSONResponse:
        return JSONResponse(status_code=422, content={"detail": [{"field": exc.field, "message": exc.message}]})
