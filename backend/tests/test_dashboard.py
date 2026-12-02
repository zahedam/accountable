"""B60-B66: every dashboard figure against a fixture with known answers (today is 2026-11-18)."""

import pytest

from tests.fixtures.dashboard_fixture import EXPECTED, load_dashboard_fixture


@pytest.fixture
def dashboard(client, engine):
    with engine.begin() as connection:
        load_dashboard_fixture(connection)
    return client.get("/api/dashboard").json()


def test_open_value_and_expected_revenue(dashboard):
    """B60 (R61, R14)."""
    headline = dashboard["headline"]
    assert headline["open_pipeline_cents"] == EXPECTED["open_pipeline_cents"]
    assert headline["open_deal_count"] == EXPECTED["open_deal_count"]
    assert headline["expected_revenue_cents"] == EXPECTED["expected_revenue_cents"]


def test_this_month_and_last_month(dashboard):
    """B61 (R61)."""
    headline = dashboard["headline"]
    for key in (
        "won_this_month_cents",
        "won_last_month_cents",
        "won_change_percent",
        "deals_won_this_month",
        "deals_won_last_month",
        "deals_lost_this_month",
    ):
        assert headline[key] == EXPECTED[key], key


def test_monthly_series_for_twelve_months(dashboard):
    """B62 (R61, criterion 6), including deals on the first and last day of a month."""
    monthly = dashboard["monthly"]
    assert [entry["month"] for entry in monthly] == [
        "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05",
        "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11",
    ]
    assert monthly[0]["label"] == "Dec" and monthly[-1]["label"] == "Nov"
    for entry in monthly:
        revenue, won, lost = EXPECTED["monthly"].get(entry["month"], (0, 0, 0))
        assert (entry["revenue_won_cents"], entry["deals_won"], entry["deals_lost"]) == (revenue, won, lost), entry


def test_won_deal_counts_in_its_close_date_month(client, dashboard, build):
    """B63 (R62): W2 closes 30 Nov (after today) and still counts in November; W7 counts in December."""
    november = dashboard["monthly"][-1]
    assert november["deals_won"] == 2
    assert all(entry["month"] != "2026-12" for entry in dashboard["monthly"])


def test_funnel(dashboard):
    """B64 (R61)."""
    funnel = {row["stage"]: (row["deal_count"], row["value_cents"], row["expected_revenue_cents"]) for row in dashboard["funnel"]}
    assert [row["stage"] for row in dashboard["funnel"]] == ["New", "Qualified", "Proposal", "Negotiation", "Won"]
    assert funnel == EXPECTED["funnel"]


def test_follow_up_groups(dashboard):
    """B65 (R42, concern 10)."""
    groups = dashboard["follow_ups"]
    assert [item["description"] for item in groups["overdue"]] == ["Overdue call"]
    assert [item["description"] for item in groups["due_today"]] == ["Due today"]
    assert [item["description"] for item in groups["upcoming"]] == ["Upcoming in 7 days"]
    assert groups["overdue"][0]["contact_name"] == "Fran Fixture"


def test_marking_done_removes_the_follow_up(client, dashboard):
    """R42: done follow-ups leave the dashboard straight away."""
    activity_id = dashboard["follow_ups"]["overdue"][0]["id"]
    client.patch(f"/api/activities/{activity_id}", json={"done": True})
    assert client.get("/api/dashboard").json()["follow_ups"]["overdue"] == []


def test_recent_activity_latest_ten(client, dashboard):
    """B66 (R61), including stage changes."""
    recent = dashboard["recent_activity"]
    assert len(recent) == 10
    occurred = [entry["occurred_at"] for entry in recent]
    assert occurred == sorted(occurred, reverse=True)
    client.post("/api/pipeline/move", json={"deal_id": 11, "stage": "Proposal"})
    latest = client.get("/api/dashboard").json()["recent_activity"][0]
    assert latest["description"] == "Moved from Qualified to Proposal"
    assert latest["deal_name"] == "Q1"
    assert latest["deal_main_contact_name"] == "Fran Fixture"


def test_dashboard_reflects_a_deal_marked_won(client, dashboard):
    """R63, criterion 6: winning N1 (close date 20 Dec) adds to December, not shown; winning P1 (1 Nov) adds to November."""
    client.post("/api/pipeline/move", json={"deal_id": 12, "stage": "Won"})
    headline = client.get("/api/dashboard").json()["headline"]
    assert headline["won_this_month_cents"] == EXPECTED["won_this_month_cents"] + 40_000_00
    assert headline["deals_won_this_month"] == 3
    assert headline["open_pipeline_cents"] == EXPECTED["open_pipeline_cents"] - 40_000_00
