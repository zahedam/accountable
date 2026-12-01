"""Business vocabulary and small rules shared by the services."""

from datetime import date

STAGES = ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost")
OPEN_STAGES = ("New", "Qualified", "Proposal", "Negotiation")
CLOSED_STAGES = ("Won", "Lost")
WON = "Won"
LOST = "Lost"

STAGE_PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}

CONTACT_STATUSES = ("lead", "qualified", "customer")
CUSTOMER = "customer"

USER_ACTIVITY_TYPES = ("note", "call", "email")
STAGE_CHANGE = "stage_change"
ACTIVITY_TYPES = (*USER_ACTIVITY_TYPES, STAGE_CHANGE)

# Won and Lost deals older than this are hidden on the board unless "Show all" is on (R50).
CLOSED_DAYS_ON_BOARD = 90
UPCOMING_FOLLOW_UP_DAYS = 7


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | str, today: date) -> bool:
    """R13: open and its close date is before today."""
    if not is_open(stage):
        return False
    if isinstance(close_date, str):
        close_date = date.fromisoformat(close_date)
    return close_date < today


def expected_revenue_cents(value_cents: int, probability: int) -> int:
    """R14: value x probability / 100, rounded to the nearest cent."""
    return (value_cents * probability + 50) // 100


def stage_change_description(old_stage: str, new_stage: str) -> str:
    return f"Moved from {old_stage} to {new_stage}"


def contact_display_name(first_name: str | None, last_name: str | None) -> str:
    return " ".join(part for part in (first_name, last_name) if part)
