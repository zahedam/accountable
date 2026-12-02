"""Pipeline board: cards grouped by stage, and moving a card (R50-R53)."""

from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import Connection, func, or_, select

from app import clock
from app.db import deals
from app.deps import get_connection
from app.domain import CLOSED_DAYS_ON_BOARD, CLOSED_STAGES, STAGES
from app.errors import not_found
from app.routers.deals import deal_query, get_deal_row, present_deal
from app.schemas import PipelineMove
from app.services import deal_service, position_service

router = APIRouter(prefix="/api")


@router.get("/pipeline")
def get_pipeline(
    closed_days: str = Query(str(CLOSED_DAYS_ON_BOARD), pattern=r"^(\d+|all)$"),
    connection: Connection = Depends(get_connection),
) -> dict:
    """All open cards, and Won and Lost cards closed in the last `closed_days` days (or all)."""
    today = clock.today()
    cutoff = None if closed_days == "all" else (today - timedelta(days=int(closed_days))).isoformat()
    query = deal_query().order_by(deals.c.position, deals.c.id)
    if cutoff is not None:
        query = query.where(or_(deals.c.stage.not_in(CLOSED_STAGES), deals.c.close_date >= cutoff))

    columns = {stage: [] for stage in STAGES}
    for row in connection.execute(query).mappings():
        columns[row["stage"]].append(present_deal(row, today))

    hidden_counts = {}
    if cutoff is not None:
        hidden = connection.execute(
            select(deals.c.stage, func.count())
            .where(deals.c.stage.in_(CLOSED_STAGES), deals.c.close_date < cutoff)
            .group_by(deals.c.stage)
        ).all()
        hidden_counts = dict(hidden)

    return {
        "closed_days": closed_days,
        "columns": [
            {"stage": stage, "deals": columns[stage], "hidden_count": hidden_counts.get(stage, 0)} for stage in STAGES
        ],
    }


@router.post("/pipeline/move")
def move_card(body: PipelineMove, connection: Connection = Depends(get_connection)) -> dict:
    """Moves a card to `stage`, between `before_id` (above) and `after_id` (below), applying R10-R12."""
    exists = connection.execute(select(deals.c.id).where(deals.c.id == body.deal_id)).first()
    if exists is None:
        raise not_found("deal")
    position = position_service.position_for_drop(connection, body.deal_id, body.stage, body.before_id, body.after_id)
    deal_service.change_stage(connection, body.deal_id, body.stage, position)
    return get_deal_row(connection, body.deal_id)
