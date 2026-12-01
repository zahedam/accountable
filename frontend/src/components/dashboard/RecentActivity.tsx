import type { Activity } from "../../api/types";
import { formatWhen } from "../../lib/format";
import { activityLink } from "../FollowUpList";
import { ActivityIcon } from "../Timeline";

export function RecentActivity({ entries }: { entries: Activity[] }) {
  if (entries.length === 0) return <p className="muted">Nothing logged yet.</p>;
  return (
    <ul className="activity-list" aria-label="Latest activities">
      {entries.map((entry) => (
        <li key={entry.id} className="activity-row" data-testid="recent-activity">
          <ActivityIcon type={entry.type} />
          <div className="activity-text">
            <span>{entry.description}</span>
            <span className="muted"> · </span>
            {activityLink(entry)}
          </div>
          <span className="activity-time">{formatWhen(entry.occurred_at)}</span>
        </li>
      ))}
    </ul>
  );
}
