"""`npm run seed`: empties the database and reloads the sample data (R3).

Rows are deleted rather than the file, so it works while the app is running.
`--large` loads the performance dataset instead (R71).
"""

import argparse

from app.config import get_db_path
from app.db import create_db_engine, delete_all_rows, init_db


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Reset Accountable's data to the sample data.")
    parser.add_argument("--large", action="store_true", help="load the large dataset for performance testing")
    arguments = parser.parse_args(argv)

    db_path = get_db_path()
    engine = create_db_engine(db_path)
    init_db(engine)
    with engine.begin() as connection:
        delete_all_rows(connection)
        if arguments.large:
            from app.seed.large_data import load_large_data

            counts = load_large_data(connection)
        else:
            from app.seed.sample_data import load_sample_data

            counts = load_sample_data(connection)
    engine.dispose()

    summary = ", ".join(f"{count} {name}" for name, count in (counts or {}).items())
    print(f"Reset {db_path} to the {'large' if arguments.large else 'sample'} data. {summary}".strip())
    return 0
