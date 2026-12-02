"""B70 (R7, criterion 9): with the large dataset, every list, search, sort, the board and the dashboard answer in under 300 ms."""

import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.db import create_db_engine, init_db
from app.main import create_app
from app.seed.large_data import load_large_data
from tests.conftest import assert_safe_test_path

LIMIT_SECONDS = 0.3


@pytest.fixture(scope="module")
def large_client(tmp_path_factory):
    db_path = assert_safe_test_path(Path(tmp_path_factory.mktemp("large")) / "large.db")
    engine = create_db_engine(db_path)
    init_db(engine)
    with engine.begin() as connection:
        counts = load_large_data(connection)
    engine.dispose()
    assert counts == {"organizations": 500, "contacts": 5000, "deals": 5000, "activities": 5000}
    with TestClient(create_app(db_path)) as client:
        yield client


REQUESTS = [
    ("GET", "/api/organizations", {}),
    ("GET", "/api/organizations", {"q": "inc", "sort": "open_pipeline_cents", "order": "desc"}),
    ("GET", "/api/organizations", {"sort": "contact_count", "page": 10}),
    ("GET", "/api/contacts", {}),
    ("GET", "/api/contacts", {"q": "son", "sort": "organization_name"}),
    ("GET", "/api/contacts", {"status": "customer", "sort": "email", "order": "desc", "page": 20}),
    ("GET", "/api/deals", {}),
    ("GET", "/api/deals", {"q": "licence", "sort": "expected_revenue_cents", "order": "desc"}),
    ("GET", "/api/deals", {"stage": "open", "sort": "main_contact_name", "page": 30}),
    ("GET", "/api/pipeline", {}),
    ("GET", "/api/dashboard", {}),
    ("GET", "/api/contacts/42/timeline", {}),
]


@pytest.mark.parametrize(("method", "path", "params"), REQUESTS)
def test_requests_are_quick_with_large_data(large_client, method, path, params):
    large_client.request(method, path, params=params)  # warm up
    started = time.perf_counter()
    response = large_client.request(method, path, params=params)
    elapsed = time.perf_counter() - started
    assert response.status_code == 200
    assert elapsed < LIMIT_SECONDS, f"{path} {params} took {elapsed * 1000:.0f} ms"


def test_pipeline_move_is_quick(large_client):
    board = large_client.get("/api/pipeline").json()
    new_column = board["columns"][0]["deals"]
    started = time.perf_counter()
    response = large_client.post(
        "/api/pipeline/move",
        json={"deal_id": new_column[0]["id"], "stage": "Proposal", "before_id": None, "after_id": None},
    )
    elapsed = time.perf_counter() - started
    assert response.status_code == 200
    assert elapsed < LIMIT_SECONDS, f"move took {elapsed * 1000:.0f} ms"
