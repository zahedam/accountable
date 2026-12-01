"""Sample data (R70): the same data on every reset, with dates relative to today.

40 organizations in 8 industries, 150 contacts, 120 deals at every stage and about 400 activities,
including the stage-change history of every deal and follow-ups that are overdue, due today and upcoming.
"""

import random
from datetime import date, datetime, time, timedelta

from faker import Faker
from sqlalchemy import Connection

from app import clock
from app.db import activities, contacts, deals, organizations
from app.domain import CUSTOMER, OPEN_STAGES, STAGE_CHANGE, STAGE_PROBABILITY, STAGES, stage_change_description

RANDOM_SEED = 20261201
TOTAL_ACTIVITIES = 400

# (name, domain, industry)
ORGANIZATIONS = [
    ("Ledgerwise", "ledgerwise.com", "Software"),
    ("Orbit Freight", "orbitfreight.com", "Logistics"),
    ("Halcyon Health", "halcyonhealth.org", "Healthcare"),
    ("Cobalt Manufacturing", "cobaltmfg.com", "Manufacturing"),
    ("Brightline Retail", "brightlineretail.com", "Retail"),
    ("Juniper Bank", "juniperbank.com", "Finance"),
    ("Fieldstone Schools", "fieldstoneschools.org", "Education"),
    ("Harbor & Pine Hotels", "harborpine.com", "Hospitality"),
    ("Vela Analytics", "vela-analytics.io", "Software"),
    ("Northwind Logistics", "northwindlogistics.com", "Logistics"),
    ("Aster Clinics", "asterclinics.com", "Healthcare"),
    ("Kestrel Foods", "kestrelfoods.com", "Manufacturing"),
    ("Granite Supply", "granitesupply.com", "Retail"),
    ("Summit Credit Union", "summitcu.org", "Finance"),
    ("Quill Press", "quillpress.co", "Education"),
    ("Pioneer Hotels", "pioneerhotels.com", "Hospitality"),
    ("Meridian Tools", "meridiantools.com", "Software"),
    ("Coastal Freightways", "coastalfreightways.com", "Logistics"),
    ("Coastal Dental", "coastaldental.com", "Healthcare"),
    ("Ironbridge Fabrication", "ironbridgefab.com", "Manufacturing"),
    ("Willow & Co", "willowandco.com", "Retail"),
    ("Beacon Capital", "beaconcapital.com", "Finance"),
    ("Lakeside College", "lakeside.edu", "Education"),
    ("Saltmarsh Inns", "saltmarshinns.com", "Hospitality"),
    ("Tidewater Systems", "tidewatersys.com", "Software"),
    ("Redline Couriers", "redlinecouriers.com", "Logistics"),
    ("Evergreen Care", "evergreencare.org", "Healthcare"),
    ("Pinnacle Plastics", "pinnacleplastics.com", "Manufacturing"),
    ("Market Street Goods", "marketstreetgoods.com", "Retail"),
    ("Ledger Point Insurance", "ledgerpoint.com", "Finance"),
    ("Northgate Academy", "northgateacademy.org", "Education"),
    ("Copper Kettle Restaurants", "copperkettle.com", "Hospitality"),
    ("Brightwave Labs", "brightwavelabs.io", "Software"),
    ("Atlas Warehousing", "atlaswarehousing.com", "Logistics"),
    ("Riverbend Pharmacy", "riverbendrx.com", "Healthcare"),
    ("Steelhead Motors", "steelheadmotors.com", "Manufacturing"),
    ("Oak & Ember Home", "oakandember.com", "Retail"),
    ("Clearwater Payments", "clearwaterpay.com", "Finance"),
    ("Brookfield Learning", "brookfieldlearning.com", "Education"),
    ("Silver Fern Resorts", "silverfernresorts.com", "Hospitality"),
]

PRODUCTS_BY_INDUSTRY = {
    "Software": ["Payroll add-on", "AP automation", "40 seat licence", "ERP connector", "Data platform", "SSO rollout"],
    "Logistics": ["Tracking API", "Renewal 2027", "Route planning", "Fleet telematics", "Warehouse scanners"],
    "Healthcare": ["EHR integration", "Scheduling", "Patient portal", "Billing module", "Telehealth pilot"],
    "Manufacturing": ["MES phase 2", "Quality module", "Plant sensors", "Supplier portal", "Maintenance plan"],
    "Retail": ["POS rollout", "EDI setup", "Loyalty program", "Inventory sync", "Store tablets"],
    "Finance": ["KYC review", "Portal", "Risk dashboard", "Audit trail", "Card platform"],
    "Education": ["LMS licences", "CMS migration", "Student records", "Campus wifi", "Exam proctoring"],
    "Hospitality": ["Guest wifi", "Booking engine", "Channel manager", "Kitchen display", "Housekeeping app"],
}

