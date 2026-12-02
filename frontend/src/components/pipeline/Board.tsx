// The pipeline board (R50-R55): one column per stage, cards dragged between and within columns
// with the pointer or the keyboard. Cards stay exactly where they're dropped.
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { QueryKey } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import type { Deal, PipelineColumn } from "../../api/types";
import { STAGES, type Stage } from "../../lib/deals";
import { findColumnOf, matchesSearch, moveCard, neighboursOf } from "../../lib/pipeline";
import { Column, columnDroppableId } from "./Column";
import { DealCardBody } from "./DealCard";
import { usePipelineMove } from "./usePipelineMove";

type BoardProps = {
  columns: PipelineColumn[];
  boardKey: QueryKey;
  search: string;
  showAllClosed: boolean;
  onAddDeal: (stage: Stage) => void;
  onSaved?: (deal: Deal, previous: Deal | undefined) => void;
};

function stageOfDroppable(columns: PipelineColumn[], id: UniqueIdentifier): Stage | undefined {
  const text = String(id);
  if (text.startsWith("column-")) {
    const stage = text.slice("column-".length) as Stage;
    return STAGES.includes(stage) ? stage : undefined;
  }
  return findColumnOf(columns, Number(id))?.stage;
}

export function Board({ columns: savedColumns, boardKey, search, showAllClosed, onAddDeal, onSaved }: BoardProps) {
  const [draft, setDraft] = useState<PipelineColumn[] | null>(null);
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const original = useRef<{ deal: Deal; columns: PipelineColumn[] } | null>(null);
  const saveMove = usePipelineMove(boardKey, onSaved);
  const columns = draft ?? savedColumns;

  // Left and right jump to the top of the neighbouring column; up and down move within a column.
  const columnsRef = useRef(columns);
  columnsRef.current = columns;
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") {
      return sortableKeyboardCoordinates(event, args);
    }
    event.preventDefault();
    const { active, droppableRects } = args.context;
    if (!active) return undefined;
    const current = findColumnOf(columnsRef.current, Number(active.id))?.stage;
    if (!current) return undefined;
    const next = STAGES[STAGES.indexOf(current) + (event.code === "ArrowRight" ? 1 : -1)];
    const rect = next ? droppableRects.get(columnDroppableId(next)) : undefined;
    return rect ? { x: rect.left, y: rect.top } : undefined;
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );

  // While searching, only matching cards show, so dragging is off (neighbours would be hidden).
  const searching = search.trim() !== "";
  const visibleDealIds = useMemo(() => {
    if (!searching) return null;
    return new Set(columns.flatMap((column) => column.deals).filter((deal) => matchesSearch(deal, search)).map((deal) => deal.id));
  }, [columns, search, searching]);

  const onDragStart = ({ active }: DragStartEvent) => {
    const deal = savedColumns.flatMap((column) => column.deals).find((item) => item.id === Number(active.id));
    if (!deal) return;
    original.current = { deal, columns: savedColumns };
    setActiveDeal(deal);
    setDraft(savedColumns);
  };

  // Moving over another column shows the card there straight away, with that stage's figures.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !draft || !original.current) return;
    const dealId = Number(active.id);
    const fromStage = findColumnOf(draft, dealId)?.stage;
    const toStage = stageOfDroppable(draft, over.id);
    if (!fromStage || !toStage || fromStage === toStage) return;
    const toDeals = draft.find((column) => column.stage === toStage)!.deals;
    let index = toDeals.length;
    if (!String(over.id).startsWith("column-")) {
      const overIndex = toDeals.findIndex((deal) => deal.id === Number(over.id));
      const activeTop = active.rect.current.translated?.top ?? 0;
      const below = activeTop > over.rect.top + over.rect.height / 2;
      index = overIndex + (below ? 1 : 0);
    }
    setDraft(moveCard(draft, dealId, toStage, index, original.current.deal));
  };

  const finish = () => {
    setDraft(null);
    setActiveDeal(null);
    original.current = null;
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const start = original.current;
    if (!over || !draft || !start) {
      finish();
      return;
    }
    const dealId = Number(active.id);
    let result = draft;
    const column = findColumnOf(result, dealId)!;
    if (!String(over.id).startsWith("column-") && Number(over.id) !== dealId) {
      const overIndex = column.deals.findIndex((deal) => deal.id === Number(over.id));
      if (overIndex >= 0) result = moveCard(result, dealId, column.stage, overIndex, start.deal);
    }
    const before = neighboursOf(start.columns, dealId);
    const after = neighboursOf(result, dealId);
    finish();
    if (before.stage === after.stage && before.before_id === after.before_id && before.after_id === after.after_id) {
      return;
    }
    void saveMove(result, dealId);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={finish}
      accessibility={{
        screenReaderInstructions: {
          draggable: "To move a deal, press space or enter to pick it up. Use the arrow keys to move it, then press space or enter to drop it, or escape to cancel.",
        },
      }}
    >
      <div className="board" data-testid="board">
        {columns.map((column) => (
          <Column
            key={column.stage}
            column={column}
            visibleDealIds={visibleDealIds}
            dragDisabled={searching}
            showAllClosed={showAllClosed}
            onAddDeal={onAddDeal}
          />
        ))}
      </div>
      <DragOverlay>
        {activeDeal ? (
          <article className="deal-card dragging">
            <DealCardBody deal={findColumnOf(columns, activeDeal.id)?.deals.find((deal) => deal.id === activeDeal.id) ?? activeDeal} />
          </article>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
