"""B10-B15: creating and validating records, and saving for good."""

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def _field_errors(response) -> dict[str, str]:
    assert response.status_code == 422, response.text
    return {error["field"]: error["message"] for error in response.json()["detail"]}


def test_valid_records_save_and_missing_fields_give_messages(client, build):
    """B10 (Records)."""
    organization = build.organization(name="Acme Ltd", website="acme.com", industry="Software")
    assert organization["name"] == "Acme Ltd"
    contact = build.contact(organization_id=organization["id"], email="jane@acme.com")
    assert contact["status"] == "lead"
    assert contact["organization_name"] == "Acme Ltd"
    deal = build.deal(organization["id"], main_contact_id=contact["id"])
    assert deal["stage"] == "New" and deal["probability"] == 10
    activity = build.activity(contact_id=contact["id"])
    assert activity["type"] == "note" and activity["done"] is False

    assert _field_errors(client.post("/api/organizations", json={"name": "  "})) == {
        "name": "Enter an organization name"
    }
    assert _field_errors(client.post("/api/contacts", json={})) == {"first_name": "Enter a first name"}
    assert _field_errors(client.post("/api/deals", json={"organization_id": organization["id"]}))["name"] == (
        "Enter a deal name"
    )
    assert _field_errors(client.post("/api/activities", json={"contact_id": contact["id"]})) == {
        "description": "Enter a description"
    }


def test_deal_needs_an_organization_on_create_and_edit(client, build):
    """B11 (Records, R15)."""
    organization = build.organization()
    payload = {"name": "No org deal", "value_cents": 100, "close_date": "2026-12-01"}
    assert _field_errors(client.post("/api/deals", json=payload)) == {"organization_id": "Choose an organization"}
    deal = build.deal(organization["id"])
    response = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": None})
    assert _field_errors(response) == {"organization_id": "Choose an organization"}
    response = client.post("/api/deals", json={**payload, "organization_id": 9999})
    assert _field_errors(response) == {"organization_id": "Choose an organization from the list"}


def test_field_rules(client, build):
    """B12 (Records)."""
    organization = build.organization()
    assert build.contact(email=None)["email"] is None
    assert build.contact(email="")["email"] is None
    assert "email" in _field_errors(client.post("/api/contacts", json={"first_name": "A", "email": "not-an-email"}))

    base = {"name": "Deal", "organization_id": organization["id"], "close_date": "2026-12-01"}
    assert _field_errors(client.post("/api/deals", json={**base, "value_cents": -1})) == {
        "value_cents": "Enter a value of $0 or more"
    }
    assert build.deal(organization["id"], value_cents=0)["value_cents"] == 0
    for probability in (-1, 101):
        response = client.post("/api/deals", json={**base, "value_cents": 100, "probability": probability})
        assert _field_errors(response) == {"probability": "Enter a probability from 0 to 100"}
    assert _field_errors(client.post("/api/deals", json={**base, "value_cents": 100, "stage": "Done"})) == {
        "stage": "Choose one of the options"
    }
    long_name = "x" * 201
    assert "name" in _field_errors(client.post("/api/organizations", json={"name": long_name}))


def test_activity_links_to_exactly_one_record(client, build):
    """B13."""
    organization = build.organization()
    contact = build.contact()
    deal = build.deal(organization["id"])
    neither = client.post("/api/activities", json={"type": "note", "description": "x"})
    both = client.post(
        "/api/activities", json={"type": "note", "description": "x", "contact_id": contact["id"], "deal_id": deal["id"]}
    )
    assert "contact_id" in _field_errors(neither)
    assert "contact_id" in _field_errors(both)
    assert build.activity(deal_id=deal["id"], type="call")["deal_id"] == deal["id"]


def test_stage_change_activities_are_locked(client, build):
    """B14 (concern 7)."""
    organization = build.organization()
    deal = build.deal(organization["id"])
    response = client.post("/api/activities", json={"type": "stage_change", "description": "x", "deal_id": deal["id"]})
    assert response.status_code == 403

    client.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})
    entry = client.get(f"/api/deals/{deal['id']}/timeline").json()[0]
    assert entry["type"] == "stage_change" and entry["editable"] is False
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "edited"}).status_code == 403
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 403
    note = build.activity(deal_id=deal["id"])
    assert client.patch(f"/api/activities/{note['id']}", json={"type": "stage_change"}).status_code == 403


def test_changes_survive_a_restart(db_path: Path):
    """B15 (R4)."""
    with TestClient(create_app(db_path)) as client:
        created = client.post("/api/organizations", json={"name": "Persistent Ltd"}).json()
        client.patch(f"/api/organizations/{created['id']}", json={"industry": "Retail"})
    with TestClient(create_app(db_path)) as client:
        reloaded = client.get(f"/api/organizations/{created['id']}").json()
    assert reloaded["name"] == "Persistent Ltd"
    assert reloaded["industry"] == "Retail"


def test_activity_edit_and_follow_up_done(client, build):
    """Activities can be edited, marked done and deleted (R40, R42)."""
    contact = build.contact()
    activity = build.activity(contact_id=contact["id"], follow_up_date="2026-11-20")
    updated = client.patch(
        f"/api/activities/{activity['id']}", json={"description": "Changed", "type": "email", "done": True}
    ).json()
    assert updated["description"] == "Changed" and updated["type"] == "email" and updated["done"] is True
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}/timeline").json() == []


def test_missing_records_return_404(client):
    for path in ("/api/organizations/999", "/api/contacts/999", "/api/deals/999", "/api/deals/999/timeline"):
        assert client.get(path).status_code == 404
