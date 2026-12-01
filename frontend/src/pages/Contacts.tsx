import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useContactList } from "../api/hooks";
import type { Contact } from "../api/types";
import { StatusBadge } from "../components/Badges";
import { ContactForm } from "../components/ContactForm";
import { DataTable, columnHelperFor } from "../components/DataTable";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { FilterTabs } from "../components/FilterTabs";
import { RecordTablePage } from "../components/RecordTablePage";
import { RowMenu } from "../components/RowMenu";
import { CONTACT_STATUSES, STATUS_LABEL, type ContactStatus } from "../lib/deals";
import { useTableUrlState } from "../lib/useTableUrlState";

const column = columnHelperFor<Contact>();

const STATUS_PLURAL: Record<ContactStatus, string> = { lead: "leads", qualified: "qualified contacts", customer: "customers" };

export default function Contacts() {
  const navigate = useNavigate();
  const { state, update, toggleSort } = useTableUrlState({ sort: "name", filterKey: "status" });
  const [editing, setEditing] = useState<Contact | null | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const status = (CONTACT_STATUSES as readonly string[]).includes(state.filter) ? (state.filter as ContactStatus) : "";
  const list = useContactList({
    q: state.q,
    sort: state.sort,
    order: state.order,
    page: state.page,
    page_size: state.pageSize,
    status,
  });
  const counts = list.data?.status_counts;

  const columns = useMemo(
    () => [
      column.accessor("name", { header: "Name", meta: { className: "cell-strong" } }),
      column.accessor("organization_name", {
        header: "Organization",
        cell: (info) =>
          info.row.original.organization_id ? (
            <Link
              className="link"
              to={`/organizations/${info.row.original.organization_id}`}
              onClick={(event) => event.stopPropagation()}
            >
              {info.getValue()}
            </Link>
          ) : (
            <span className="muted">None</span>
          ),
      }),
      column.accessor("job_title", { header: "Job title", cell: (info) => info.getValue() ?? "" }),
      column.accessor("email", { header: "Email", cell: (info) => <span className="cell-truncate">{info.getValue() ?? ""}</span> }),
      column.accessor("phone", { header: "Phone", meta: { className: "mono" }, cell: (info) => info.getValue() ?? "" }),
      column.accessor("status", { header: "Status", cell: (info) => <StatusBadge status={info.getValue()} /> }),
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
      title="Contacts"
      pluralNoun="contacts"
      addLabel="Add contact"
      onAdd={() => setEditing(null)}
      state={state}
      update={update}
      total={list.data?.total}
      isLoading={list.isLoading}
      error={list.error}
      filterDescription={status ? STATUS_PLURAL[status] : undefined}
      filters={
        <FilterTabs
          label="Filter by status"
          value={status}
          onChange={(filter) => update({ filter })}
          options={[
            { value: "", label: "All", count: counts?.all },
            ...CONTACT_STATUSES.map((value) => ({ value, label: STATUS_LABEL[value], count: counts?.[value] })),
          ]}
        />
      }
      table={
        <DataTable
          label="Contacts"
          columns={columns}
          rows={list.data?.items ?? []}
          getRowId={(row) => String(row.id)}
          sort={state.sort}
          order={state.order}
          onSort={toggleSort}
          onRowClick={(row) => navigate(`/contacts/${row.id}`)}
        />
      }
    >
      <ContactForm open={editing !== undefined} contact={editing} onClose={() => setEditing(undefined)} />
      <DeleteRecordDialog kind="contact" recordId={deletingId} onClose={() => setDeletingId(null)} />
    </RecordTablePage>
  );
}
