"""Contacts: table with status filter, record page, timeline, create, edit, delete."""

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import Connection, func, literal, select

from app import clock
from app.db import contacts, deals, organizations
from app.deps import get_connection
from app.domain import CONTACT_STATUSES, contact_display_name, expected_revenue_cents, is_late
from app.errors import FieldValidationError, not_found
from app.schemas import ContactCreate, ContactUpdate
from app.services import delete_service, timeline_service
from app.services.list_query import ListParams, page_response, run_list_query, search_condition

router = APIRouter(prefix="/api")

FULL_NAME = (func.coalesce(contacts.c.first_name, "") + literal(" ") + func.coalesce(contacts.c.last_name, "")).label(
    "full_name"
)


def get_contact_row(connection: Connection, contact_id: int) -> dict:
    row = connection.execute(
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
        .where(contacts.c.id == contact_id)
    ).mappings().first()
    if row is None:
        raise not_found("contact")
    contact = dict(row)
    contact["name"] = contact_display_name(contact["first_name"], contact["last_name"])
    return contact


def ensure_organization_exists(connection: Connection, organization_id: int | None) -> None:
    if organization_id is None:
        return
    found = connection.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first()
    if found is None:
        raise FieldValidationError("organization_id", "Choose an organization from the list")


@router.get("/contacts")
def list_contacts(
    q: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = 25,
    connection: Connection = Depends(get_connection),
) -> dict:
    search_columns = [
        FULL_NAME,
        contacts.c.email,
        contacts.c.phone,
        contacts.c.job_title,
        organizations.c.name,
    ]
    base = select(contacts, organizations.c.name.label("organization_name")).outerjoin(
        organizations, organizations.c.id == contacts.c.organization_id
    )

    # Counts per status for the filter (R23), with the search applied but not the status filter.
    count_query = select(contacts.c.status, func.count()).select_from(
        contacts.outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
    )
    condition = search_condition(q, search_columns)
    if condition is not None:
        count_query = count_query.where(condition)
    counts_by_status = dict(connection.execute(count_query.group_by(contacts.c.status)).all())
    status_counts = {name: counts_by_status.get(name, 0) for name in CONTACT_STATUSES}
    status_counts["all"] = sum(status_counts.values())

    if status in CONTACT_STATUSES:
        base = base.where(contacts.c.status == status)

    params = ListParams(q=q, sort=sort, order=order, page=page, page_size=page_size)
    items, total = run_list_query(
        connection,
        base,
        params,
        search_columns=search_columns,
        sort_columns={
            "name": [contacts.c.first_name.collate("NOCASE"), contacts.c.last_name.collate("NOCASE")],
            "organization_name": [organizations.c.name.collate("NOCASE")],
            "job_title": [contacts.c.job_title.collate("NOCASE")],
            "email": [contacts.c.email.collate("NOCASE")],
            "phone": [contacts.c.phone],
            "status": [contacts.c.status],
        },
        default_sort="name",
        id_column=contacts.c.id,
    )
    for item in items:
        item["name"] = contact_display_name(item["first_name"], item["last_name"])
    return page_response(items, total, params, status_counts=status_counts)


@router.post("/contacts", status_code=201)
def create_contact(body: ContactCreate, connection: Connection = Depends(get_connection)) -> dict:
    ensure_organization_exists(connection, body.organization_id)
    timestamp = clock.now_iso()
    new_id = connection.execute(
        contacts.insert().values(**body.model_dump(), created_at=timestamp, updated_at=timestamp)
    ).inserted_primary_key[0]
    return get_contact_row(connection, new_id)


@router.get("/contacts/{contact_id}")
def get_contact(contact_id: int, connection: Connection = Depends(get_connection)) -> dict:
    contact = get_contact_row(connection, contact_id)
    today = clock.today()
    deal_rows = connection.execute(
        select(deals, organizations.c.name.label("organization_name"))
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .where(deals.c.main_contact_id == contact_id)
        .order_by(deals.c.close_date.desc(), deals.c.id)
    ).mappings()
    contact["deals"] = [
        {
            **dict(row),
            "expected_revenue_cents": expected_revenue_cents(row["value_cents"], row["probability"]),
            "is_late": is_late(row["stage"], row["close_date"], today),
        }
        for row in deal_rows
    ]
    return contact


@router.patch("/contacts/{contact_id}")
def update_contact(contact_id: int, body: ContactUpdate, connection: Connection = Depends(get_connection)) -> dict:
    get_contact_row(connection, contact_id)
    changes = body.model_dump(exclude_unset=True)
    if "status" in changes and changes["status"] is None:
        raise FieldValidationError("status", "Choose a status")
    if "organization_id" in changes:
        ensure_organization_exists(connection, changes["organization_id"])
    if changes:
        connection.execute(
            contacts.update().where(contacts.c.id == contact_id).values(**changes, updated_at=clock.now_iso())
        )
    return get_contact_row(connection, contact_id)


@router.get("/contacts/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, connection: Connection = Depends(get_connection)) -> dict:
    return delete_service.contact_delete_impact(connection, contact_id)


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: int, connection: Connection = Depends(get_connection)) -> Response:
    delete_service.delete_contact(connection, contact_id)
    return Response(status_code=204)


@router.get("/contacts/{contact_id}/timeline")
def contact_timeline(contact_id: int, connection: Connection = Depends(get_connection)) -> list[dict]:
    get_contact_row(connection, contact_id)
    return timeline_service.contact_timeline(connection, contact_id)


# Used by the main contact picker in the deal form: contacts at the organization come first.
@router.get("/contacts-options")
def contact_options(
    q: str | None = None,
    organization_id: int | None = None,
    connection: Connection = Depends(get_connection),
) -> list[dict]:
    at_organization = (contacts.c.organization_id == organization_id) if organization_id else literal(False)
    query = (
        select(
            contacts.c.id,
            contacts.c.first_name,
            contacts.c.last_name,
            contacts.c.organization_id,
            organizations.c.name.label("organization_name"),
            at_organization.label("at_organization"),
        )
        .outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
        .order_by(at_organization.desc(), contacts.c.first_name.collate("NOCASE"), contacts.c.last_name.collate("NOCASE"))
        .limit(50)
    )
    condition = search_condition(q, [FULL_NAME, contacts.c.email])
    if condition is not None:
        query = query.where(condition)
    return [
        {
            "id": row["id"],
            "name": contact_display_name(row["first_name"], row["last_name"]),
            "organization_id": row["organization_id"],
            "organization_name": row["organization_name"],
            "at_organization": bool(row["at_organization"]),
        }
        for row in connection.execute(query).mappings()
    ]
