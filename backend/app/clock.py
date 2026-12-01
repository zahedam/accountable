"""The one place that knows the current date and time.

Everything that compares with "today" calls these functions, so tests can fix the date.
Times are the computer's local time: the browser and the server run on the same machine.
"""

from datetime import date, datetime

_fixed_now: datetime | None = None


def now() -> datetime:
    if _fixed_now is not None:
        return _fixed_now
    return datetime.now().replace(microsecond=0)


def today() -> date:
    return now().date()


def set_fixed_now(value: datetime | None) -> None:
    """Fix the clock for tests. Pass None to go back to the real time."""
    global _fixed_now
    _fixed_now = value


def now_iso() -> str:
    return now().isoformat(timespec="seconds")
