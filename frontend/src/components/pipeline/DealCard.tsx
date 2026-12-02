import { useSortable } from "@dnd-kit/sortable";
import { memo } from "react";
import { CSS } from "@dnd-kit/utilities";
import { useNavigate } from "react-router-dom";
import type { Deal } from "../../api/types";
import { formatDate, formatMoney, formatPercent } from "../../lib/format";
import { cardTitle } from "../../lib/pipeline";
import { LateBadge } from "../Badges";

export function DealCardBody({ deal }: { deal: Deal }) {
  return (
    <>
      <div className="deal-name" title={deal.name}>{cardTitle(deal)}</div>
      <div className="deal-org">{deal.organization_name ?? "No organization"}</div>
      <div className="deal-meta">
        <span className="deal-value">{formatMoney(deal.value_cents)}</span>
        <span className="deal-small">{formatPercent(deal.probability)}</span>
      </div>
      <div className="deal-foot">
        <span className={`deal-small${deal.is_late ? " late" : ""}`}>{formatDate(deal.close_date)}</span>
        {deal.is_late && <LateBadge />}
      </div>
    </>
  );
}

type DealCardProps = { deal: Deal; dragDisabled: boolean };

/** R51: name, organization, value, probability, close date, and Late when late. Click opens the deal (R56). */
export const DealCard = memo(function DealCard({ deal, dragDisabled }: DealCardProps) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    disabled: dragDisabled,
  });
  return (
    <article
      ref={setNodeRef}
      className={`deal-card${isDragging ? " drop-gap" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-testid="deal-card"
      data-deal-id={deal.id}
      aria-label={deal.name}
      {...attributes}
      {...listeners}
      aria-roledescription="deal card"
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(event) => {
        listeners?.onKeyDown?.(event);
        if (event.key === "Enter" && !event.defaultPrevented) navigate(`/deals/${deal.id}`);
      }}
    >
      <DealCardBody deal={deal} />
    </article>
  );
});
