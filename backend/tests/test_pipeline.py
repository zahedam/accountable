"""B51-B53: card positions and the board."""

import pytest


@pytest.fixture
def column(client, build):
    """Three cards in Proposal, top to bottom: a, b, c."""
    organization = build.organization()
    cards = {}
    for name in ("c", "b", "a"):  # each new deal goes to the top
        cards[name] = build.deal(organization["id"], name=name, stage="Proposal")
    cards["mover"] = build.deal(organization["id"], name="mover", stage="New")
    return cards


def _order(client, stage: str) -> list[str]:
    columns = client.get("/api/pipeline", params={"closed_days": "all"}).json()["columns"]
    return [card["name"] for card in next(c for c in columns if c["stage"] == stage)["deals"]]


def _move(client, deal_id, stage, before_id=None, after_id=None):
    response = client.post(
        "/api/pipeline/move", json={"deal_id": deal_id, "stage": stage, "before_id": before_id, "after_id": after_id}
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_drop_positions(client, column):
    """B51 (R52)."""
    assert _order(client, "Proposal") == ["a", "b", "c"]
    mover = column["mover"]["id"]
    _move(client, mover, "Proposal", before_id=column["a"]["id"], after_id=column["b"]["id"])
    assert _order(client, "Proposal") == ["a", "mover", "b", "c"]
    _move(client, mover, "Proposal", after_id=column["a"]["id"])
    assert _order(client, "Proposal") == ["mover", "a", "b", "c"]
    _move(client, mover, "Proposal", before_id=column["c"]["id"])
    assert _order(client, "Proposal") == ["a", "b", "c", "mover"]
    _move(client, mover, "Lost")
    assert _order(client, "Lost") == ["mover"]


def test_repeated_drops_renumber_and_keep_order(client, column):
    """B52 (R52): 60 drops between the same two cards squeeze the gap below 1e-6."""
    organization_id = column["a"]["organization_id"]
    from tests.conftest import Builder

    builder = Builder(client)
    above, below = column["a"]["id"], column["b"]["id"]
    expected = ["a"]
    for index in range(60):
        deal = builder.deal(organization_id, name=f"n{index}", stage="New")
        _move(client, deal["id"], "Proposal", before_id=above, after_id=below)
        above = deal["id"]
        expected.append(f"n{index}")
    expected += ["b", "c"]
    assert _order(client, "Proposal") == expected

    positions = [card["position"] for card in next(
        c for c in client.get("/api/pipeline").json()["columns"] if c["stage"] == "Proposal"
    )["deals"]]
    assert len(set(positions)) == len(positions)


def test_neighbour_in_another_column_is_refused(client, column):
    response = client.post(
        "/api/pipeline/move",
        json={"deal_id": column["mover"]["id"], "stage": "Qualified", "before_id": column["a"]["id"]},
    )
    assert response.status_code == 422


def test_move_to_another_column_applies_rules(client, column):
    """B53 part (R52 with R10)."""
    moved = _move(client, column["mover"]["id"], "Negotiation")
    assert moved["probability"] == 75
    assert client.get(f"/api/deals/{column['mover']['id']}/timeline").json()[0]["description"] == (
        "Moved from New to Negotiation"
    )


def test_board_groups_and_limits_closed_deals(client, build):
    """B53 (R50)."""
    organization = build.organization()
    build.deal(organization["id"], name="Recent win", stage="Won", close_date="2026-10-01")
    build.deal(organization["id"], name="Old win", stage="Won", close_date="2026-01-10")
    build.deal(organization["id"], name="Old loss", stage="Lost", close_date="2026-02-10")
    build.deal(organization["id"], name="Ancient open", stage="New", close_date="2025-01-10")
    board = client.get("/api/pipeline").json()
    assert [column["stage"] for column in board["columns"]] == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
    by_stage = {column["stage"]: column for column in board["columns"]}
    assert [card["name"] for card in by_stage["Won"]["deals"]] == ["Recent win"]
    assert by_stage["Won"]["hidden_count"] == 1
    assert by_stage["Lost"]["deals"] == [] and by_stage["Lost"]["hidden_count"] == 1
    assert [card["name"] for card in by_stage["New"]["deals"]] == ["Ancient open"]
    assert by_stage["New"]["deals"][0]["is_late"] is True

    everything = client.get("/api/pipeline", params={"closed_days": "all"}).json()
    by_stage = {column["stage"]: column for column in everything["columns"]}
    assert {card["name"] for card in by_stage["Won"]["deals"]} == {"Recent win", "Old win"}
    assert by_stage["Won"]["hidden_count"] == 0
