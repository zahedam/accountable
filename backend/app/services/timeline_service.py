"""Timelines (R33, R41).

A contact's timeline is worked out when it is read: their own activities plus those logged on
deals where they are the current main contact (concern 8). Nothing is copied when saving.
"""

from sqlalchemy import Connection, or_, select

from app.db import ACTIVITY_COLUMNS, activities, contacts, deals
from app.domain import STAGE_CHANGE, contact_display_name


def timeline_query():
    return (
        select(
            activities,
            deals.c.name.label("deal_name"),
            contacts.c.first_name.label("contact_first_name"),
            contacts.c.last_name.label("contact_last_name"),
        )
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
        .outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def present_activity(row) -> dict:
    entry = {key: row[key] for key in ACTIVITY_COLUMNS}
    entry["done"] = bool(entry["done"])
    entry["deal_name"] = row["deal_name"]
    entry["contact_name"] = (
        contact_display_name(row["contact_first_name"], row["contact_last_name"]) if row["contact_id"] else None
    )
    entry["editable"] = row["type"] != STAGE_CHANGE
    return entry


def deal_timeline(connection: Connection, deal_id: int) -> list[dict]:
    rows = connection.execute(timeline_query().where(activities.c.deal_id == deal_id)).mappings()
    return [present_activity(row) for row in rows]


def contact_timeline(connection: Connection, contact_id: int) -> list[dict]:
    deals_led = select(deals.c.id).where(deals.c.main_contact_id == contact_id)
    rows = connection.execute(
        timeline_query().where(
            or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(deals_led.scalar_subquery()))
        )
    ).mappings()
    return [present_activity(row) for row in rows]
