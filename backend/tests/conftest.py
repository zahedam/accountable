"""Shared test setup. Every test gets its own temporary database and a fixed clock."""

import os
from datetime import datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import clock
from app.config import DB_PATH_ENV_VAR, is_owner_database
from app.db import create_db_engine, init_db

FIXED_NOW = datetime(2026, 11, 18, 10, 30, 0)


def pytest_configure(config):
    configured = os.environ.get(DB_PATH_ENV_VAR)
    if configured and is_owner_database(Path(configured)):
        raise pytest.UsageError(
            f"{DB_PATH_ENV_VAR} points at the real database (data/accountable.db). "
            "Tests refuse to run against it."
        )


def assert_safe_test_path(path: Path) -> Path:
    if is_owner_database(path):
        raise RuntimeError("Tests refuse to run against data/accountable.db")
    return path


@pytest.fixture(autouse=True)
def fixed_clock():
    clock.set_fixed_now(FIXED_NOW)
    yield FIXED_NOW
    clock.set_fixed_now(None)


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return assert_safe_test_path(tmp_path / "test.db")


@pytest.fixture
def engine(db_path: Path):
    """An empty database with the tables created (no sample data)."""
    test_engine = create_db_engine(db_path)
    init_db(test_engine)
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def client(engine, db_path: Path):
    """API client on an empty database. The file already exists, so no sample data is loaded."""
    from app.main import create_app

    with TestClient(create_app(db_path)) as test_client:
        yield test_client


@pytest.fixture
def seeded_client(db_path: Path):
    """API client on a new database, so the sample data is loaded on start."""
    from app.main import create_app

    with TestClient(create_app(db_path)) as test_client:
        yield test_client


class Builder:
    """Small helpers that create records through the API and return the JSON."""

    def __init__(self, test_client: TestClient):
        self.client = test_client

    def _post(self, path: str, payload: dict) -> dict:
        response = self.client.post(path, json=payload)
        assert response.status_code == 201, response.text
        return response.json()

    def organization(self, name: str = "Acme Ltd", **fields) -> dict:
        return self._post("/api/organizations", {"name": name, **fields})

    def contact(self, first_name: str = "Jane", **fields) -> dict:
        payload = {"first_name": first_name, "last_name": "Smith", **fields}
        return self._post("/api/contacts", payload)

    def deal(self, organization_id: int, name: str = "Acme renewal", **fields) -> dict:
        payload = {
            "name": name,
            "organization_id": organization_id,
            "value_cents": 1_000_000,
            "close_date": "2026-12-15",
            **fields,
        }
        return self._post("/api/deals", payload)

    def activity(self, **fields) -> dict:
        payload = {"type": "note", "description": "Spoke briefly", **fields}
        return self._post("/api/activities", payload)


@pytest.fixture
def build(client) -> Builder:
    return Builder(client)
