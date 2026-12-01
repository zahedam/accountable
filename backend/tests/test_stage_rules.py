"""B40-B45: what happens when a deal changes stage (R10-R12), through the deal form and the pipeline."""

import pytest

from app.domain import STAGE_PROBABILITY, STAGES


@pytest.fixture
def setup(build):
    organization = build.organization()
    contact = build.contact(organization_id=organization["id"], status="lead")
    deal = build.deal(organization["id"], main_contact_id=contact["id"], close_date="2026-12-20")
    return {"organization": organization, "contact": contact, "deal": deal}


def _move_with_patch(client, deal_id, stage):
    return client.patch(f"/api/deals/{deal_id}", json={"stage": stage}).json()


def _move_with_pipeline(client, deal_id, stage):
    return client.post("/api/pipeline/move", json={"deal_id": deal_id, "stage": stage}).json()


@pytest.mark.parametrize("move", [_move_with_patch, _move_with_pipeline])
def test_stage_change_sets_usual_probability_for_every_stage(client, setup, move):
    """B40 (R10)."""
    deal_id = setup["deal"]["id"]
    for stage in [*STAGES[1:], "New"]:
        moved = move(client, deal_id, stage)
        assert moved["stage"] == stage
        assert moved["probability"] == STAGE_PROBABILITY[stage]


@pytest.mark.parametrize("move", [_move_with_patch, _move_with_pipeline])
def test_stage_change_is_logged_on_the_deal(client, setup, move, fixed_clock):
    """B41 (R10)."""
    deal_id = setup["deal"]["id"]
    move(client, deal_id, "Proposal")
    timeline = client.get(f"/api/deals/{deal_id}/timeline").json()
    assert len(timeline) == 1
    assert timeline[0]["type"] == "stage_change"
    assert timeline[0]["description"] == "Moved from New to Proposal"
    assert timeline[0]["occurred_at"] == fixed_clock.isoformat()
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["recent_activity"][0]["description"] == "Moved from New to Proposal"


def test_hand_set_probability_kept_until_next_stage_change(client, setup):
    """B42 (R11)."""
    deal_id = setup["deal"]["id"]
    client.patch(f"/api/deals/{deal_id}", json={"probability": 35})
    assert client.patch(f"/api/deals/{deal_id}", json={"name": "Renamed", "value_cents": 5}).json()["probability"] == 35
    # Sending the stage with a probability still applies the stage's usual value (R10).
    moved = client.patch(f"/api/deals/{deal_id}", json={"stage": "Proposal", "probability": 90}).json()
    assert moved["probability"] == 50


def test_same_stage_changes_nothing(client, setup):
    """B43 (R11)."""
    deal_id = setup["deal"]["id"]
    client.patch(f"/api/deals/{deal_id}", json={"probability": 35})
    assert client.patch(f"/api/deals/{deal_id}", json={"stage": "New"}).json()["probability"] == 35
    moved = client.post("/api/pipeline/move", json={"deal_id": deal_id, "stage": "New"}).json()
    assert moved["probability"] == 35 and moved["stage"] == "New"
    assert client.get(f"/api/deals/{deal_id}/timeline").json() == []


@pytest.mark.parametrize("status", ["lead", "qualified"])
def test_won_makes_main_contact_a_customer(client, build, setup, status):
    """B44 (R12, concern 9)."""
    client.patch(f"/api/contacts/{setup['contact']['id']}", json={"status": status})
    deal_id = setup["deal"]["id"]
    _move_with_pipeline(client, deal_id, "Won")
    assert client.get(f"/api/contacts/{setup['contact']['id']}").json()["status"] == "customer"
    _move_with_patch(client, deal_id, "Negotiation")
    assert client.get(f"/api/contacts/{setup['contact']['id']}").json()["status"] == "customer"


def test_won_without_main_contact_is_fine(client, setup, build):
    """B44 (R12)."""
    deal = build.deal(setup["organization"]["id"], name="No contact")
    assert _move_with_patch(client, deal["id"], "Won")["stage"] == "Won"


def test_won_keeps_the_close_date(client, setup):
    """B45 (intent, concern 6)."""
    moved = _move_with_pipeline(client, setup["deal"]["id"], "Won")
    assert moved["close_date"] == "2026-12-20"


def test_stage_stepper_moves_card_to_top_of_new_column(client, setup, build):
    """A stage change from the deal page puts the card at the top of its new column (R54 convention)."""
    other = build.deal(setup["organization"]["id"], name="Already qualified", stage="Qualified")
    _move_with_patch(client, setup["deal"]["id"], "Qualified")
    column = next(c for c in client.get("/api/pipeline").json()["columns"] if c["stage"] == "Qualified")
    assert [card["id"] for card in column["deals"]] == [setup["deal"]["id"], other["id"]]
