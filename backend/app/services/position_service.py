"""Card order within a pipeline column (R52).

Positions are floats. A dropped card takes the midpoint of its neighbours; at the top it takes
the first card's position minus 1, at the bottom the last card's plus 1. When the gap between
neighbours gets too small, the column is renumbered 1, 2, 3... in the same transaction.
"""

from sqlalchemy import Connection, func, select

from app.db import deals
from app.errors import FieldValidationError

MINIMUM_GAP = 1e-6


def top_position(connection: Connection, stage: str, exclude_deal_id: int | None = None) -> float:
    """Position for a card added at the top of a column."""
    query = select(func.min(deals.c.position)).where(deals.c.stage == stage)
    if exclude_deal_id is not None:
        query = query.where(deals.c.id != exclude_deal_id)
    lowest = connection.execute(query).scalar()
    return 1.0 if lowest is None else lowest - 1.0


def renumber_column(connection: Connection, stage: str, exclude_deal_id: int) -> None:
    ids = connection.execute(
        select(deals.c.id)
        .where(deals.c.stage == stage, deals.c.id != exclude_deal_id)
        .order_by(deals.c.position, deals.c.id)
    ).scalars()
    for index, deal_id in enumerate(list(ids), start=1):
        connection.execute(deals.update().where(deals.c.id == deal_id).values(position=float(index)))


def _neighbour_position(connection: Connection, neighbour_id: int | None, stage: str, field: str) -> float | None:
    if neighbour_id is None:
        return None
    row = connection.execute(select(deals.c.stage, deals.c.position).where(deals.c.id == neighbour_id)).first()
    if row is None or row.stage != stage:
        raise FieldValidationError(field, "That card is no longer in this column. Refresh the board and try again.")
    return row.position


def position_for_drop(
    connection: Connection, deal_id: int, stage: str, before_id: int | None, after_id: int | None
) -> float:
    """Position for `deal_id` dropped in `stage`, below `before_id` and above `after_id`.

    `before_id` is the card that will sit just above the dropped card, `after_id` the one just below.
    Either or both can be missing (top, bottom, empty column).
    """
    if before_id == deal_id or after_id == deal_id:
        raise FieldValidationError("deal_id", "A card can't be placed next to itself")

    above = _neighbour_position(connection, before_id, stage, "before_id")
    below = _neighbour_position(connection, after_id, stage, "after_id")

    if above is not None and below is not None:
        if below - above < MINIMUM_GAP:
            renumber_column(connection, stage, exclude_deal_id=deal_id)
            above = _neighbour_position(connection, before_id, stage, "before_id")
            below = _neighbour_position(connection, after_id, stage, "after_id")
        return (above + below) / 2
    if above is not None:
        return above + 1.0
    if below is not None:
        return below - 1.0
    return 1.0
