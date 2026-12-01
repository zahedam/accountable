// A record's timeline (R33): newest first, with follow-ups and Mark done.
// Notes, calls and emails can be edited and deleted; stage changes can't (concern 7).
import { ArrowRight, FileText, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "../api/client";
import { useDeleteActivity, useSaveActivity } from "../api/hooks";
import type { Activity, ActivityType } from "../api/types";
import { formatShortDate, formatWhen, todayIso } from "../lib/format";
import { ActivityForm } from "./ActivityForm";
import { ConfirmDialog } from "./ConfirmDialog";

const ICONS: Record<ActivityType, typeof Phone> = {
  note: FileText,
  call: Phone,
  email: Mail,
  stage_change: ArrowRight,
};

const TYPE_NAME: Record<ActivityType, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage_change: "Stage change",
};

export function ActivityIcon({ type }: { type: ActivityType }) {
  const Icon = ICONS[type];
  return (
    <span className={`activity-icon${type === "stage_change" ? " stage" : ""}`} title={TYPE_NAME[type]}>
      <Icon size={16} aria-hidden="true" />
      <span className="visually-hidden">{TYPE_NAME[type]}</span>
    </span>
  );
}

/** Sorts newest first by when it happened, as the server does; kept here so the order never depends on input. */
export function sortNewestFirst(entries: Activity[]): Activity[] {
  return [...entries].sort((a, b) => (a.occurred_at === b.occurred_at ? b.id - a.id : a.occurred_at < b.occurred_at ? 1 : -1));
}

type MarkDoneProps = { activity: Activity; today?: string };

export function MarkDone({ activity, today = todayIso() }: MarkDoneProps) {
  const save = useSaveActivity();
  if (!activity.follow_up_date) return null;
  const overdue = !activity.done && activity.follow_up_date < today;
  return (
    <label className={`follow-up${overdue ? " overdue" : ""}${activity.done ? " is-done" : ""}`}>
      <input
        type="checkbox"
        className="checkbox"
        checked={activity.done}
        disabled={save.isPending}
        aria-label={`Mark done: ${activity.description}`}
        onChange={(event) =>
          save.mutate(
            { id: activity.id, input: { done: event.target.checked } },
            {
              onSuccess: () => toast.success(event.target.checked ? "Follow-up done" : "Follow-up reopened"),
              onError: (error) => toast.error(errorMessage(error)),
            },
          )
        }
      />
      <span className="mono">Follow up {formatShortDate(activity.follow_up_date)}</span>
    </label>
  );
}

type TimelineProps = {
  entries: Activity[];
  /** On a contact's timeline, entries logged on a deal link to it. */
  showDealLinks?: boolean;
  logTarget: { contactId?: number; dealId?: number };
  emptyMessage: string;
};

export function Timeline({ entries, showDealLinks = false, logTarget, emptyMessage }: TimelineProps) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const deleteActivity = useDeleteActivity();

  if (entries.length === 0) {
    return <p className="muted">{emptyMessage}</p>;
  }

  return (
    <>
      <ol className="timeline" aria-label="Timeline">
        {sortNewestFirst(entries).map((entry) => (
          <li key={entry.id} className="timeline-entry" data-testid="timeline-entry">
            <ActivityIcon type={entry.type} />
            <div className="timeline-text">
              <div className="timeline-description">{entry.description}</div>
              <div className="timeline-meta">
                <span className="mono">{formatWhen(entry.occurred_at)}</span>
                {showDealLinks && entry.deal_id && (
                  <span>
                    On deal:{" "}
                    <Link className="link" to={`/deals/${entry.deal_id}`}>
                      {entry.deal_name}
                    </Link>
                  </span>
                )}
                <MarkDone activity={entry} />
              </div>
            </div>
            {entry.editable && (
              <div className="timeline-actions">
                <button type="button" className="icon-button" aria-label={`Edit activity: ${entry.description}`} onClick={() => setEditing(entry)}>
                  <Pencil size={15} />
                </button>
                <button type="button" className="icon-button" aria-label={`Delete activity: ${entry.description}`} onClick={() => setDeleting(entry)}>
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <ActivityForm open={editing !== null} activity={editing} target={logTarget} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this activity?"
        body={deleting ? `"${deleting.description}" will be removed from every timeline.` : ""}
        confirmLabel="Delete"
        busy={deleteActivity.isPending}
        onConfirm={() =>
          deleting &&
          deleteActivity.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Activity deleted");
              setDeleting(null);
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }
      />
    </>
  );
}
