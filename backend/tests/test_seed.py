"""B4-B7: sample data on first start, the seed command, and what the sample data contains."""

import os
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app import clock
from app.config import DB_PATH_ENV_VAR
from app.db import activities, contacts, create_db_engine, deals, organizations
from app.domain import CLOSED_STAGES, CONTACT_STATUSES, OPEN_STAGES, STAGE_CHANGE, STAGES
from app.main import create_app
from app.seed.cli import main as seed_main
from app.seed.sample_data import build_sample_data


def _count(engine, table) -> int:
    with engine.connect() as connection:
        return connection.execute(select(func.count()).select_from(table)).scalar_one()


def test_first_start_seeds_and_existing_file_is_not_reseeded(db_path: Path):
    """B4 (R2)."""
    with TestClient(create_app(db_path)) as client:
        assert client.get("/api/organizations").json()["total"] == 40
        organization_id = client.get("/api/organizations").json()["items"][0]["id"]
        assert client.delete(f"/api/organizations/{organization_id}").status_code == 204

    with TestClient(create_app(db_path)) as client:
        assert client.get("/api/organizations").json()["total"] == 39


def test_seed_command_resets_while_a_connection_is_open(db_path: Path, monkeypatch, capsys):
    """B5 (R3)."""
    monkeypatch.setenv(DB_PATH_ENV_VAR, str(db_path))
    with TestClient(create_app(db_path)) as client:
        client.post("/api/organizations", json={"name": "Temporary Org"})
        assert client.get("/api/organizations").json()["total"] == 41

        assert seed_main([]) == 0
        assert "40 organizations" in capsys.readouterr().out

        listing = client.get("/api/organizations", params={"q": "Temporary"}).json()
        assert listing["total"] == 0
        assert client.get("/api/organizations").json()["total"] == 40


def test_seed_is_the_same_every_run_on_the_same_day():
    """B6 (R70)."""
    first = build_sample_data(clock.today(), clock.now())
    second = build_sample_data(clock.today(), clock.now())
    assert first == second


def test_sample_data_covers_every_case():
    """B7 (R70)."""
    today = clock.today()
    data = build_sample_data(today, clock.now())

    assert len(data["organizations"]) == 40
    assert len({row["industry"] for row in data["organizations"]}) >= 8
    assert len(data["contacts"]) == 150
    assert len(data["deals"]) == 120
    assert len(data["activities"]) == 400

    status_counts = Counter(row["status"] for row in data["contacts"])
    assert set(status_counts) == set(CONTACT_STATUSES)
    assert 60 <= status_counts["lead"] <= 85
    assert sum(1 for row in data["contacts"] if row["organization_id"] is None) == 15

    stages = Counter(row["stage"] for row in data["deals"])
    assert set(stages) == set(STAGES)
    late = [
        row for row in data["deals"] if row["stage"] in OPEN_STAGES and date.fromisoformat(row["close_date"]) < today
    ]
    assert 6 <= len(late) <= 8
    values = [row["value_cents"] for row in data["deals"]]
    assert min(values) >= 200_000 and max(values) <= 25_000_000

    year_ago = today.replace(day=1) - timedelta(days=335)
    won_months = {row["close_date"][:7] for row in data["deals"] if row["stage"] == "Won"}
    assert len(won_months) >= 10
    assert all(row["close_date"] >= year_ago.isoformat() for row in data["deals"] if row["stage"] in CLOSED_STAGES)
    assert all(
        row["close_date"] > today.isoformat()
        for row in data["deals"]
        if row["stage"] in OPEN_STAGES and row not in late
    )

    pending = [row for row in data["activities"] if row["follow_up_date"] and not row["done"]]
    overdue = [row for row in pending if row["follow_up_date"] < today.isoformat()]
    due_today = [row for row in pending if row["follow_up_date"] == today.isoformat()]
    upcoming = [
        row
        for row in pending
        if today.isoformat() < row["follow_up_date"] <= (today + timedelta(days=7)).isoformat()
    ]
    assert len(overdue) == 10
    assert len(due_today) == 3
    assert len(upcoming) == 10

    # Each deal's stage-change history ends at its current stage.
    history: dict[int, list[dict]] = {}
    for row in data["activities"]:
        if row["type"] == STAGE_CHANGE:
            history.setdefault(row["deal_id"], []).append(row)
    for deal in data["deals"]:
        entries = sorted(history.get(deal["id"], []), key=lambda row: (row["occurred_at"], row["id"]))
        if deal["stage"] == "New":
            assert entries == []
        else:
            assert entries[-1]["description"].endswith(f"to {deal['stage']}")
    # Won deals' main contacts are customers (R12 holds in the sample data too).
    statuses = {row["id"]: row["status"] for row in data["contacts"]}
    assert all(
        statuses[deal["main_contact_id"]] == "customer"
        for deal in data["deals"]
        if deal["stage"] == "Won" and deal["main_contact_id"]
    )
    # Nothing happened in the future.
    assert all(row["occurred_at"] <= clock.now_iso() for row in data["activities"])


def test_seeded_database_has_all_rows(seeded_client):
    """B7 (R70), through the real database."""
    engine = create_db_engine(Path(seeded_client.app.state.engine.url.database))
    assert _count(engine, organizations) == 40
    assert _count(engine, contacts) == 150
    assert _count(engine, deals) == 120
    assert _count(engine, activities) == 400
    engine.dispose()


def test_tests_never_use_the_owner_database():
    """B3 again, for the environment: tests don't set the database path to the owner's file."""
    assert os.environ.get(DB_PATH_ENV_VAR, "") != str(Path("data/accountable.db").resolve())
