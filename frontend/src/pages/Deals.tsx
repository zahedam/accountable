import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDealList } from "../api/hooks";
import type { Deal } from "../api/types";
import { LateBadge, StageBadge } from "../components/Badges";
import { DataTable, columnHelperFor } from "../components/DataTable";
import { DealForm } from "../components/DealForm";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { FilterTabs } from "../components/FilterTabs";
import { RecordTablePage } from "../components/RecordTablePage";
import { RowMenu } from "../components/RowMenu";
import { STAGES } from "../lib/deals";
import { formatDate, formatMoney, formatPercent } from "../lib/format";
import { useTableUrlState } from "../lib/useTableUrlState";

const column = columnHelperFor<Deal>();
const STAGE_FILTERS = ["", "open", ...STAGES];

export default function Deals() {
  const navigate = useNavigate();
  const { state, update, toggleSort } = useTableUrlState({ sort: "close_date", order: "desc", filterKey: "stage" });
  const [editing, setEditing] = useState<Deal | null | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const stage = STAGE_FILTERS.includes(state.filter) ? state.filter : "";
  const list = useDealList({
    q: state.q,
    sort: state.sort,
    order: state.order,
    page: state.page,
    page_size: state.pageSize,
    stage,
  });

  const columns = useMemo(
    () => [
      column.accessor("name", {
        header: "Name",
        meta: { className: "cell-strong" },
        cell: (info) => (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {info.getValue()}
            {info.row.original.is_late && <LateBadge />}
          </span>
        ),
      }),
      column.accessor("organization_name", {
        header: "Organization",
        cell: (info) =>
          info.row.original.organization_id ? (
            <Link className="link" to={`/organizations/${info.row.original.organization_id}`} onClick={(event) => event.stopPropagation()}>
              {info.getValue()}
            </Link>
          ) : (
            <span className="muted">None</span>
          ),
      }),
      column.accessor("main_contact_name", {
        header: "Main contact",
        cell: (info) =>
          info.row.original.main_contact_id ? (
            <Link className="link" to={`/contacts/${info.row.original.main_contact_id}`} onClick={(event) => event.stopPropagation()}>
              {info.getValue()}
            </Link>
          ) : (
            <span className="muted">None</span>
          ),
      }),
      column.accessor("stage", { header: "Stage", cell: (info) => <StageBadge stage={info.getValue()} /> }),
      column.accessor("value_cents", {
        header: "Value",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatMoney(info.getValue()),
      }),
      column.accessor("probability", {
        header: "Probability",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatPercent(info.getValue()),
      }),
      column.accessor("expected_revenue_cents", {
        header: "Expected revenue",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatMoney(info.getValue()),
      }),
      column.accessor("close_date", {
        header: "Close date",
        meta: { className: "mono" },
        cell: (info) => (
          <span className={info.row.original.is_late ? "late-text" : undefined}>{formatDate(info.getValue())}</span>
        ),
      }),
      column.display({
        id: "actions",
        header: () => <span className="visually-hidden">Actions</span>,
        enableSorting: false,
        meta: { className: "row-actions" },
        cell: (info) => (
          <RowMenu
            label={info.row.original.name}
            onEdit={() => setEditing(info.row.original)}
            onDelete={() => setDeletingId(info.row.original.id)}
          />
        ),
      }),
    ],
    [],
  );

  const stageLabel = stage === "open" ? "open deals" : stage ? `${stage} deals` : undefined;

  return (
    <RecordTablePage
      title="Deals"
      pluralNoun="deals"
      addLabel="Add deal"
      onAdd={() => setEditing(null)}
      state={state}
      update={update}
      total={list.data?.total}
      isLoading={list.isLoading}
      error={list.error}
      filterDescription={stageLabel}
      filters={
        <FilterTabs
          label="Filter by stage"
          value={stage}
          onChange={(filter) => update({ filter })}
          options={STAGE_FILTERS.map((value) => ({ value, label: value === "" ? "All" : value === "open" ? "Open" : value }))}
        />
      }
      table={
        <DataTable
          label="Deals"
          columns={columns}
          rows={list.data?.items ?? []}
          getRowId={(row) => String(row.id)}
          sort={state.sort}
          order={state.order}
          onSort={toggleSort}
          onRowClick={(row) => navigate(`/deals/${row.id}`)}
        />
      }
    >
      <DealForm open={editing !== undefined} deal={editing} onClose={() => setEditing(undefined)} />
      <DeleteRecordDialog kind="deal" recordId={deletingId} onClose={() => setDeletingId(null)} />
    </RecordTablePage>
  );
}
