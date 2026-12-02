"""Database engine and table definitions (SQLAlchemy Core, SQLite)."""

from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Engine,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
)

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("website", String(500)),
    Column("industry", String(100)),
    Column("notes", Text),
    Column("created_at", String(19), nullable=False),
    Column("updated_at", String(19), nullable=False),
    Index("ix_organizations_name", "name"),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("first_name", String(100), nullable=False),
    Column("last_name", String(100)),
    Column("email", String(200)),
    Column("phone", String(50)),
    Column("job_title", String(200)),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("status", String(20), nullable=False, default="lead"),
    Column("created_at", String(19), nullable=False),
    Column("updated_at", String(19), nullable=False),
    Index("ix_contacts_organization_id", "organization_id"),
    Index("ix_contacts_status", "status"),
    Index("ix_contacts_last_name", "last_name"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    # Nullable only so deleting an organization can blank it; the API requires it on create and edit.
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("main_contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("stage", String(20), nullable=False),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", String(10), nullable=False),
    Column("position", Float, nullable=False),
    Column("created_at", String(19), nullable=False),
    Column("updated_at", String(19), nullable=False),
    Index("ix_deals_stage_position", "stage", "position"),
    Index("ix_deals_organization_id", "organization_id"),
    Index("ix_deals_main_contact_id", "main_contact_id"),
    Index("ix_deals_close_date", "close_date"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String(20), nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE")),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE")),
    Column("description", Text, nullable=False),
    Column("occurred_at", String(19), nullable=False),
    Column("follow_up_date", String(10)),
    Column("done", Boolean, nullable=False, default=False),
    Column("created_at", String(19), nullable=False),
    Column("updated_at", String(19), nullable=False),
    CheckConstraint(
        "(contact_id IS NULL) <> (deal_id IS NULL)",
        name="ck_activities_one_parent",
    ),
    Index("ix_activities_contact_id", "contact_id"),
    Index("ix_activities_deal_id", "deal_id"),
    Index("ix_activities_done_follow_up", "done", "follow_up_date"),
    Index("ix_activities_occurred_at", "occurred_at"),
)

ALL_TABLES = (activities, deals, contacts, organizations)

# Column names as plain strings. SQLAlchemy's own name objects are slow to serialize in responses.
DEAL_COLUMNS = tuple(str(name) for name in deals.c.keys())
ACTIVITY_COLUMNS = tuple(str(name) for name in activities.c.keys())


def create_db_engine(db_path: Path) -> Engine:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{db_path.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 15},
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=15000")
        cursor.close()

    return engine


def init_db(engine: Engine) -> None:
    metadata.create_all(engine)


def delete_all_rows(connection) -> None:
    """Empty every table, children first. Used by the seed command."""
    for table in ALL_TABLES:
        connection.execute(table.delete())
