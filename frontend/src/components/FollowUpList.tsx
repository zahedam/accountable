// Follow-ups on the dashboard (R42): overdue, due today and upcoming, each with Mark done.
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "../api/client";
import { useSaveActivity } from "../api/hooks";
import type { Activity, Dashboard } from "../api/types";
import { formatShortDate } from "../lib/format";

const GROUPS: { key: keyof Dashboard["follow_ups"]; title: string }[] = [
  { key: "overdue", title: "Overdue" },
  { key: "due_today", title: "Due today" },
  { key: "upcoming", title: "Upcoming" },
];

export function activityLink(activity: Activity) {
  if (activity.deal_id) {
    return (
      <Link className="link" to={`/deals/${activity.deal_id}`}>
        {activity.deal_name}
      </Link>
    );
  }
  if (activity.contact_id) {
    return (
      <Link className="link" to={`/contacts/${activity.contact_id}`}>
        {activity.contact_name}
      </Link>
    );
  }
  return null;
}

export function FollowUpList({ followUps }: { followUps: Dashboard["follow_ups"] }) {
  const save = useSaveActivity();
  // Items marked done leave the list straight away, before the dashboard refetches.
  const [doneIds, setDoneIds] = useState<Set<number>>(new Set());

  const markDone = (activity: Activity) => {
    setDoneIds((current) => new Set(current).add(activity.id));
    save.mutate(
      { id: activity.id, input: { done: true } },
      {
        onSuccess: () => toast.success("Follow-up done"),
        onError: (error) => {
          setDoneIds((current) => {
            const next = new Set(current);
            next.delete(activity.id);
            return next;
          });
          toast.error(errorMessage(error));
        },
      },
    );
  };

  const groups = GROUPS.map((group) => ({
    ...group,
    items: followUps[group.key].filter((item) => !doneIds.has(item.id)),
  }));
  const overdueCount = groups[0].items.length;

  if (groups.every((group) => group.items.length === 0)) {
    return <p className="muted">Nothing due in the next week. Follow-up dates you add to activities show here.</p>;
  }

  return (
    <div className="followups">
      <span className="visually-hidden" data-testid="overdue-count">{overdueCount}</span>
      {groups.map((group) =>
        group.items.length === 0 ? null : (
          <div key={group.key} role="group" aria-label={group.title}>
            <h3 className={group.key === "overdue" ? "overdue" : undefined}>{group.title}</h3>
            <ul className="task-list">
              {group.items.map((item) => (
                <li key={item.id} className="task">
                  <input
                    type="checkbox"
                    className="checkbox"
                    aria-label={`Mark done: ${item.description}`}
                    onChange={() => markDone(item)}
                  />
                  <div className="task-text">
                    <div>{item.description}</div>
                    <div className="task-link">{activityLink(item)}</div>
                  </div>
                  <span className={`task-date${group.key === "overdue" ? " overdue" : ""}`}>
                    {formatShortDate(item.follow_up_date)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ),
      )}
    </div>
  );
}
