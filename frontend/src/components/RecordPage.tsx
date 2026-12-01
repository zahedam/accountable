// Pieces shared by the organization, contact and deal pages.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";

type RecordHeaderProps = {
  backTo: string;
  backLabel: string;
  title: ReactNode;
  badges?: ReactNode;
  subtitle?: ReactNode;
  actions: ReactNode;
};

export function RecordHeader({ backTo, backLabel, title, badges, subtitle, actions }: RecordHeaderProps) {
  return (
    <header className="record-header">
      <div>
        <Link className="breadcrumb" to={backTo}>
          {backLabel}
        </Link>
        <div className="record-title">
          <h1>{title}</h1>
          {badges}
        </div>
        {subtitle && <div className="record-subtitle">{subtitle}</div>}
      </div>
      <div className="page-actions">{actions}</div>
    </header>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel section" aria-label={title}>
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function RecordLoadState({ error, kind, listPath }: { error: unknown; kind: string; listPath: string }) {
  if (!error) return <div className="loading">Loading {kind}</div>;
  const missing = error instanceof ApiError && error.status === 404;
  return (
    <div className="panel empty-state">
      <p>{missing ? `That ${kind} doesn't exist. It may have been deleted.` : `Couldn't load this ${kind}. Refresh to try again.`}</p>
      <Link className="button" to={listPath}>
        Back to the list
      </Link>
    </div>
  );
}

export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {items.map(([label, value]) => (
        <div key={label} style={{ display: "contents" }}>
          <dt>{label}</dt>
          <dd>{value === null || value === undefined || value === "" ? <span className="muted">None</span> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
