"""Dashboard: every figure in one response (R60-R63)."""

from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from app.deps import get_connection
from app.services.dashboard_service import build_dashboard

router = APIRouter(prefix="/api")


@router.get("/dashboard")
def get_dashboard(connection: Connection = Depends(get_connection)) -> dict:
    return build_dashboard(connection)
