"""Organizations: table, record page, create, edit, delete."""

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import Connection, and_, func, select

from app import clock
from app.db import DEAL_COLUMNS, contacts, deals, organizations
from app.deps import get_connection
from app.domain import OPEN_STAGES, WON, contact_display_name, expected_revenue_cents, is_late
from app.errors import not_found
from app.schemas import OrganizationCreate, OrganizationUpdate
from app.services import delete_service
from app.services.list_query import ListParams, page_response, run_list_query, search_condition

router = APIRouter(prefix="/api")

def get_organization_row(connection: Connection, organization_id: int) -> dict:
    row = connection.execute(select(organizations).where(organizations.c.id == organization_id)).mappings().first()
    if row is None:
        raise not_found("organization")
    return dict(row)


@router.get("/organizations")
def list_organizations(
    q: str | None = None,
    sort: str | None = None,
    order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = 25,
    connection: Connection = Depends(get_connection),
) -> dict:
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("open_deal_count"),
            func.sum(deals.c.value_cents).label("open_pipeline_cents"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    contact_count = func.coalesce(contact_counts.c.contact_count, 0).label("contact_count")
    open_deal_count = func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count")
    open_pipeline = func.coalesce(open_deals.c.open_pipeline_cents, 0).label("open_pipeline_cents")

    query = (
        select(organizations, contact_count, open_deal_count, open_pipeline)
        .outerjoin(contact_counts, contact_counts.c.organization_id == organizations.c.id)
        .outerjoin(open_deals, open_deals.c.organization_id == organizations.c.id)
    )
    params = ListParams(q=q, sort=sort, order=order, page=page, page_size=page_size)
    items, total = run_list_query(
        connection,
        query,
        params,
        search_columns=[organizations.c.name, organizations.c.website, organizations.c.industry],
        sort_columns={
            "name": [organizations.c.name.collate("NOCASE")],
            "industry": [organizations.c.industry.collate("NOCASE")],
            "website": [organizations.c.website.collate("NOCASE")],
            "contact_count": [contact_count],
            "open_deal_count": [open_deal_count],
            "open_pipeline_cents": [open_pipeline],
        },
        default_sort="name",
        id_column=organizations.c.id,
    )
    return page_response(items, total, params)


@router.post("/organizations", status_code=201)
def create_organization(body: OrganizationCreate, connection: Connection = Depends(get_connection)) -> dict:
    timestamp = clock.now_iso()
    new_id = connection.execute(
        organizations.insert().values(**body.model_dump(), created_at=timestamp, updated_at=timestamp)
    ).inserted_primary_key[0]
    return get_organization_row(connection, new_id)


@router.get("/organizations/{organization_id}")
def get_organization(organization_id: int, connection: Connection = Depends(get_connection)) -> dict:
    organization = get_organization_row(connection, organization_id)
    today = clock.today()

    contact_rows = connection.execute(
        select(contacts)
        .where(contacts.c.organization_id == organization_id)
        .order_by(contacts.c.last_name.collate("NOCASE"), contacts.c.first_name.collate("NOCASE"), contacts.c.id)
    ).mappings()
    organization["contacts"] = [
        {**dict(row), "name": contact_display_name(row["first_name"], row["last_name"])} for row in contact_rows
    ]

    deal_rows = connection.execute(
        select(deals, contacts.c.first_name, contacts.c.last_name)
        .outerjoin(contacts, contacts.c.id == deals.c.main_contact_id)
        .where(deals.c.organization_id == organization_id)
        .order_by(deals.c.close_date.desc(), deals.c.id)
    ).mappings()
    organization_deals = []
    open_pipeline = expected = won_to_date = 0
    for row in deal_rows:
        deal = {key: row[key] for key in DEAL_COLUMNS}
        deal["main_contact_name"] = (
            contact_display_name(row["first_name"], row["last_name"]) if row["main_contact_id"] else None
        )
        deal["expected_revenue_cents"] = expected_revenue_cents(row["value_cents"], row["probability"])
        deal["is_late"] = is_late(row["stage"], row["close_date"], today)
        organization_deals.append(deal)
        if row["stage"] in OPEN_STAGES:
            open_pipeline += row["value_cents"]
            expected += deal["expected_revenue_cents"]
        elif row["stage"] == WON and row["close_date"] <= today.isoformat():
            won_to_date += row["value_cents"]
    organization["deals"] = organization_deals
    organization["summary"] = {
        "open_pipeline_cents": open_pipeline,
        "expected_revenue_cents": expected,
        "won_to_date_cents": won_to_date,
    }
    return organization


@router.patch("/organizations/{organization_id}")
def update_organization(
    organization_id: int, body: OrganizationUpdate, connection: Connection = Depends(get_connection)
) -> dict:
    get_organization_row(connection, organization_id)
    changes = body.model_dump(exclude_unset=True)
    if changes:
        connection.execute(
            organizations.update()
            .where(organizations.c.id == organization_id)
            .values(**changes, updated_at=clock.now_iso())
        )
    return get_organization_row(connection, organization_id)


@router.get("/organizations/{organization_id}/delete-impact")
def organization_delete_impact(organization_id: int, connection: Connection = Depends(get_connection)) -> dict:
    return delete_service.organization_delete_impact(connection, organization_id)


@router.delete("/organizations/{organization_id}", status_code=204)
def delete_organization(organization_id: int, connection: Connection = Depends(get_connection)) -> Response:
    delete_service.delete_organization(connection, organization_id)
    return Response(status_code=204)


@router.get("/industries")
def list_industries(connection: Connection = Depends(get_connection)) -> list[str]:
    rows = connection.execute(
        select(organizations.c.industry)
        .where(and_(organizations.c.industry.is_not(None), organizations.c.industry != ""))
        .distinct()
        .order_by(organizations.c.industry.collate("NOCASE"))
    ).scalars()
    return list(rows)


# Used by the contact and deal pickers in forms.
@router.get("/organizations-options")
def organization_options(q: str | None = None, connection: Connection = Depends(get_connection)) -> list[dict]:
    query = select(organizations.c.id, organizations.c.name).order_by(organizations.c.name.collate("NOCASE"))
    if q:
        query = query.where(search_condition(q, [organizations.c.name]))
    return [dict(row) for row in connection.execute(query.limit(50)).mappings()]
