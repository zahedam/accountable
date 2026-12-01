"""FastAPI application. Run with: uv run uvicorn app.main:app --app-dir backend"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from app.config import get_db_path
from app.db import create_db_engine, init_db
from app.errors import register_error_handlers


def prepare_database(db_path: Path):
    """Create the database, and fill it with sample data if the file is new (R2)."""
    is_new_file = not db_path.exists()
    engine = create_db_engine(db_path)
    init_db(engine)
    if is_new_file:
        from app.seed.sample_data import load_sample_data

        with engine.begin() as connection:
            load_sample_data(connection)
    return engine


def create_app(db_path: Path | None = None) -> FastAPI:
    resolved_path = db_path or get_db_path()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        application.state.engine = prepare_database(resolved_path)
        yield
        application.state.engine.dispose()

    application = FastAPI(title="Accountable", lifespan=lifespan)
    register_error_handlers(application)

    @application.get("/api/health")
    def health() -> dict:
        return {"status": "ok"}

    from app.routers import activities, contacts, dashboard, deals, organizations, pipeline

    for router_module in (organizations, contacts, deals, activities, pipeline, dashboard):
        application.include_router(router_module.router)

    return application


app = create_app()
