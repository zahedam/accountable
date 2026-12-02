import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useOrganizationList } from "../api/hooks";
import type { OrganizationRow } from "../api/types";
import { DataTable, columnHelperFor } from "../components/DataTable";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { OrganizationForm } from "../components/OrganizationForm";
import { RecordTablePage } from "../components/RecordTablePage";
import { RowMenu } from "../components/RowMenu";
import { websiteHref } from "../lib/links";
import { formatMoney, formatNumber } from "../lib/format";
import { useTableUrlState } from "../lib/useTableUrlState";

const column = columnHelperFor<OrganizationRow>();

export default function Organizations() {
  const navigate = useNavigate();
  const { state, update, toggleSort } = useTableUrlState({ sort: "name" });
  const [editing, setEditing] = useState<OrganizationRow | null | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const list = useOrganizationList({
    q: state.q,
    sort: state.sort,
    order: state.order,
    page: state.page,
    page_size: state.pageSize,
  });

  const columns = useMemo(
    () => [
      column.accessor("name", { header: "Name", meta: { className: "cell-strong" } }),
      column.accessor("industry", { header: "Industry", cell: (info) => info.getValue() ?? "" }),
      column.accessor("website", {
        header: "Website",
        cell: (info) => {
          const website = info.getValue();
          return website ? (
            <a className="link" href={websiteHref(website)} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
              {website}
            </a>
          ) : (
            ""
          );
        },
      }),
      column.accessor("contact_count", {
        header: "Contacts",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatNumber(info.getValue()),
      }),
      column.accessor("open_deal_count", {
        header: "Open deals",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatNumber(info.getValue()),
      }),
      column.accessor("open_pipeline_cents", {
        header: "Open pipeline",
        meta: { align: "right", className: "mono" },
        cell: (info) => formatMoney(info.getValue()),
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

  return (
    <RecordTablePage
      title="Organizations"
      pluralNoun="organizations"
      addLabel="Add organization"
      onAdd={() => setEditing(null)}
      state={state}
      update={update}
      total={list.data?.total}
      isLoading={list.isLoading}
      error={list.error}
      table={
        <DataTable
          label="Organizations"
          columns={columns}
          rows={list.data?.items ?? []}
          getRowId={(row) => String(row.id)}
          sort={state.sort}
          order={state.order}
          onSort={toggleSort}
          onRowClick={(row) => navigate(`/organizations/${row.id}`)}
        />
      }
    >
      <OrganizationForm open={editing !== undefined} organization={editing} onClose={() => setEditing(undefined)} />
      <DeleteRecordDialog kind="organization" recordId={deletingId} onClose={() => setDeletingId(null)} />
    </RecordTablePage>
  );
}
