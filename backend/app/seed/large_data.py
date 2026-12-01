"""Large dataset for performance checks (R71): 500 organizations, 5,000 each of contacts, deals, activities."""

import random
from datetime import timedelta

from faker import Faker
from sqlalchemy import Connection

from app import clock
from app.domain import CONTACT_STATUSES, STAGE_PROBABILITY, STAGES, USER_ACTIVITY_TYPES
from app.seed.sample_data import ORGANIZATIONS, PRODUCTS_BY_INDUSTRY, TEMPLATES, insert_rows

RANDOM_SEED = 71
ORGANIZATION_COUNT = 500
RECORD_COUNT = 5_000


def build_large_data(count: int = RECORD_COUNT, organization_count: int = ORGANIZATION_COUNT) -> dict[str, list[dict]]:
    generator = random.Random(RANDOM_SEED)
    fake = Faker("en_US")
    fake.seed_instance(RANDOM_SEED)
    today = clock.today()
    timestamp = clock.now_iso()
    industries = sorted(PRODUCTS_BY_INDUSTRY)

    organization_rows = []
    for index in range(1, organization_count + 1):
        base_name, _, industry = ORGANIZATIONS[(index - 1) % len(ORGANIZATIONS)]
        name = f"{fake.company()} {base_name.split()[0]}"
        organization_rows.append(
            {
                "id": index,
                "name": name,
                "website": f"example{index}.com",
                "industry": industries[index % len(industries)] if index % 7 else industry,
                "notes": None,
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )

    contact_rows = []
    for index in range(1, count + 1):
        first_name, last_name = fake.first_name(), fake.last_name()
        contact_rows.append(
            {
                "id": index,
                "first_name": first_name,
                "last_name": last_name,
                "email": f"{first_name.lower()}.{last_name.lower()}{index}@example.com",
                "phone": f"(555) 01{index % 100:02d}-{index:04d}"[:16],
                "job_title": generator.choice(["CFO", "COO", "IT Director", "Buyer", "Office Manager"]),
                "organization_id": generator.randint(1, organization_count) if index % 10 else None,
                "status": generator.choice(CONTACT_STATUSES),
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )

    deal_rows = []
    positions = {stage: 0.0 for stage in STAGES}
    for index in range(1, count + 1):
        stage = generator.choice(STAGES)
        positions[stage] += 1
        organization_id = generator.randint(1, organization_count)
        industry = organization_rows[organization_id - 1]["industry"]
        offset = generator.randint(-365, -1) if stage in ("Won", "Lost") else generator.randint(-30, 150)
        deal_rows.append(
            {
                "id": index,
                "name": f"{organization_rows[organization_id - 1]['name']} - {generator.choice(PRODUCTS_BY_INDUSTRY[industry])}",
                "organization_id": organization_id,
                "main_contact_id": generator.randint(1, count) if index % 8 else None,
                "stage": stage,
                "value_cents": generator.randint(20, 2_500) * 10_000,
                "probability": STAGE_PROBABILITY[stage],
                "close_date": (today + timedelta(days=offset)).isoformat(),
                "position": positions[stage],
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )

    activity_rows = []
    for index in range(1, count + 1):
        activity_type = generator.choice(USER_ACTIVITY_TYPES)
        on_deal = index % 2 == 0
        follow_up = today + timedelta(days=generator.randint(-20, 20)) if index % 6 == 0 else None
        activity_rows.append(
            {
                "id": index,
                "type": activity_type,
                "contact_id": None if on_deal else generator.randint(1, count),
                "deal_id": generator.randint(1, count) if on_deal else None,
                "description": generator.choice(TEMPLATES[activity_type]),
                "occurred_at": (clock.now() - timedelta(minutes=generator.randint(10, 260_000))).isoformat(timespec="seconds"),
                "follow_up_date": follow_up.isoformat() if follow_up else None,
                "done": generator.random() < 0.3,
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )

    return {
        "organizations": organization_rows,
        "contacts": contact_rows,
        "deals": deal_rows,
        "activities": activity_rows,
    }


def load_large_data(connection: Connection) -> dict[str, int]:
    return insert_rows(connection, build_large_data())
