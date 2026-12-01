"""Where the database lives. Tests point ACCOUNTABLE_DB_PATH at their own file."""

import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = REPO_ROOT / "data" / "accountable.db"
DB_PATH_ENV_VAR = "ACCOUNTABLE_DB_PATH"


def get_db_path() -> Path:
    configured = os.environ.get(DB_PATH_ENV_VAR)
    path = Path(configured) if configured else DEFAULT_DB_PATH
    return path.resolve()


def is_owner_database(path: Path) -> bool:
    """True when the path is the owner's real database, which tests must never touch."""
    return path.resolve() == DEFAULT_DB_PATH.resolve()
