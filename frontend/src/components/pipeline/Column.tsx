import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useState } from "react";
import type { PipelineColumn } from "../../api/types";
import { isOpenStage, type Stage } from "../../lib/deals";
import { formatMoney, formatNumber } from "../../lib/format";
import { columnTotals } from "../../lib/pipeline";
import { StageDot } from "../Badges";
import { DealCard } from "./DealCard";

export const columnDroppableId = (stage: Stage) => `column-${stage}`;

/** Cards a column shows before "N more", as in mockup A, so the board fits on one screen. */
export const CARDS_SHOWN = 4;
/** Cards each "N more" click adds. Drawing thousands of draggable cards at once is slow (R7). */
export const CARDS_PER_STEP = 20;

type ColumnProps = {
  column: PipelineColumn;
  visibleDealIds: Set<number> | null;
  dragDisabled: boolean;
  showAllClosed: boolean;
  onAddDeal: (stage: Stage) => void;
};

export function Column({ column, visibleDealIds, dragDisabled, showAllClosed, onAddDeal }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: columnDroppableId(column.stage) });
  const totals = columnTotals(column.deals);
  const [limit, setLimit] = useState(CARDS_SHOWN);
  const matching = visibleDealIds ? column.deals.filter((deal) => visibleDealIds.has(deal.id)) : column.deals;
  // Always the top of the column, so a drop position among these cards is the same in the full order.
  const deals = matching.slice(0, limit);
  const notShown = matching.length - deals.length;
  const open = isOpenStage(column.stage);

  return (
    <section className="column" aria-label={`${column.stage} column`} data-testid={`column-${column.stage}`}>
      <header className="column-head">
        <div className="column-title">
          <StageDot stage={column.stage} />
          <h2>{column.stage}</h2>
          <span className="column-count" data-testid="column-count">
            {formatNumber(totals.count)}
          </span>
        </div>
        <div className="column-figures">
          <b data-testid="column-value">{formatMoney(totals.valueCents)}</b>
          <br />
          {open ? (
            <span data-testid="column-expected">exp. {formatMoney(totals.expectedCents)}</span>
          ) : (
            <span>{showAllClosed ? "all time" : "last 90 days"}</span>
          )}
        </div>
      </header>
      <div ref={setNodeRef} className="column-cards">
        <SortableContext items={deals.map((deal) => deal.id)} strategy={verticalListSortingStrategy}>
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} dragDisabled={dragDisabled} />
          ))}
        </SortableContext>
        {deals.length === 0 && <div className="column-empty">No deals</div>}
      </div>
      {notShown > 0 && (
        <button
          type="button"
          className="more-button"
          onClick={() => setLimit((current) => current + CARDS_PER_STEP)}
          aria-label={`Show ${formatNumber(Math.min(notShown, CARDS_PER_STEP))} more ${column.stage} deals`}
        >
          {formatNumber(notShown)} more
        </button>
      )}
      {column.hidden_count > 0 && (
        <div className="more">{formatNumber(column.hidden_count)} older not shown</div>
      )}
      <button type="button" className="add-deal" onClick={() => onAddDeal(column.stage)} aria-label={`Add deal to ${column.stage}`}>
        <Plus size={16} aria-hidden="true" />
        Add deal
      </button>
    </section>
  );
}
