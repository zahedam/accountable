"""Deals: table with stage filter, record page, timeline, create, edit, delete."""

from datetime import date

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import Connection, case, func, literal, select

from app import clock
from app.db import DEAL_COLUMNS, contacts, deals, organizations
from app.deps import get_connection
from app.domain import OPEN_STAGES, STAGE_PROBABILITY, STAGES, contact_display_name, expected_revenue_cents, is_late
from app.errors import FieldValidationError, not_found
from app.schemas import DealCreate, DealUpdate
from app.services import delete_service, deal_service, position_service, timeline_service
from app.services.list_query import ListParams, page_response, run_list_query

router = APIRouter(prefix="/api")

CONTACT_NAME = (func.coalesce(contacts.c.first_name, "") + literal(" ") + func.coalesce(contacts.c.last_name, "")).label(
    "contact_full_name"
)
STAGE_ORDER = case({stage: index for index, stage in enumerate(STAGES)}, value=deals.c.stage)
EXPECTED_REVENUE = deals.c.value_cents * deals.c.probability


def deal_query():
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.first_name.label("main_contact_first_name"),
            contacts.c.last_name.label("main_contact_last_name"),
        )
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.main_contact_id)
    )


def present_deal(row, today: date) -> dict:
    deal = {key: row[key] for key in DEAL_COLUMNS}
    deal["organization_name"] = row["organization_name"]
    deal["main_contact_name"] = (
        contact_display_name(row["main_contact_first_name"], row["main_contact_last_name"])
        if row["main_contact_id"]
        else None
    )
    deal["expected_revenue_cents"] = expected_revenue_cents(row["value_cents"], row["probability"])
    deal["is_late"] = is_late(row["stage"], row["close_date"], today)
    return deal


def get_deal_row(connection: Connection, deal_id: int) -> dict:
    row = connection.execute(deal_query().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise not_found("deal")
    return present_deal(row, clock.today())


def ensure_links_exist(connection: Connection, organization_id: int | None, main_contact_id: int | None) -> None:
    if organization_id is not None:
        if connection.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first() is None:
            raise FieldValidationError("organization_id", "Choose an organization from the list")
    if main_contact_id is not None:
        if connection.execute(select(contacts.c.id).where(contacts.c.id == main_contact_id)).first() is None:
            raise FieldValidationError("main_contact_id", "Choose a contact from the list")


@router.get("/deals")
def list_deals(
    q: str | None = None,
    stage: str | None = None,
    sort: str | None = None,
    order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = 25,
    connection: Connection = Depends(get_connection),
) -> dict:
    query = deal_query()
    if stage == "open":
        query = query.where(deals.c.stage.in_(OPEN_STAGES))
    elif stage in STAGES:
        query = query.where(deals.c.stage == stage)

    params = ListParams(q=q, sort=sort, order=order, page=page, page_size=page_size)
    rows, total = run_list_query(
        connection,
        query,
        params,
        search_columns=[deals.c.name, organizations.c.name, CONTACT_NAME],
        sort_columns={
            "name": [deals.c.name.collate("NOCASE")],
            "organization_name": [organizations.c.name.collate("NOCASE")],
            "main_contact_name": [
                contacts.c.first_name.collate("NOCASE"),
                contacts.c.last_name.collate("NOCASE"),
            ],
            "stage": [STAGE_ORDER],
            "value_cents": [deals.c.value_cents],
            "probability": [deals.c.probability],
            "expected_revenue_cents": [EXPECTED_REVENUE],
            "close_date": [deals.c.close_date],
        },
        default_sort="close_date",
        id_column=deals.c.id,
    )
    today = clock.today()
    return page_response([present_deal(row, today) for row in rows], total, params)


@router.post("/deals", status_code=201)
def create_deal(body: DealCreate, connection: Connection = Depends(get_connection)) -> dict:
    if body.organization_id is None:
        raise FieldValidationError("organization_id", "Choose an organization")
    if body.value_cents is None:
        raise FieldValidationError("value_cents", "Enter a value")
    if body.close_date is None:
        raise FieldValidationError("close_date", "Enter a close date")
    ensure_links_exist(connection, body.organization_id, body.main_contact_id)

    timestamp = clock.now_iso()
    probability = body.probability if body.probability is not None else STAGE_PROBABILITY[body.stage]
    new_id = connection.execute(
        deals.insert().values(
            name=body.name,
            organization_id=body.organization_id,
            main_contact_id=body.main_contact_id,
            stage=body.stage,
            value_cents=body.value_cents,
            probability=probability,
            close_date=body.close_date.isoformat(),
            position=position_service.top_position(connection, body.stage),
            created_at=timestamp,
            updated_at=timestamp,
        )
    ).inserted_primary_key[0]
    return get_deal_row(connection, new_id)


@router.get("/deals/{deal_id}")
def get_deal(deal_id: int, connection: Connection = Depends(get_connection)) -> dict:
    return get_deal_row(connection, deal_id)


@router.patch("/deals/{deal_id}")
def update_deal(deal_id: int, body: DealUpdate, connection: Connection = Depends(get_connection)) -> dict:
    current = get_deal_row(connection, deal_id)
    changes = body.model_dump(exclude_unset=True)

    for field, message in (
        ("name", "Enter a deal name"),
        ("stage", "Choose a stage"),
        ("value_cents", "Enter a value"),
        ("probability", "Enter a probability from 0 to 100"),
        ("close_date", "Enter a close date"),
    ):
        if field in changes and changes[field] is None:
            raise FieldValidationError(field, message)

    # The organization is required on every save, including for a deal whose organization was deleted (R15).
    organization_id = changes.get("organization_id", current["organization_id"])
    if organization_id is None:
        raise FieldValidationError("organization_id", "Choose an organization")
    ensure_links_exist(connection, changes.get("organization_id"), changes.get("main_contact_id"))

    new_stage = changes.pop("stage", current["stage"])
    if "close_date" in changes:
        changes["close_date"] = changes["close_date"].isoformat()
    if new_stage != current["stage"]:
        # A stage change sets the stage's usual probability, whatever was sent (R10).
        changes.pop("probability", None)

    if changes:
        connection.execute(
            deals.update().where(deals.c.id == deal_id).values(**changes, updated_at=clock.now_iso())
        )
    if new_stage != current["stage"]:
        position = position_service.top_position(connection, new_stage, exclude_deal_id=deal_id)
        deal_service.change_stage(connection, deal_id, new_stage, position)
    return get_deal_row(connection, deal_id)


@router.get("/deals/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, connection: Connection = Depends(get_connection)) -> dict:
    return delete_service.deal_delete_impact(connection, deal_id)


@router.delete("/deals/{deal_id}", status_code=204)
def delete_deal(deal_id: int, connection: Connection = Depends(get_connection)) -> Response:
    delete_service.delete_deal(connection, deal_id)
    return Response(status_code=204)


@router.get("/deals/{deal_id}/timeline")
def deal_timeline(deal_id: int, connection: Connection = Depends(get_connection)) -> list[dict]:
    get_deal_row(connection, deal_id)
    return timeline_service.deal_timeline(connection, deal_id)
