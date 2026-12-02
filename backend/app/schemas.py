"""Request bodies. Responses are plain dicts built by the services.

Error messages are written for the person filling in the form ("Enter a deal name").
"""

import re
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.domain import CONTACT_STATUSES, STAGES, USER_ACTIVITY_TYPES

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

StageName = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ContactStatus = Literal["lead", "qualified", "customer"]
UserActivityType = Literal["note", "call", "email"]

assert set(StageName.__args__) == set(STAGES)
assert set(ContactStatus.__args__) == set(CONTACT_STATUSES)
assert set(UserActivityType.__args__) == set(USER_ACTIVITY_TYPES)


def _clean_optional(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


def _require_text(value: str | None, message: str) -> str:
    cleaned = _clean_optional(value)
    if cleaned is None:
        raise ValueError(message)
    return cleaned


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Organizations


class OrganizationCreate(StrictModel):
    name: str = Field(default="", validate_default=True, max_length=200)
    website: str | None = Field(default=None, max_length=500)
    industry: str | None = Field(default=None, max_length=100)
    notes: str | None = None

    @field_validator("name")
    @classmethod
    def name_required(cls, value: str) -> str:
        return _require_text(value, "Enter an organization name")

    @field_validator("website", "industry", "notes")
    @classmethod
    def clean_optional(cls, value: str | None) -> str | None:
        return _clean_optional(value)


class OrganizationUpdate(OrganizationCreate):
    name: str = Field(default=None, max_length=200)  # type: ignore[assignment]


# Contacts


class ContactCreate(StrictModel):
    first_name: str = Field(default="", validate_default=True, max_length=100)
    last_name: str | None = Field(default=None, max_length=100)
    email: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=50)
    job_title: str | None = Field(default=None, max_length=200)
    organization_id: int | None = None
    status: ContactStatus = "lead"

    @field_validator("first_name")
    @classmethod
    def first_name_required(cls, value: str) -> str:
        return _require_text(value, "Enter a first name")

    @field_validator("last_name", "phone", "job_title")
    @classmethod
    def clean_optional(cls, value: str | None) -> str | None:
        return _clean_optional(value)

    @field_validator("email")
    @classmethod
    def email_format(cls, value: str | None) -> str | None:
        cleaned = _clean_optional(value)
        if cleaned is not None and not EMAIL_PATTERN.match(cleaned):
            raise ValueError("Enter an email address like name@company.com")
        return cleaned


class ContactUpdate(ContactCreate):
    first_name: str = Field(default=None, max_length=100)  # type: ignore[assignment]
    status: ContactStatus = None  # type: ignore[assignment]


# Deals


class DealCreate(StrictModel):
    name: str = Field(default="", validate_default=True, max_length=200)
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: StageName = "New"
    value_cents: int | None = None
    probability: int | None = None
    close_date: date | None = None

    @field_validator("name")
    @classmethod
    def name_required(cls, value: str) -> str:
        return _require_text(value, "Enter a deal name")

    @field_validator("value_cents")
    @classmethod
    def value_not_negative(cls, value: int | None) -> int | None:
        if value is not None and value < 0:
            raise ValueError("Enter a value of $0 or more")
        return value

    @field_validator("probability")
    @classmethod
    def probability_in_range(cls, value: int | None) -> int | None:
        if value is not None and not 0 <= value <= 100:
            raise ValueError("Enter a probability from 0 to 100")
        return value


class DealUpdate(DealCreate):
    name: str = Field(default=None, max_length=200)  # type: ignore[assignment]
    stage: StageName = None  # type: ignore[assignment]


# Activities


class ActivityCreate(StrictModel):
    type: str = "note"
    contact_id: int | None = None
    deal_id: int | None = None
    description: str = Field(default="", validate_default=True)
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool = False

    @field_validator("description")
    @classmethod
    def description_required(cls, value: str) -> str:
        return _require_text(value, "Enter a description")


class ActivityUpdate(StrictModel):
    type: str | None = None
    description: str | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool | None = None

    @field_validator("description")
    @classmethod
    def description_required(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _require_text(value, "Enter a description")


# Pipeline


class PipelineMove(StrictModel):
    deal_id: int
    stage: StageName
    before_id: int | None = None
    after_id: int | None = None
