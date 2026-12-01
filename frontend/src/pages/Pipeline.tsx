// The pipeline page: open totals, the board, Show all closed, search, and Add deal.
import * as Switch from "@radix-ui/react-switch";
import { Plus, Search } from "lucide-react";
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePipeline, useRefreshAll } from "../api/hooks";
import { queryKeys } from "../api/queryKeys";
import type { Deal } from "../api/types";
import { DealForm } from "../components/DealForm";
import { Board } from "../components/pipeline/Board";
import { promptWonCloseDate } from "../components/WonCloseDatePrompt";
import type { Stage } from "../lib/deals";
import { formatMoney, formatNumber } from "../lib/format";
import { boardTotals } from "../lib/pipeline";

export default function Pipeline() {
  const [params, setParams] = useSearchParams();
  const showAllClosed = params.get("closed") === "all";
  const closedDays = showAllClosed ? "all" : "90";
  const board = usePipeline(closedDays);
  const refreshAll = useRefreshAll();
  const [search, setSearch] = useState("");
  const [addingTo, setAddingTo] = useState<Stage | null>(null);

  const onSaved = useCallback(
    (deal: Deal, previous: Deal | undefined) => {
      if (previous && previous.stage !== "Won") promptWonCloseDate(deal, () => void refreshAll());
    },
    [refreshAll],
  );

  const totals = board.data ? boardTotals(board.data.columns) : null;

  return (
    <>
      <header className="page-header pipeline-header">
        <div className="page-header-left">
          <h1>Pipeline</h1>
          <div className="totals" aria-label="Open deals">
            <div>
              <div className="total-label">Open deals</div>
              <div className="total-value" data-testid="board-count">{totals ? formatNumber(totals.count) : "-"}</div>
            </div>
            <div>
              <div className="total-label">Open value</div>
              <div className="total-value" data-testid="board-value">{totals ? formatMoney(totals.valueCents) : "-"}</div>
            </div>
            <div>
              <div className="total-label">Expected revenue</div>
              <div className="total-value" data-testid="board-expected">{totals ? formatMoney(totals.expectedCents) : "-"}</div>
            </div>
          </div>
        </div>
        <div className="page-actions">
          <label className="toggle">
            <Switch.Root
              className="switch"
              checked={showAllClosed}
              onCheckedChange={(checked) => setParams(checked ? { closed: "all" } : {}, { replace: true })}
              aria-label="Show all closed"
            >
              <Switch.Thumb className="switch-thumb" />
            </Switch.Root>
            Show all closed
          </label>
          <label className="search-box search-box-narrow">
            <Search size={16} aria-hidden="true" />
            <span className="visually-hidden">Search deals</span>
            <input type="search" placeholder="Search deals" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <button type="button" className="button button-primary" onClick={() => setAddingTo("New")}>
            <Plus size={16} aria-hidden="true" /> Add deal
          </button>
        </div>
      </header>
      {search.trim() && <p className="muted board-note">Showing deals that match "{search.trim()}". Clear the search to drag cards.</p>}
      {board.error ? (
        <div className="error-box">Couldn't load the pipeline. Check the server is running, then refresh.</div>
      ) : !board.data ? (
        <div className="loading">Loading the pipeline</div>
      ) : (
        <Board
          columns={board.data.columns}
          boardKey={queryKeys.pipelineBoard(closedDays)}
          search={search}
          showAllClosed={showAllClosed}
          onAddDeal={setAddingTo}
          onSaved={onSaved}
        />
      )}
      <DealForm open={addingTo !== null} initialStage={addingTo ?? "New"} onClose={() => setAddingTo(null)} />
    </>
  );
}
