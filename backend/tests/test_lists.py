"""B16-B21: search, sort, pagination and filters on the server."""

import pytest


@pytest.fixture
def records(build):
    """60 organizations so lists have several pages, plus contacts and deals with known fields."""
    organizations = [build.organization(name=f"Org {index:02d}", industry="Retail") for index in range(1, 59)]
    acme = build.organization(name="Acme Widgets", website="acme-widgets.com", industry="Manufacturing")
    zeta = build.organization(name="zeta Partners", website="zeta.io", industry="Finance")
    jane = build.contact(
        first_name="Jane",
        last_name="Moreau",
        email="jane@acme-widgets.com",
        phone="(555) 010-2030",
        job_title="Procurement Lead",
        organization_id=acme["id"],
        status="qualified",
    )
    omar = build.contact(first_name="Omar", last_name="Diaz", organization_id=zeta["id"], status="customer")
    build.contact(first_name="Lee", last_name="Park", status="lead")
    big = build.deal(acme["id"], name="Acme renewal", value_cents=9_000_000, main_contact_id=jane["id"])
    small = build.deal(zeta["id"], name="Zeta pilot", value_cents=100_000, main_contact_id=omar["id"], stage="Won")
    build.deal(organizations[0]["id"], name="100% uptime_plan", value_cents=500_000, stage="Proposal")
    return {"acme": acme, "zeta": zeta, "jane": jane, "omar": omar, "big": big, "small": small}


def _names(response, key="name") -> list[str]:
    return [item[key] for item in response.json()["items"]]


def test_search_matches_each_field_ignoring_case(client, records):
    """B16 (R22)."""
    organization_cases = {"ACME": "Acme Widgets", "zeta.io": "zeta Partners", "manufact": "Acme Widgets"}
    for query, expected in organization_cases.items():
        assert expected in _names(client.get("/api/organizations", params={"q": query}))

    contact_cases = ["jane moreau", "JANE@ACME", "010-2030", "procurement", "acme widgets"]
    for query in contact_cases:
        assert _names(client.get("/api/contacts", params={"q": query})) == ["Jane Moreau"], query

    deal_cases = {"renewal": "Acme renewal", "zeta partners": "Zeta pilot", "omar diaz": "Zeta pilot"}
    for query, expected in deal_cases.items():
        assert _names(client.get("/api/deals", params={"q": query})) == [expected], query


def test_search_treats_wildcards_literally(client, records):
    """B17 (Risks)."""
    assert _names(client.get("/api/deals", params={"q": "100%"})) == ["100% uptime_plan"]
    assert _names(client.get("/api/deals", params={"q": "_plan"})) == ["100% uptime_plan"]
    assert client.get("/api/deals", params={"q": "%"}).json()["total"] == 1
    assert client.get("/api/organizations", params={"q": "_"}).json()["total"] == 0


@pytest.mark.parametrize(
    ("path", "keys"),
    [
        ("/api/organizations", ["name", "industry", "website", "contact_count", "open_deal_count", "open_pipeline_cents"]),
        ("/api/contacts", ["name", "organization_name", "job_title", "email", "phone", "status"]),
        (
            "/api/deals",
            [
                "name",
                "organization_name",
                "main_contact_name",
                "stage",
                "value_cents",
                "probability",
                "expected_revenue_cents",
                "close_date",
            ],
        ),
    ],
)
def test_every_column_sorts_both_ways(client, records, path, keys):
    """B18 (R21)."""
    from app.domain import STAGES

    def sort_value(item, key):
        value = item[key]
        if key == "stage":
            return STAGES.index(value)
        if isinstance(value, str):
            return value.lower()
        return value

    for key in keys:
        ascending = client.get(path, params={"sort": key, "order": "asc", "page_size": 100}).json()["items"]
        descending = client.get(path, params={"sort": key, "order": "desc", "page_size": 100}).json()["items"]
        values = [sort_value(item, key) for item in ascending if item[key] is not None]
        assert values == sorted(values), f"{path} {key} asc"
        values = [sort_value(item, key) for item in descending if item[key] is not None]
        assert values == sorted(values, reverse=True), f"{path} {key} desc"


def test_pagination_slices_and_never_repeats(client, records):
    """B19 (R21)."""
    first = client.get("/api/organizations", params={"page": 1, "page_size": 25}).json()
    second = client.get("/api/organizations", params={"page": 2, "page_size": 25}).json()
    third = client.get("/api/organizations", params={"page": 3, "page_size": 25}).json()
    assert first["total"] == 60 and first["page"] == 1 and first["page_size"] == 25
    assert len(first["items"]) == 25 and len(second["items"]) == 25 and len(third["items"]) == 10

    # Sorting by industry: 58 rows share "Retail"; the id tie-break keeps pages distinct.
    seen = []
    for page in (1, 2, 3):
        listing = client.get("/api/organizations", params={"sort": "industry", "page": page}).json()
        seen += [item["id"] for item in listing["items"]]
    assert len(seen) == 60 and len(set(seen)) == 60

    assert client.get("/api/organizations", params={"page_size": 7}).json()["page_size"] == 25
    assert len(client.get("/api/organizations", params={"page_size": 50}).json()["items"]) == 50


def test_contact_status_filter_and_counts(client, records):
    """B20 (R23)."""
    listing = client.get("/api/contacts", params={"status": "customer"}).json()
    assert _names_from(listing) == ["Omar Diaz"]
    assert listing["status_counts"] == {"lead": 1, "qualified": 1, "customer": 1, "all": 3}
    searched = client.get("/api/contacts", params={"q": "jane"}).json()
    assert searched["status_counts"] == {"lead": 0, "qualified": 1, "customer": 0, "all": 1}


def _names_from(listing: dict) -> list[str]:
    return [item["name"] for item in listing["items"]]


def test_deal_stage_and_open_filters(client, records):
    """B21 (R24)."""
    assert _names_from(client.get("/api/deals", params={"stage": "Won"}).json()) == ["Zeta pilot"]
    open_names = _names_from(client.get("/api/deals", params={"stage": "open", "sort": "name"}).json())
    assert open_names == ["100% uptime_plan", "Acme renewal"]
    assert client.get("/api/deals").json()["total"] == 3


def test_organization_counts_columns(client, records):
    """Organizations table shows contacts, open deals and open pipeline (Columns)."""
    acme = next(item for item in client.get("/api/organizations", params={"q": "acme"}).json()["items"])
    assert acme["contact_count"] == 1
    assert acme["open_deal_count"] == 1
    assert acme["open_pipeline_cents"] == 9_000_000
    zeta = client.get("/api/organizations", params={"q": "zeta"}).json()["items"][0]
    assert zeta["open_deal_count"] == 0 and zeta["open_pipeline_cents"] == 0
