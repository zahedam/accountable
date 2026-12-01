"""B1-B3: the app starts, creates its database, and tests never touch the real one."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect

from app.config import DEFAULT_DB_PATH
from app.db import create_db_engine
from app.main import create_app
from tests.conftest import assert_safe_test_path


def test_health_returns_ok(client):
    """B1 (R1)."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_missing_database_file_is_created_with_all_tables(tmp_path: Path):
    """B2 (R2)."""
    db_path = tmp_path / "nested" / "new.db"
    assert not db_path.exists()
    with TestClient(create_app(db_path)):
        pass
    assert db_path.exists()
    engine = create_db_engine(db_path)
    table_names = set(inspect(engine).get_table_names())
    engine.dispose()
    assert {"organizations", "contacts", "deals", "activities"} <= table_names


def test_setup_refuses_the_real_database():
    """B3 (Risks)."""
    with pytest.raises(RuntimeError):
        assert_safe_test_path(DEFAULT_DB_PATH)
