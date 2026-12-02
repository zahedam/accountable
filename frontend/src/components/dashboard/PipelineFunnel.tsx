// The pipeline visual (mockup A): one row per open stage plus Won in the last 90 days,
// bar length by value, with the stage name and figures beside every bar.
import type { FunnelRow } from "../../api/types";
import { STAGE_STYLE } from "../../lib/deals";
import { formatMoney, pluralize } from "../../lib/format";
import { StageDot } from "../Badges";

export function PipelineFunnel({ rows }: { rows: FunnelRow[] }) {
  const largest = Math.max(1, ...rows.map((row) => row.value_cents));
  return (
    <ul className="funnel" aria-label="Pipeline by stage">
      {rows.map((row) => (
        <li key={row.stage} className="funnel-row" data-testid={`funnel-${row.stage}`}>
          <span className="funnel-label">
            <StageDot stage={row.stage} />
            {row.stage}
          </span>
          <div>
            <div
              className="funnel-bar"
              style={{
                width: `${Math.max(2, (row.value_cents / largest) * 100)}%`,
                background: STAGE_STYLE[row.stage].color,
              }}
              title={`${row.stage}: ${formatMoney(row.value_cents)}`}
            />
            <div className="funnel-figures">
              <b>{formatMoney(row.value_cents)}</b> · {pluralize(row.deal_count, "deal")} ·{" "}
              {row.stage === "Won" ? "last 90 days" : `exp. ${formatMoney(row.expected_revenue_cents)}`}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
