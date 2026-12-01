"""B30-B35: deleting keeps or deletes linked records as the intent says, in one transaction."""

import pytest
from sqlalchemy import func, select

from app.db import activities, contacts, deals, organizations
from app.services import delete_service


@pytest.fixture
def linked(client, build):
    organization = build.organization(name="Acme Ltd")
    jane = build.contact(first_name="Jane", organization_id=organization["id"])
    omar = build.contact(first_name="Omar", organization_id=organization["id"])
    deal = build.deal(organization["id"], name="Acme renewal", main_contact_id=jane["id"])
    other_deal = build.deal(organization["id"], name="Acme pilot", main_contact_id=jane["id"])
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})  # logs a stage change
    build.activity(contact_id=jane["id"])
    build.activity(contact_id=jane["id"], type="call")
    build.activity(deal_id=deal["id"])
    return {"organization": organization, "jane": jane, "omar": omar, "deal": deal, "other_deal": other_deal}


def test_deleting_an_organization_keeps_contacts_and_deals(client, linked):
    """B30 (R15)."""
    organization_id = linked["organization"]["id"]
    assert client.delete(f"/api/organizations/{organization_id}").status_code == 204
    assert client.get(f"/api/organizations/{organization_id}").status_code == 404
    assert client.get(f"/api/contacts/{linked['jane']['id']}").json()["organization_id"] is None
    assert client.get(f"/api/contacts/{linked['omar']['id']}").json()["organization_id"] is None
    deal = client.get(f"/api/deals/{linked['deal']['id']}").json()
    assert deal["organization_id"] is None and deal["organization_name"] is None
    assert len(client.get(f"/api/deals/{linked['deal']['id']}/timeline").json()) == 2


def test_deleting_a_contact_keeps_deals_and_deletes_their_activities(client, linked):
    """B31 (R15)."""
    jane_id = linked["jane"]["id"]
    assert client.delete(f"/api/contacts/{jane_id}").status_code == 204
    for key in ("deal", "other_deal"):
        deal = client.get(f"/api/deals/{linked[key]['id']}").json()
        assert deal["main_contact_id"] is None and deal["main_contact_name"] is None
    # The deal's own activities stay; the contact's are gone.
    assert len(client.get(f"/api/deals/{linked['deal']['id']}/timeline").json()) == 2
    engine = client.app.state.engine
    with engine.connect() as connection:
        remaining = connection.execute(
            select(func.count()).select_from(activities).where(activities.c.contact_id == jane_id)
        ).scalar_one()
    assert remaining == 0


def test_deleting_a_deal_deletes_its_activities(client, linked):
    """B32 (R15)."""
    deal_id = linked["deal"]["id"]
    assert client.delete(f"/api/deals/{deal_id}").status_code == 204
    with client.app.state.engine.connect() as connection:
        remaining = connection.execute(
            select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
        ).scalar_one()
    assert remaining == 0
    assert len(client.get(f"/api/contacts/{linked['jane']['id']}/timeline").json()) == 2


def test_delete_impact_counts(client, linked):
    """B33 (R15)."""
    assert client.get(f"/api/organizations/{linked['organization']['id']}/delete-impact").json() == {
        "name": "Acme Ltd",
        "contact_count": 2,
        "deal_count": 2,
    }
    assert client.get(f"/api/contacts/{linked['jane']['id']}/delete-impact").json() == {
        "name": "Jane Smith",
        "deal_count": 2,
        "activity_count": 2,
    }
    assert client.get(f"/api/deals/{linked['deal']['id']}/delete-impact").json() == {
        "name": "Acme renewal",
        "activity_count": 2,
    }
    assert client.get("/api/deals/999/delete-impact").status_code == 404


def test_failure_partway_leaves_nothing_changed(client, linked, monkeypatch):
    """B34 (R16): the contact's deals are unlinked first; if deleting the activities then fails, it all rolls back."""

    def failing_delete_contact(connection, contact_id):
        connection.execute(deals.update().where(deals.c.main_contact_id == contact_id).values(main_contact_id=None))
        raise RuntimeError("disk full")

    monkeypatch.setattr(delete_service, "delete_contact", failing_delete_contact)
    from fastapi.testclient import TestClient

    with TestClient(client.app, raise_server_exceptions=False) as failing_client:
        response = failing_client.delete(f"/api/contacts/{linked['jane']['id']}")
    assert response.status_code == 500

    deal = client.get(f"/api/deals/{linked['deal']['id']}").json()
    assert deal["main_contact_id"] == linked["jane"]["id"]
    with client.app.state.engine.connect() as connection:
        assert connection.execute(select(func.count()).select_from(contacts)).scalar_one() == 2
        assert connection.execute(select(func.count()).select_from(organizations)).scalar_one() == 1


def test_deal_without_organization_can_be_read_but_not_saved_without_one(client, linked, build):
    """B35 (R15)."""
    client.delete(f"/api/organizations/{linked['organization']['id']}")
    deal_id = linked["deal"]["id"]
    assert client.get(f"/api/deals/{deal_id}").status_code == 200
    response = client.patch(f"/api/deals/{deal_id}", json={"name": "Renamed"})
    assert response.status_code == 422
    assert response.json()["detail"] == [{"field": "organization_id", "message": "Choose an organization"}]
    new_organization = build.organization(name="New Home Ltd")
    response = client.patch(f"/api/deals/{deal_id}", json={"name": "Renamed", "organization_id": new_organization["id"]})
    assert response.status_code == 200
    assert response.json()["organization_name"] == "New Home Ltd"
