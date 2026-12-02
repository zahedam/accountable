import { STAGE_STYLE, STATUS_LABEL, type ContactStatus, type Stage } from "../lib/deals";

export function StageBadge({ stage }: { stage: Stage }) {
  const style = STAGE_STYLE[stage];
  return (
    <span className="badge" style={{ background: style.color, color: style.text, fontWeight: style.badgeWeight }}>
      {stage}
    </span>
  );
}

export function StageDot({ stage }: { stage: Stage }) {
  return <span className="stage-dot" style={{ background: STAGE_STYLE[stage].color }} aria-hidden="true" />;
}

export function StatusBadge({ status }: { status: ContactStatus }) {
  return <span className={`badge badge-status-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function LateBadge() {
  return <span className="badge badge-late">Late</span>;
}
