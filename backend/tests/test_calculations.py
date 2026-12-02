"""B46-B47: late deals and expected revenue."""

from datetime import date

import pytest

from app.domain import STAGES, expected_revenue_cents, is_late

TODAY = date(2026, 11, 18)


@pytest.mark.parametrize("stage", STAGES)
def test_late_only_when_open_and_past_close_date(stage):
    """B46 (R13)."""
    open_stage = stage not in ("Won", "Lost")
    assert is_late(stage, date(2026, 11, 17), TODAY) is open_stage
    assert is_late(stage, "2026-11-17", TODAY) is open_stage
    assert is_late(stage, TODAY, TODAY) is False
    assert is_late(stage, date(2026, 11, 19), TODAY) is False


def test_late_flag_in_api(client, build):
    """B46 (R13), as the API reports it."""
    organization = build.organization()
    late = build.deal(organization["id"], name="Late", close_date="2026-11-01")
    won_past = build.deal(organization["id"], name="Won past", close_date="2026-11-01", stage="Won")
    assert client.get(f"/api/deals/{late['id']}").json()["is_late"] is True
    assert client.get(f"/api/deals/{won_past['id']}").json()["is_late"] is False


def test_expected_revenue_and_open_totals(client, build):
    """B47 (R14)."""
    assert expected_revenue_cents(1_000_000, 25) == 250_000
    assert expected_revenue_cents(333, 50) == 167  # rounds to the nearest cent
    organization = build.organization()
    build.deal(organization["id"], value_cents=1_000_000, stage="Proposal")  # 50%
    build.deal(organization["id"], value_cents=2_000_000, stage="Negotiation")  # 75%
    build.deal(organization["id"], value_cents=5_000_000, stage="Won")
    build.deal(organization["id"], value_cents=7_000_000, stage="Lost")
    headline = client.get("/api/dashboard").json()["headline"]
    assert headline["open_pipeline_cents"] == 3_000_000
    assert headline["expected_revenue_cents"] == 500_000 + 1_500_000
    summary = client.get(f"/api/organizations/{organization['id']}").json()["summary"]
    assert summary["open_pipeline_cents"] == 3_000_000
    assert summary["expected_revenue_cents"] == 2_000_000