JOB_TITLES = [
    "Head of Operations", "CFO", "IT Director", "Procurement Manager", "VP Sales", "Office Manager",
    "Operations Lead", "CTO", "Finance Director", "Head of Customer Success", "General Manager",
    "Purchasing Lead", "Practice Manager", "Product Manager", "COO", "Systems Administrator",
]

NOTE_TEMPLATES = [
    "Budget confirmed for Q1, needs CFO sign-off",
    "Prefers a phased rollout starting with one site",
    "Asked about integration with their current system",
    "Competitor quote came in lower; value story matters",
    "Decision expected after their board meeting",
    "Legal reviewing the MSA redlines",
    "Champion is keen, finance is cautious",
]
CALL_TEMPLATES = [
    "Discovery call with ops lead",
    "Agreed a pilot for two sites",
    "Walked through pricing options",
    "Call back about renewal terms",
    "Demo for the finance team",
    "Check-in on rollout progress",
    "Discussed timeline and next steps",
]
EMAIL_TEMPLATES = [
    "Sent proposal and timeline",
    "Sent revised pricing",
    "Shared case study and references",
    "Follow up on security questionnaire",
    "Sent contract for signature",
    "Shared onboarding plan",
    "Sent meeting notes",
]
TEMPLATES = {"note": NOTE_TEMPLATES, "call": CALL_TEMPLATES, "email": EMAIL_TEMPLATES}

# How many deals end up at each stage, and how many open deals are already late.
STAGE_COUNTS = {"New": 22, "Qualified": 20, "Proposal": 18, "Negotiation": 18, "Won": 30, "Lost": 12}
LATE_DEAL_COUNT = 7
# Won deals per month, oldest month first (12 months ending this month), rising for a believable trend.
WON_PER_MONTH = [1, 1, 2, 2, 2, 3, 2, 3, 3, 4, 4, 3]


def _iso(moment: datetime) -> str:
    return moment.replace(microsecond=0).isoformat(timespec="seconds")


def _at(day: date, generator: random.Random) -> datetime:
    return datetime.combine(day, time(hour=generator.randint(8, 17), minute=generator.choice([0, 10, 15, 20, 30, 40, 45])))


