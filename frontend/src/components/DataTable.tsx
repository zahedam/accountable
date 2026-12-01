// Server-driven table (R20, R21): TanStack Table renders headers and cells; sorting and paging
// happen on the server, so the table only reports which heading was clicked.
import {
  createColumnHelper,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { KeyboardEvent } from "react";

type ColumnMeta = { align?: "right"; className?: string };

export const tableFeatureSet = tableFeatures({
  rowSortingFeature,
  columnMeta: {} as ColumnMeta,
});

export type TableFeatureSet = typeof tableFeatureSet;

export function columnHelperFor<TRow extends RowData>() {
  return createColumnHelper<TableFeatureSet, TRow>();
}

type DataTableProps<TRow extends RowData> = {
  label: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<TableFeatureSet, TRow, any>[];
  rows: TRow[];
  getRowId: (row: TRow) => string;
  sort: string;
  order: "asc" | "desc";
  onSort: (columnId: string) => void;
  onRowClick: (row: TRow) => void;
};

export function DataTable<TRow extends RowData>({ label, columns, rows, getRowId, sort, order, onSort, onRowClick }: DataTableProps<TRow>) {
  const table = useTable({
    features: tableFeatureSet,
    columns,
    data: rows,
    getRowId,
    manualSorting: true,
    state: { sorting: [{ id: sort, desc: order === "desc" }] },
    onSortingChange: () => {},
  });

  const openOnEnter = (event: KeyboardEvent<HTMLTableRowElement>, row: TRow) => {
    if (event.key === "Enter" && event.target === event.currentTarget) onRowClick(row);
  };

  return (
    <table className="data-table" aria-label={label}>
      <thead>
        {table.getHeaderGroups().map((headerGroup) => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map((header) => {
              const meta = header.column.columnDef.meta;
              const sortable = header.column.getCanSort();
              const isSorted = sort === header.column.id;
              const SortIcon = !isSorted ? ArrowUpDown : order === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={header.id}
                  className={meta?.align === "right" ? "align-right" : undefined}
                  aria-sort={isSorted ? (order === "asc" ? "ascending" : "descending") : undefined}
                >
                  {header.isPlaceholder ? null : sortable ? (
                    <button
                      type="button"
                      className="sort-button"
                      data-sorted={isSorted}
                      onClick={() => onSort(header.column.id)}
                    >
                      <table.FlexRender header={header} />
                      <SortIcon size={13} aria-hidden="true" style={{ opacity: isSorted ? 1 : 0.45 }} />
                    </button>
                  ) : (
                    <table.FlexRender header={header} />
                  )}
                </th>
              );
            })}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr
            key={row.id}
            tabIndex={0}
            onClick={() => onRowClick(row.original)}
            onKeyDown={(event) => openOnEnter(event, row.original)}
          >
            {row.getAllCells().map((cell) => {
              const meta = cell.column.columnDef.meta;
              const classes = [meta?.align === "right" ? "align-right" : "", meta?.className ?? ""].join(" ").trim();
              return (
                <td key={cell.id} className={classes || undefined}>
                  <table.FlexRender cell={cell} />
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
