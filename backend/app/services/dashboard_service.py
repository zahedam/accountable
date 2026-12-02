"""Dashboard figures (R61-R62), all computed here from the live data, one function per figure.

A won (or lost) deal counts in the month of its close date (R62).
"""

from datetime import date, timedelta

from sqlalchemy import Connection, func, select

from app import clock
from app.db import activities, contacts, deals
from app.domain import (
    CLOSED_DAYS_ON_BOARD,
    LOST,
    OPEN_STAGES,
    STAGE_PROBABILITY,
    UPCOMING_FOLLOW_UP_DAYS,
    WON,
    contact_display_name,
    expected_revenue_cents,
)
from app.services.timeline_service import present_activity, timeline_query

MONTHS_ON_CHARTS = 12
RECENT_ACTIVITY_COUNT = 10


def month_key(day: date) -> str:
    return day.strftime("%Y-%m")


def previous_month_start(day: date) -> date:
    first = day.replace(day=1)
    return (first - timedelta(days=1)).replace(day=1)


def last_month_starts(today: date, count: int = MONTHS_ON_CHARTS) -> list[date]:
    """First day of each of the last `count` months, oldest first, ending with this month."""
    months = [today.replace(day=1)]
    while len(months) < count:
        months.append(previous_month_start(months[-1]))
    return list(reversed(months))


def open_pipeline(connection: Connection) -> dict:
    rows = connection.execute(
        select(deals.c.value_cents, deals.c.probability).where(deals.c.stage.in_(OPEN_STAGES))
    ).all()
    return {
        "open_pipeline_cents": sum(row.value_cents for row in rows),
        "open_deal_count": len(rows),
        "expected_revenue_cents": sum(expected_revenue_cents(row.value_cents, row.probability) for row in rows),
    }


def closed_by_month(connection: Connection, stage: str, first_month: date) -> dict[str, dict]:
    """Count and value of deals at `stage` per close-date month, from `first_month` on."""
    month = func.substr(deals.c.close_date, 1, 7)
    rows = connection.execute(
        select(month.label("month"), func.count().label("deal_count"), func.sum(deals.c.value_cents).label("value"))
        .where(deals.c.stage == stage, deals.c.close_date >= first_month.isoformat())
        .group_by(month)
    ).all()
    return {row.month: {"deal_count": row.deal_count, "value_cents": row.value or 0} for row in rows}


def monthly_results(connection: Connection, today: date) -> list[dict]:
    months = last_month_starts(today)
    won = closed_by_month(connection, WON, months[0])
    lost = closed_by_month(connection, LOST, months[0])
    results = []
    for start in months:
        key = month_key(start)
        results.append(
            {
                "month": key,
                "label": start.strftime("%b"),
                "revenue_won_cents": won.get(key, {}).get("value_cents", 0),
                "deals_won": won.get(key, {}).get("deal_count", 0),
                "deals_lost": lost.get(key, {}).get("deal_count", 0),
            }
        )
    return results


def this_and_last_month(connection: Connection, today: date) -> dict:
    this_month = month_key(today)
    last_month = month_key(previous_month_start(today))
    first = previous_month_start(today)
    won = closed_by_month(connection, WON, first)
    lost = closed_by_month(connection, LOST, first)
    won_this = won.get(this_month, {}).get("value_cents", 0)
    won_last = won.get(last_month, {}).get("value_cents", 0)
    change = None if won_last == 0 else round((won_this - won_last) * 100 / won_last, 1)
    return {
        "won_this_month_cents": won_this,
        "won_last_month_cents": won_last,
        "won_change_percent": change,
        "deals_won_this_month": won.get(this_month, {}).get("deal_count", 0),
        "deals_won_last_month": won.get(last_month, {}).get("deal_count", 0),
        "deals_lost_this_month": lost.get(this_month, {}).get("deal_count", 0),
    }


def funnel(connection: Connection, today: date) -> list[dict]:
    """One row per open stage, then Won in the last 90 days."""
    rows = connection.execute(
        select(deals.c.stage, deals.c.value_cents, deals.c.probability).where(deals.c.stage.in_(OPEN_STAGES))
    ).all()
    stages = []
    for stage in OPEN_STAGES:
        stage_rows = [row for row in rows if row.stage == stage]
        stages.append(
            {
                "stage": stage,
                "deal_count": len(stage_rows),
                "value_cents": sum(row.value_cents for row in stage_rows),
                "expected_revenue_cents": sum(
                    expected_revenue_cents(row.value_cents, row.probability) for row in stage_rows
                ),
                "probability": STAGE_PROBABILITY[stage],
            }
        )
    cutoff = (today - timedelta(days=CLOSED_DAYS_ON_BOARD)).isoformat()
    won_count, won_value = connection.execute(
        select(func.count(), func.coalesce(func.sum(deals.c.value_cents), 0)).where(
            deals.c.stage == WON, deals.c.close_date >= cutoff
        )
    ).one()
    stages.append(
        {
            "stage": WON,
            "deal_count": won_count,
            "value_cents": won_value,
            "expected_revenue_cents": won_value,
            "probability": 100,
        }
    )
    return stages


def follow_ups(connection: Connection, today: date) -> dict:
    """Follow-ups not done, due in the next 7 days or earlier (R42, concern 10)."""
    last_day = (today + timedelta(days=UPCOMING_FOLLOW_UP_DAYS)).isoformat()
    query = (
        timeline_query()
        .where(
            activities.c.done.is_(False),
            activities.c.follow_up_date.is_not(None),
            activities.c.follow_up_date <= last_day,
        )
        .order_by(None)
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    groups = {"overdue": [], "due_today": [], "upcoming": []}
    today_text = today.isoformat()
    for row in connection.execute(query).mappings():
        entry = present_activity(row)
        if entry["follow_up_date"] < today_text:
            groups["overdue"].append(entry)
        elif entry["follow_up_date"] == today_text:
            groups["due_today"].append(entry)
        else:
            groups["upcoming"].append(entry)
    return groups


def recent_activity(connection: Connection) -> list[dict]:
    rows = connection.execute(timeline_query().limit(RECENT_ACTIVITY_COUNT)).mappings()
    entries = [present_activity(row) for row in rows]
    # Deal entries also name the deal's main contact, for the link text.
    deal_ids = {entry["deal_id"] for entry in entries if entry["deal_id"]}
    if deal_ids:
        contact_rows = connection.execute(
            select(deals.c.id, contacts.c.first_name, contacts.c.last_name)
            .join(contacts, contacts.c.id == deals.c.main_contact_id)
            .where(deals.c.id.in_(deal_ids))
        ).all()
        names = {row.id: contact_display_name(row.first_name, row.last_name) for row in contact_rows}
        for entry in entries:
            if entry["deal_id"]:
                entry["deal_main_contact_name"] = names.get(entry["deal_id"])
    return entries


def build_dashboard(connection: Connection) -> dict:
    today = clock.today()
    return {
        "today": today.isoformat(),
        "headline": {**open_pipeline(connection), **this_and_last_month(connection, today)},
        "monthly": monthly_results(connection, today),
        "funnel": funnel(connection, today),
        "follow_ups": follow_ups(connection, today),
        "recent_activity": recent_activity(connection),
    }
