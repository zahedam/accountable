"""Stage change rules (R10-R12). Every path that changes a deal's stage goes through `change_stage`."""

from sqlalchemy import Connection, select

from app import clock
from app.db import activities, contacts, deals
from app.domain import CUSTOMER, STAGE_CHANGE, STAGE_PROBABILITY, WON, stage_change_description


def change_stage(connection: Connection, deal_id: int, new_stage: str, position: float) -> bool:
    """Moves a deal to `new_stage` at `position`. Returns True if the stage changed.

    When the stage changes:
    - the probability becomes the new stage's usual value (R10, R11),
    - "Moved from {old} to {new}" is logged on the deal, dated now (R10),
    - on Won, the main contact becomes a customer if they weren't already (R12).
    When the stage is the same, only the position changes.
    """
    deal = connection.execute(select(deals.c.stage, deals.c.main_contact_id).where(deals.c.id == deal_id)).one()
    timestamp = clock.now_iso()

    if deal.stage == new_stage:
        connection.execute(deals.update().where(deals.c.id == deal_id).values(position=position, updated_at=timestamp))
        return False

    connection.execute(
        deals.update()
        .where(deals.c.id == deal_id)
        .values(
            stage=new_stage,
            probability=STAGE_PROBABILITY[new_stage],
            position=position,
            updated_at=timestamp,
        )
    )
    connection.execute(
        activities.insert().values(
            type=STAGE_CHANGE,
            deal_id=deal_id,
            description=stage_change_description(deal.stage, new_stage),
            occurred_at=timestamp,
            done=False,
            created_at=timestamp,
            updated_at=timestamp,
        )
    )
    if new_stage == WON and deal.main_contact_id is not None:
        connection.execute(
            contacts.update()
            .where(contacts.c.id == deal.main_contact_id, contacts.c.status != CUSTOMER)
            .values(status=CUSTOMER, updated_at=timestamp)
        )
    return True
