"""Entry point for `npm run seed`: resets the database to the sample data.

Usage: uv run python backend/seed.py [--large]
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.seed.cli import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
