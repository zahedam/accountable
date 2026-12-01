// The layout every table page shares: title, search, Add button, filters, table, empty state, pager.
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { SearchBox } from "./SearchBox";
import type { TableUrlState } from "../lib/useTableUrlState";

type RecordTablePageProps = {
  title: string;
  pluralNoun: string;
  addLabel: string;
  onAdd: () => void;
  state: TableUrlState;
  update: (changes: Partial<TableUrlState>, options?: { replace?: boolean }) => void;
  total: number | undefined;
  isLoading: boolean;
  error: unknown;
  filters?: ReactNode;
  filterDescription?: string;
  table: ReactNode;
  children?: ReactNode;
};

export function RecordTablePage({
  title,
  pluralNoun,
  addLabel,
  onAdd,
  state,
  update,
  total,
  isLoading,
  error,
  filters,
  filterDescription,
  table,
  children,
}: RecordTablePageProps) {
  let body: ReactNode;
  if (error) {
    body = <div className="error-box">Couldn't load {pluralNoun}. Check the server is running, then refresh.</div>;
  } else if (isLoading || total === undefined) {
    body = <div className="loading">Loading {pluralNoun}</div>;
  } else if (total === 0 && state.q) {
    body = (
      <EmptyState
        message={`No ${pluralNoun} match '${state.q}'${filterDescription ? ` in ${filterDescription}` : ""}.`}
        action={
          <button type="button" className="button" onClick={() => update({ q: "" })}>
            Clear search
          </button>
        }
      />
    );
  } else if (total === 0 && filterDescription) {
    body = <EmptyState message={`No ${filterDescription} yet.`} />;
  } else if (total === 0) {
    body = (
      <EmptyState
        message={`No ${pluralNoun} yet. Add the first one to get started.`}
        action={
          <button type="button" className="button button-primary" onClick={onAdd}>
            <Plus size={16} aria-hidden="true" /> {addLabel}
          </button>
        }
      />
    );
  } else {
    body = (
      <>
        {table}
        <Pagination
          page={state.page}
          pageSize={state.pageSize}
          total={total}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(pageSize) => update({ pageSize })}
        />
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <h1>{title}</h1>
        <div className="page-actions">
          <SearchBox
            value={state.q}
            onSearch={(q) => update({ q }, { replace: false })}
            placeholder={`Search ${pluralNoun}`}
          />
          <button type="button" className="button button-primary" onClick={onAdd}>
            <Plus size={16} aria-hidden="true" /> {addLabel}
          </button>
        </div>
      </header>
      {filters}
      <section className="panel table-panel">{body}</section>
      {children}
    </>
  );
}
