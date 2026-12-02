// F3: table state is read from and written to the URL; back restores the previous state (R25).
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { readTableState, useTableUrlState, writeTableState } from "./useTableUrlState";

const defaults = { sort: "name", filterKey: "status" };

test("reads the URL with sensible defaults", () => {
  expect(readTableState(new URLSearchParams(""), defaults)).toEqual({
    q: "",
    sort: "name",
    order: "asc",
    page: 1,
    pageSize: 25,
    filter: "",
  });
  expect(
    readTableState(new URLSearchParams("q=acme&sort=email&order=desc&page=3&page_size=50&status=lead"), defaults),
  ).toEqual({ q: "acme", sort: "email", order: "desc", page: 3, pageSize: 50, filter: "lead" });
  expect(readTableState(new URLSearchParams("page=-2&page_size=7&order=up"), defaults)).toMatchObject({
    page: 1,
    pageSize: 25,
    order: "asc",
  });
});

test("writes changes and goes back to page 1 unless the page changes", () => {
  const start = new URLSearchParams("q=acme&page=4");
  expect(writeTableState(start, { q: "beta" }, defaults).toString()).toBe("q=beta");
  expect(writeTableState(start, { page: 5 }, defaults).toString()).toBe("q=acme&page=5");
  expect(writeTableState(start, { filter: "customer" }, defaults).toString()).toBe("q=acme&status=customer");
  expect(writeTableState(start, { q: "", sort: "name" }, defaults).toString()).toBe("");
});

function wrapperAt(url: string) {
  return ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;
}

test("toggling sort flips the direction, and back restores the previous state", () => {
  const { result } = renderHook(
    () => ({ table: useTableUrlState(defaults), location: useLocation(), navigate: useNavigate() }),
    { wrapper: wrapperAt("/contacts?q=jane") },
  );
  act(() => result.current.table.toggleSort("email"));
  expect(result.current.location.search).toBe("?q=jane&sort=email");
  act(() => result.current.table.toggleSort("email"));
  expect(result.current.table.state.order).toBe("desc");
  act(() => result.current.table.update({ page: 2 }));
  expect(result.current.table.state.page).toBe(2);
  act(() => result.current.navigate(-1));
  expect(result.current.table.state).toMatchObject({ q: "jane", sort: "email", order: "desc", page: 1 });
});
