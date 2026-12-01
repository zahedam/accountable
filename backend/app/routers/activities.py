"""Activities: log, edit, delete. Stage-change entries are made by the system only (concern 7)."""

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import Connection, select

from app import clock
from app.db import activities, contacts, deals
from app.deps import get_connection
from app.domain import STAGE_CHANGE, USER_ACTIVITY_TYPES
from app.errors import FieldValidationError, not_found
from app.schemas import ActivityCreate, ActivityUpdate
from app.services.timeline_service import timeline_query, present_activity

router = APIRouter(prefix="/api")

STAGE_CHANGE_LOCKED = "Stage changes are recorded automatically and can't be edited or deleted."


def get_activity_row(connection: Connection, activity_id: int) -> dict:
    row = connection.execute(timeline_query().where(activities.c.id == activity_id)).mappings().first()
    if row is None:
        raise not_found("activity")
    return present_activity(row)


def ensure_user_type(activity_type: str) -> None:
    if activity_type == STAGE_CHANGE:
        raise HTTPException(status_code=403, detail=STAGE_CHANGE_LOCKED)
    if activity_type not in USER_ACTIVITY_TYPES:
        raise FieldValidationError("type", "Choose note, call or email")


@router.post("/activities", status_code=201)
def create_activity(body: ActivityCreate, connection: Connection = Depends(get_connection)) -> dict:
    ensure_user_type(body.type)
    if (body.contact_id is None) == (body.deal_id is None):
        raise FieldValidationError("contact_id", "Log the activity on either a contact or a deal")
    if body.contact_id is not None:
        if connection.execute(select(contacts.c.id).where(contacts.c.id == body.contact_id)).first() is None:
            raise FieldValidationError("contact_id", "That contact doesn't exist")
    if body.deal_id is not None:
        if connection.execute(select(deals.c.id).where(deals.c.id == body.deal_id)).first() is None:
            raise FieldValidationError("deal_id", "That deal doesn't exist")

    timestamp = clock.now_iso()
    occurred_at = body.occurred_at.replace(microsecond=0, tzinfo=None).isoformat() if body.occurred_at else timestamp
    new_id = connection.execute(
        activities.insert().values(
            type=body.type,
            contact_id=body.contact_id,
            deal_id=body.deal_id,
            description=body.description,
            occurred_at=occurred_at,
            follow_up_date=body.follow_up_date.isoformat() if body.follow_up_date else None,
            done=body.done,
            created_at=timestamp,
            updated_at=timestamp,
        )
    ).inserted_primary_key[0]
    return get_activity_row(connection, new_id)


@router.patch("/activities/{activity_id}")
def update_activity(activity_id: int, body: ActivityUpdate, connection: Connection = Depends(get_connection)) -> dict:
    current = get_activity_row(connection, activity_id)
    if current["type"] == STAGE_CHANGE:
        raise HTTPException(status_code=403, detail=STAGE_CHANGE_LOCKED)
    changes = body.model_dump(exclude_unset=True)
    if "type" in changes:
        if changes["type"] is None:
            raise FieldValidationError("type", "Choose note, call or email")
        ensure_user_type(changes["type"])
    if "description" in changes and changes["description"] is None:
        raise FieldValidationError("description", "Enter a description")
    if "occurred_at" in changes:
        if changes["occurred_at"] is None:
            raise FieldValidationError("occurred_at", "Enter a date and time")
        changes["occurred_at"] = changes["occurred_at"].replace(microsecond=0, tzinfo=None).isoformat()
    if "follow_up_date" in changes and changes["follow_up_date"] is not None:
        changes["follow_up_date"] = changes["follow_up_date"].isoformat()
    if "done" in changes and changes["done"] is None:
        changes["done"] = False
    if changes:
        connection.execute(
            activities.update().where(activities.c.id == activity_id).values(**changes, updated_at=clock.now_iso())
        )
    return get_activity_row(connection, activity_id)


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: int, connection: Connection = Depends(get_connection)) -> Response:
    current = get_activity_row(connection, activity_id)
    if current["type"] == STAGE_CHANGE:
        raise HTTPException(status_code=403, detail=STAGE_CHANGE_LOCKED)
    connection.execute(activities.delete().where(activities.c.id == activity_id))
    return Response(status_code=204)
