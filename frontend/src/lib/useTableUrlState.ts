// Table state (search, sort, order, filter, page, page size) lives in the URL (R25),
// so a refresh or the back button brings it back.
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

export const PAGE_SIZES = [25, 50, 100] as const;

export type TableUrlState = {
  q: string;
  sort: string;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
  filter: string;
};

export type TableUrlDefaults = { sort: string; order?: "asc" | "desc"; filterKey?: string };

export function readTableState(params: URLSearchParams, defaults: TableUrlDefaults): TableUrlState {
  const order = params.get("order");
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("page_size"));
  return {
    q: params.get("q") ?? "",
    sort: params.get("sort") ?? defaults.sort,
    order: order === "asc" || order === "desc" ? order : (defaults.order ?? "asc"),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: (PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : 25,
    filter: defaults.filterKey ? (params.get(defaults.filterKey) ?? "") : "",
  };
}

/** Applies changes to the URL parameters. Anything but a page change goes back to page 1. */
export function writeTableState(
  params: URLSearchParams,
  changes: Partial<TableUrlState>,
  defaults: TableUrlDefaults,
): URLSearchParams {
  const next = new URLSearchParams(params);
  const set = (key: string, value: string | number | undefined, defaultValue?: string | number) => {
    if (value === undefined) return;
    if (value === "" || value === defaultValue) next.delete(key);
    else next.set(key, String(value));
  };
  set("q", changes.q, "");
  set("sort", changes.sort, defaults.sort);
  set("order", changes.order, defaults.order ?? "asc");
  set("page_size", changes.pageSize, 25);
  if (defaults.filterKey) set(defaults.filterKey, changes.filter, "");
  if (changes.page !== undefined) {
    set("page", changes.page, 1);
  } else {
    next.delete("page");
  }
  return next;
}

export function useTableUrlState(defaults: TableUrlDefaults) {
  const [params, setParams] = useSearchParams();
  const { sort, order, filterKey } = defaults;
  const state = useMemo(() => readTableState(params, { sort, order, filterKey }), [params, sort, order, filterKey]);

  const update = useCallback(
    (changes: Partial<TableUrlState>, options: { replace?: boolean } = {}) => {
      setParams((current) => writeTableState(current, changes, { sort, order, filterKey }), {
        replace: options.replace ?? false,
      });
    },
    [setParams, sort, order, filterKey],
  );

  /** Clicking a heading: a new column sorts ascending; the same column flips direction. */
  const toggleSort = useCallback(
    (column: string) => {
      const nextOrder = state.sort === column && state.order === "asc" ? "desc" : "asc";
      update({ sort: column, order: nextOrder });
    },
    [state.sort, state.order, update],
  );

  return { state, update, toggleSort };
}
