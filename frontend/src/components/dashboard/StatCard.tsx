import type { ReactNode } from "react";

type StatCardProps = { label: string; value: ReactNode; unit?: string; note?: ReactNode; testId?: string };

export function StatCard({ label, value, unit, note, testId }: StatCardProps) {
  return (
    <section className="panel stat" aria-label={label}>
      <div className="stat-label">{label}</div>
      <div className="stat-value" data-testid={testId}>
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {note && <div className="stat-note">{note}</div>}
    </section>
  );
}