def _month_offset(day: date, months_back: int) -> date:
    year, month = day.year, day.month - months_back
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def _value_cents(generator: random.Random) -> int:
    # Mostly mid-sized deals, a few large ones; $2,000 to $250,000 in steps of $100.
    dollars = int(min(250_000, max(2_000, generator.lognormvariate(10.4, 0.8))))
    return (dollars // 100) * 100 * 100


def _won_value_cents(close_date: date, today: date, generator: random.Random) -> int:
    """Won deals grow a little month by month, so the revenue chart shows a believable upward trend."""
    month_index = (close_date.year * 12 + close_date.month) - (today.year * 12 + today.month) + 11
    dollars = generator.randint(30_000, 75_000) * (0.75 + 0.05 * month_index)
    return int(dollars // 100) * 100 * 100


def build_sample_data(today: date, now: datetime) -> dict[str, list[dict]]:
    generator = random.Random(RANDOM_SEED)
    fake = Faker("en_US")
    fake.seed_instance(RANDOM_SEED)
    timestamp = _iso(now)

    organization_rows = [
        {
            "id": index,
            "name": name,
            "website": domain,
            "industry": industry,
            "notes": None,
            "created_at": timestamp,
            "updated_at": timestamp,
        }
        for index, (name, domain, industry) in enumerate(ORGANIZATIONS, start=1)
    ]
    domains = {row["id"]: ORGANIZATIONS[row["id"] - 1][1] for row in organization_rows}

    # Contacts: 150, about half leads, a quarter qualified, a quarter customers; 15 with no organization.
    statuses = ["lead"] * 75 + ["qualified"] * 38 + ["customer"] * 37
    generator.shuffle(statuses)
    contact_rows = []
    for index in range(1, 151):
        first_name = fake.first_name()
        last_name = fake.last_name()
        organization_id = None if index > 135 else (index - 1) % 40 + 1
        domain = domains[organization_id] if organization_id else generator.choice(["gmail.com", "outlook.com", "proton.me"])
        contact_rows.append(
            {
                "id": index,
                "first_name": first_name,
                "last_name": last_name,
                "email": f"{first_name.lower()}.{last_name.lower()}@{domain}".replace("'", ""),
                "phone": f"({generator.randint(201, 989)}) 555-{generator.randint(1000, 9999)}",
                "job_title": generator.choice(JOB_TITLES) if organization_id else None,
                "organization_id": organization_id,
                "status": statuses[index - 1],
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )
    contacts_by_organization: dict[int, list[dict]] = {}
    for contact in contact_rows:
        if contact["organization_id"]:
            contacts_by_organization.setdefault(contact["organization_id"], []).append(contact)

    # Close dates per stage.
    won_close_dates = []
    for months_back, count in zip(range(11, -1, -1), WON_PER_MONTH, strict=True):
        start = _month_offset(today, months_back)
        last_day = today if months_back == 0 else (_month_offset(today, months_back - 1) - timedelta(days=1))
        span = max((last_day - start).days, 0)
        won_close_dates += [start + timedelta(days=generator.randint(0, span)) for _ in range(count)]
    lost_close_dates = [today - timedelta(days=generator.randint(3, 350)) for _ in range(STAGE_COUNTS["Lost"])]
    lost_close_dates[:2] = [today - timedelta(days=generator.randint(1, max(today.day - 1, 1))) for _ in range(2)]

    stage_list = [stage for stage in STAGES for _ in range(STAGE_COUNTS[stage])]
    open_indexes = [index for index, stage in enumerate(stage_list) if stage in OPEN_STAGES]
    late_indexes = set(generator.sample(open_indexes, LATE_DEAL_COUNT))
    hand_set_probability_indexes = set(generator.sample([i for i in open_indexes if stage_list[i] != "New"], 3))

    deal_rows = []
    won_iter = iter(sorted(won_close_dates))
    lost_iter = iter(sorted(lost_close_dates))
    used_names: set[str] = set()
    for index, stage in enumerate(stage_list):
        organization_id = generator.randint(1, 40)
        organization_name, _, industry = ORGANIZATIONS[organization_id - 1]
        product = generator.choice(PRODUCTS_BY_INDUSTRY[industry])
        name = f"{organization_name} - {product}"
        suffix = 2
        while name in used_names:
            name = f"{organization_name} - {product} {suffix}"
            suffix += 1
        used_names.add(name)

        if stage == "Won":
            close_date = next(won_iter)
        elif stage == "Lost":
            close_date = next(lost_iter)
        elif index in late_indexes:
            close_date = today - timedelta(days=generator.randint(2, 40))
        else:
            close_date = today + timedelta(days=generator.randint(3, 120))

        candidates = contacts_by_organization.get(organization_id, [])
        if stage == "Won":
            customers = [contact for contact in candidates if contact["status"] == CUSTOMER]
            candidates = customers or candidates
        main_contact = generator.choice(candidates) if candidates and generator.random() > 0.05 else None
        if stage == "Won" and main_contact is not None:
            main_contact["status"] = CUSTOMER

        probability = STAGE_PROBABILITY[stage]
        if index in hand_set_probability_indexes:
            probability = max(5, min(95, probability + generator.choice([-10, 5, 10])))

        deal_rows.append(
            {
                "id": index + 1,
                "name": name,
                "organization_id": organization_id,
                "main_contact_id": main_contact["id"] if main_contact else None,
                "stage": stage,
                "value_cents": _won_value_cents(close_date, today, generator) if stage == "Won" else _value_cents(generator),
                "probability": probability,
                "close_date": close_date.isoformat(),
                "position": 0.0,
                "created_at": timestamp,
                "updated_at": timestamp,
            }
        )

    # Card order: by close date within each column.
    for stage in STAGES:
        column = sorted((row for row in deal_rows if row["stage"] == stage), key=lambda row: (row["close_date"], row["id"]))
        for position, row in enumerate(column, start=1):
            row["position"] = float(position)

    activity_rows: list[dict] = []

    def add_activity(**fields) -> None:
        activity_rows.append(
            {
                "id": len(activity_rows) + 1,
                "contact_id": None,
                "deal_id": None,
                "follow_up_date": None,
                "done": False,
                "created_at": timestamp,
                "updated_at": timestamp,
                **fields,
            }
        )

    # Stage-change history matching each deal's stage.
    for deal in deal_rows:
        stage = deal["stage"]
        if stage == "Won":
            path = ["New", "Qualified", "Proposal", "Negotiation", "Won"]
            last_change = min(date.fromisoformat(deal["close_date"]), today)
        elif stage == "Lost":
            lost_from = generator.choice(["Qualified", "Proposal", "Negotiation"])
            path = list(OPEN_STAGES[: OPEN_STAGES.index(lost_from) + 1]) + ["Lost"]
            last_change = min(date.fromisoformat(deal["close_date"]), today)
        else:
            path = list(OPEN_STAGES[: OPEN_STAGES.index(stage) + 1])
            last_change = today - timedelta(days=generator.randint(0, 25))
        moves = list(zip(path, path[1:]))
        # Work backwards from the last change so each move is strictly later than the one before.
        moments: list[datetime] = []
        moment = min(_at(last_change, generator), now - timedelta(minutes=generator.randint(30, 600)))
        for _ in moves:
            moments.append(moment)
            moment = moment - timedelta(days=generator.randint(5, 20), minutes=generator.randint(0, 240))
        for (old_stage, new_stage), moment in zip(moves, reversed(moments), strict=True):
            add_activity(
                type=STAGE_CHANGE,
                deal_id=deal["id"],
                description=stage_change_description(old_stage, new_stage),
                occurred_at=_iso(moment),
            )

    # Notes, calls and emails over the past 6 months, half on contacts and half on deals.
    def regular_activity(follow_up: date | None = None, done: bool = False, max_days_back: int = 180) -> None:
        activity_type = generator.choice(["note", "call", "call", "email", "email"])
        day = today - timedelta(days=generator.randint(0, max_days_back))
        if follow_up is not None and day >= follow_up:
            day = follow_up - timedelta(days=generator.randint(1, 5))
        moment = _at(day, generator)
        if moment > now:
            moment = now - timedelta(minutes=generator.randint(5, 300))
        on_deal = generator.random() < 0.5
        link = (
            {"deal_id": generator.choice(deal_rows)["id"]}
            if on_deal
            else {"contact_id": generator.choice(contact_rows)["id"]}
        )
        add_activity(
            type=activity_type,
            description=generator.choice(TEMPLATES[activity_type]),
            occurred_at=_iso(moment),
            follow_up_date=follow_up.isoformat() if follow_up else None,
            done=done,
            **link,
        )

    for _ in range(10):  # overdue
        regular_activity(follow_up=today - timedelta(days=generator.randint(1, 20)), max_days_back=30)
    for _ in range(3):  # due today
        regular_activity(follow_up=today, max_days_back=10)
    for _ in range(10):  # upcoming, next 7 days
        regular_activity(follow_up=today + timedelta(days=generator.randint(1, 7)), max_days_back=10)
    for _ in range(6):  # later than a week
        regular_activity(follow_up=today + timedelta(days=generator.randint(10, 40)), max_days_back=10)
    for _ in range(15):  # done
        regular_activity(follow_up=today - timedelta(days=generator.randint(1, 60)), done=True, max_days_back=90)
    while len(activity_rows) < TOTAL_ACTIVITIES:
        regular_activity()

    # Recent activity looks alive: a couple of entries from this morning and yesterday.
    for row, minutes_ago in zip(activity_rows[-2:], (75, 60 * 20), strict=True):
        row["occurred_at"] = _iso(now - timedelta(minutes=minutes_ago))
        row["follow_up_date"] = None

    return {
        "organizations": organization_rows,
        "contacts": contact_rows,
        "deals": deal_rows,
        "activities": activity_rows,
    }


def insert_rows(connection: Connection, data: dict[str, list[dict]]) -> dict[str, int]:
    for table in (organizations, contacts, deals, activities):
        rows = data[table.name]
        if rows:
            connection.execute(table.insert(), rows)
    return {name: len(rows) for name, rows in data.items()}


def load_sample_data(connection: Connection) -> dict[str, int]:
    return insert_rows(connection, build_sample_data(clock.today(), clock.now()))
