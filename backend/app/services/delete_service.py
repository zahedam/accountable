"""Deleting records and saying what happens to linked records (R15, R16).

Each delete runs inside the request's single transaction, so a failure part way leaves nothing changed.
The steps are explicit rather than left to the foreign keys, so the rules are visible here.
"""

from sqlalchemy import Connection, func, select

from app.db import activities, contacts, deals, organizations
from app.domain import contact_display_name
from app.errors import not_found


def _count(connection: Connection, table, condition) -> int:
    return connection.execute(select(func.count()).select_from(table).where(condition)).scalar_one()


def _organization_name(connection: Connection, organization_id: int) -> str:
    name = connection.execute(select(organizations.c.name).where(organizations.c.id == organization_id)).scalar()
    if name is None:
        raise not_found("organization")
    return name


def _contact_name(connection: Connection, contact_id: int) -> str:
    row = connection.execute(
        select(contacts.c.first_name, contacts.c.last_name).where(contacts.c.id == contact_id)
    ).first()
    if row is None:
        raise not_found("contact")
    return contact_display_name(row.first_name, row.last_name)


def _deal_name(connection: Connection, deal_id: int) -> str:
    name = connection.execute(select(deals.c.name).where(deals.c.id == deal_id)).scalar()
    if name is None:
        raise not_found("deal")
    return name


def organization_delete_impact(connection: Connection, organization_id: int) -> dict:
    return {
        "name": _organization_name(connection, organization_id),
        "contact_count": _count(connection, contacts, contacts.c.organization_id == organization_id),
        "deal_count": _count(connection, deals, deals.c.organization_id == organization_id),
    }


def contact_delete_impact(connection: Connection, contact_id: int) -> dict:
    return {
        "name": _contact_name(connection, contact_id),
        "deal_count": _count(connection, deals, deals.c.main_contact_id == contact_id),
        "activity_count": _count(connection, activities, activities.c.contact_id == contact_id),
    }


def deal_delete_impact(connection: Connection, deal_id: int) -> dict:
    return {
        "name": _deal_name(connection, deal_id),
        "activity_count": _count(connection, activities, activities.c.deal_id == deal_id),
    }


def delete_organization(connection: Connection, organization_id: int) -> None:
    """Keeps its contacts and deals, with their organization left blank."""
    _organization_name(connection, organization_id)
    connection.execute(
        contacts.update().where(contacts.c.organization_id == organization_id).values(organization_id=None)
    )
    connection.execute(deals.update().where(deals.c.organization_id == organization_id).values(organization_id=None))
    connection.execute(organizations.delete().where(organizations.c.id == organization_id))


def delete_contact(connection: Connection, contact_id: int) -> None:
    """Keeps the deals they're the main contact on, with no main contact; deletes their activities."""
    _contact_name(connection, contact_id)
    connection.execute(deals.update().where(deals.c.main_contact_id == contact_id).values(main_contact_id=None))
    connection.execute(activities.delete().where(activities.c.contact_id == contact_id))
    connection.execute(contacts.delete().where(contacts.c.id == contact_id))


def delete_deal(connection: Connection, deal_id: int) -> None:
    """Deletes the deal's activities, stage changes included."""
    _deal_name(connection, deal_id)
    connection.execute(activities.delete().where(activities.c.deal_id == deal_id))
    connection.execute(deals.delete().where(deals.c.id == deal_id))
