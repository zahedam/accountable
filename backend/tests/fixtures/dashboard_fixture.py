"""Hand-built data with known dashboard answers. Today is 2026-11-18 (see conftest.FIXED_NOW).

Values are whole dollars here; the fixture stores cents.
"""

from sqlalchemy import Connection

from app.db import activities, contacts, deals, organizations

TIMESTAMP = "2026-11-18T10:30:00"

# (name, stage, value in dollars, probability, close date)
DEALS = [
    ("W1 first day of this month", "Won", 10_000, 100, "2026-11-01"),
    ("W2 last day of this month", "Won", 5_000, 100, "2026-11-30"),
    ("W3 last day of last month", "Won", 8_000, 100, "2026-10-31"),
    ("W4 first day of last month", "Won", 2_000, 100, "2026-10-01"),
    ("W5 first month on the chart", "Won", 3_000, 100, "2025-12-01"),
    ("W6 just before the chart", "Won", 4_000, 100, "2025-11-30"),
    ("W7 next month", "Won", 6_000, 100, "2026-12-05"),
    ("L1 lost this month", "Lost", 1_000, 0, "2026-11-10"),
    ("L2 lost in June", "Lost", 9_000, 0, "2026-06-15"),
    ("N1", "New", 10_000, 10, "2026-12-20"),
    ("Q1", "Qualified", 20_000, 25, "2027-01-15"),
    ("P1", "Proposal", 40_000, 50, "2026-11-01"),
    ("Neg1", "Negotiation", 30_000, 75, "2027-02-01"),
    ("Neg2 hand-set 80%", "Negotiation", 10_000, 80, "2027-01-10"),
]

EXPECTED = {
    "open_pipeline_cents": 110_000_00,
    "open_deal_count": 5,
    "expected_revenue_cents": (1_000 + 5_000 + 20_000 + 22_500 + 8_000) * 100,
    "won_this_month_cents": 15_000_00,
    "won_last_month_cents": 10_000_00,
    "won_change_percent": 50.0,
    "deals_won_this_month": 2,
    "deals_won_last_month": 2,
    "deals_lost_this_month": 1,
    "monthly": {
        "2025-12": (3_000_00, 1, 0),
        "2026-06": (0, 0, 1),
        "2026-10": (10_000_00, 2, 0),
        "2026-11": (15_000_00, 2, 1),
    },
    "funnel": {
        "New": (1, 10_000_00, 1_000_00),
        "Qualified": (1, 20_000_00, 5_000_00),
        "Proposal": (1, 40_000_00, 20_000_00),
        "Negotiation": (2, 40_000_00, 30_500_00),
        "Won": (5, 31_000_00, 31_000_00),  # W1, W2, W3, W4, W7: closed on or after 2026-08-20
    },
}

# (description, follow-up date, done, occurred at)
FOLLOW_UPS = [
    ("Overdue call", "2026-11-17", False, "2026-11-10T09:00:00"),
    ("Overdue but done", "2026-11-12", True, "2026-11-05T09:00:00"),
    ("Due today", "2026-11-18", False, "2026-11-11T09:00:00"),
    ("Upcoming in 7 days", "2026-11-25", False, "2026-11-12T09:00:00"),
    ("Later than a week", "2026-11-26", False, "2026-11-13T09:00:00"),
]


def load_dashboard_fixture(connection: Connection) -> None:
    connection.execute(
        organizations.insert().values(id=1, name="Fixture Ltd", created_at=TIMESTAMP, updated_at=TIMESTAMP)
    )
    connection.execute(
        contacts.insert().values(
            id=1, first_name="Fran", last_name="Fixture", status="lead", organization_id=1,
            created_at=TIMESTAMP, updated_at=TIMESTAMP,
        )
    )
    for index, (name, stage, dollars, probability, close_date) in enumerate(DEALS, start=1):
        connection.execute(
            deals.insert().values(
                id=index, name=name, organization_id=1, main_contact_id=1, stage=stage, value_cents=dollars * 100,
                probability=probability, close_date=close_date, position=float(index),
                created_at=TIMESTAMP, updated_at=TIMESTAMP,
            )
        )
    for description, follow_up_date, done, occurred_at in FOLLOW_UPS:
        connection.execute(
            activities.insert().values(
                type="call", contact_id=1, description=description, occurred_at=occurred_at,
                follow_up_date=follow_up_date, done=done, created_at=TIMESTAMP, updated_at=TIMESTAMP,
            )
        )
    # Eight more activities, so recent activity has to cut to the latest 10.
    for day in range(1, 9):
        connection.execute(
            activities.insert().values(
                type="note", deal_id=10, description=f"Deal note {day}", occurred_at=f"2026-11-{day:02d}T08:00:00",
                done=False, created_at=TIMESTAMP, updated_at=TIMESTAMP,
            )
        )
