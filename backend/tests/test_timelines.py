"""B48-B50: deal and contact timelines."""


def test_deal_timeline_newest_first_with_stage_changes(client, build):
    """B48 (R33)."""
    organization = build.organization()
    deal = build.deal(organization["id"])
    build.activity(deal_id=deal["id"], description="Old note", occurred_at="2026-10-01T09:00:00")
    build.activity(deal_id=deal["id"], description="Newer call", type="call", occurred_at="2026-11-10T09:00:00")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "Qualified"})  # dated now: 2026-11-18
    descriptions = [entry["description"] for entry in client.get(f"/api/deals/{deal['id']}/timeline").json()]
    assert descriptions == ["Moved from New to Qualified", "Newer call", "Old note"]


def test_contact_timeline_includes_deals_they_lead(client, build):
    """B49 (R33, R41)."""
    organization = build.organization()
    jane = build.contact(first_name="Jane")
    omar = build.contact(first_name="Omar")
    deal = build.deal(organization["id"], name="Acme renewal", main_contact_id=jane["id"])
    build.activity(contact_id=jane["id"], description="On Jane", occurred_at="2026-11-01T09:00:00")
    build.activity(deal_id=deal["id"], description="On the deal", occurred_at="2026-11-05T09:00:00")
    build.activity(contact_id=omar["id"], description="On Omar", occurred_at="2026-11-06T09:00:00")

    jane_timeline = client.get(f"/api/contacts/{jane['id']}/timeline").json()
    assert [entry["description"] for entry in jane_timeline] == ["On the deal", "On Jane"]
    assert jane_timeline[0]["deal_name"] == "Acme renewal"
    assert jane_timeline[0]["deal_id"] == deal["id"]
    assert [entry["description"] for entry in client.get(f"/api/contacts/{omar['id']}/timeline").json()] == [
        "On Omar"
    ]
    # A deal's timeline does not include activities logged on the contact.
    assert [entry["description"] for entry in client.get(f"/api/deals/{deal['id']}/timeline").json()] == [
        "On the deal"
    ]


def test_changing_main_contact_moves_deal_activities(client, build):
    """B50 (concern 8)."""
    organization = build.organization()
    jane = build.contact(first_name="Jane")
    omar = build.contact(first_name="Omar")
    deal = build.deal(organization["id"], main_contact_id=jane["id"])
    build.activity(deal_id=deal["id"], description="On the deal")
    client.patch(f"/api/deals/{deal['id']}", json={"main_contact_id": omar["id"]})
    assert client.get(f"/api/contacts/{jane['id']}/timeline").json() == []
    assert [entry["description"] for entry in client.get(f"/api/contacts/{omar['id']}/timeline").json()] == [
        "On the deal"
    ]
