"""Search, sort and pagination for the table endpoints (R21, R22), all on the server."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from sqlalchemy import Connection, ColumnElement, Select, func, or_, select

PAGE_SIZES = (25, 50, 100)
DEFAULT_PAGE_SIZE = 25


@dataclass
class ListParams:
    q: str | None = None
    sort: str | None = None
    order: str = "asc"
    page: int = 1
    page_size: int = DEFAULT_PAGE_SIZE


def escape_like(text: str) -> str:
    """Make % and _ match themselves (they are wildcards in LIKE)."""
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def search_condition(q: str | None, columns: Sequence[ColumnElement]) -> ColumnElement | None:
    if not q or not q.strip():
        return None
    pattern = f"%{escape_like(q.strip())}%"
    return or_(*(column.ilike(pattern, escape="\\") for column in columns))


def run_list_query(
    connection: Connection,
    query: Select,
    params: ListParams,
    search_columns: Sequence[ColumnElement],
    sort_columns: Mapping[str, Sequence[ColumnElement]],
    default_sort: str,
    id_column: ColumnElement,
) -> tuple[list[dict], int]:
    """Applies search, sort and paging to `query`; returns the page of rows and the total.

    Every sort ends with the id, so rows with equal values keep a stable order across pages.
    """
    condition = search_condition(params.q, search_columns)
    if condition is not None:
        query = query.where(condition)

    total = connection.execute(select(func.count()).select_from(query.order_by(None).subquery())).scalar_one()

    sort_key = params.sort if params.sort in sort_columns else default_sort
    descending = params.order == "desc"
    ordering = [column.desc() if descending else column.asc() for column in sort_columns[sort_key]]
    ordering.append(id_column.desc() if descending else id_column.asc())

    page_size = params.page_size if params.page_size in PAGE_SIZES else DEFAULT_PAGE_SIZE
    page = max(params.page, 1)
    rows = connection.execute(query.order_by(*ordering).limit(page_size).offset((page - 1) * page_size)).mappings()
    return [dict(row) for row in rows], total


def page_response(items: list[dict], total: int, params: ListParams, **extra) -> dict:
    page_size = params.page_size if params.page_size in PAGE_SIZES else DEFAULT_PAGE_SIZE
    return {"items": items, "total": total, "page": max(params.page, 1), "page_size": page_size, **extra}
