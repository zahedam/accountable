// Concern 6: a deal won with a close date in the future would count as a future month's revenue.
// Offer, without forcing it, to set the close date to today. Nothing changes unless the user clicks.
import { toast } from "sonner";
import { apiRequest, errorMessage } from "../api/client";
import type { Deal } from "../api/types";
import { formatDate, todayIso } from "../lib/format";

type WonCloseDatePromptProps = {
  closeDate: string;
  onSetToday: () => void;
  onKeep: () => void;
};

export function WonCloseDatePrompt({ closeDate, onSetToday, onKeep }: WonCloseDatePromptProps) {
  return (
    <div className="panel" role="status" style={{ padding: 16, width: 340 }}>
      <div style={{ fontWeight: 600 }}>Close date is {formatDate(closeDate)}. Set it to today?</div>
      <div className="muted" style={{ fontSize: 13, margin: "4px 0 12px" }}>
        Won deals count in the month of their close date.
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" className="button button-small" onClick={onKeep}>
          Keep
        </button>
        <button type="button" className="button button-primary button-small" onClick={onSetToday}>
          Set to today
        </button>
      </div>
    </div>
  );
}

export function needsCloseDatePrompt(deal: Pick<Deal, "stage" | "close_date">, today: string = todayIso()): boolean {
  return deal.stage === "Won" && deal.close_date > today;
}

/** Shows the prompt as a toast if the deal was just won with a future close date. */
export function promptWonCloseDate(deal: Deal, onChanged: () => void): void {
  if (!needsCloseDatePrompt(deal)) return;
  toast.custom(
    (toastId) => (
      <WonCloseDatePrompt
        closeDate={deal.close_date}
        onKeep={() => toast.dismiss(toastId)}
        onSetToday={() => {
          toast.dismiss(toastId);
          apiRequest<Deal>(`/deals/${deal.id}`, { method: "PATCH", body: { close_date: todayIso() } })
            .then(() => {
              toast.success("Close date set to today");
              onChanged();
            })
            .catch((error) => toast.error(errorMessage(error)));
        }}
      />
    ),
    { duration: 15000 },
  );
}
