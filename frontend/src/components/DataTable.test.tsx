// F6: clicking a heading sorts; the row menu has Edit and Delete; clicking a row opens it (R20).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable, columnHelperFor } from "./DataTable";
import { RowMenu } from "./RowMenu";

type Row = { id: number; name: string; value: number };
const column = columnHelperFor<Row>();

function setup(sort = "name", order: "asc" | "desc" = "asc") {
  const onSort = vi.fn();
  const onRowClick = vi.fn();
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const columns = [
    column.accessor("name", { header: "Name" }),
    column.accessor("value", { header: "Value", meta: { align: "right" } }),
    column.display({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => <RowMenu label={info.row.original.name} onEdit={() => onEdit(info.row.original)} onDelete={() => onDelete(info.row.original)} />,
    }),
  ];
  render(
    <DataTable
      label="Things"
      columns={columns}
      rows={[
        { id: 1, name: "Alpha", value: 10 },
        { id: 2, name: "Beta", value: 20 },
      ]}
      getRowId={(row) => String(row.id)}
      sort={sort}
      order={order}
      onSort={onSort}
      onRowClick={onRowClick}
    />,
  );
  return { onSort, onRowClick, onEdit, onDelete };
}

test("headings report sorting and the sorted column shows its direction", async () => {
  const { onSort } = setup("name", "desc");
  expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute("aria-sort", "descending");
  await userEvent.click(screen.getByRole("button", { name: /Value/ }));
  expect(onSort).toHaveBeenCalledWith("value");
  expect(within(screen.getByRole("columnheader", { name: "Actions" })).queryByRole("button")).toBeNull();
});

test("clicking a row opens it", async () => {
  const { onRowClick } = setup();
  await userEvent.click(screen.getByText("Beta"));
  expect(onRowClick).toHaveBeenCalledWith({ id: 2, name: "Beta", value: 20 });
});

test("the row menu has Edit and Delete and doesn't open the row", async () => {
  const { onRowClick, onEdit, onDelete } = setup();
  await userEvent.click(screen.getByRole("button", { name: "Actions for Alpha" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /Edit/ }));
  expect(onEdit).toHaveBeenCalledWith({ id: 1, name: "Alpha", value: 10 });
  await userEvent.click(screen.getByRole("button", { name: "Actions for Beta" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /Delete/ }));
  expect(onDelete).toHaveBeenCalledWith({ id: 2, name: "Beta", value: 20 });
  expect(onRowClick).not.toHaveBeenCalled();
});
