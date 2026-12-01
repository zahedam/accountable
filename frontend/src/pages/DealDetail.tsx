// R32: a deal's details, a stage stepper that changes the stage on click, and its timeline.
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "../api/client";
import { useDeal, useDealTimeline, useRefreshAll, useSaveRecord } from "../api/hooks";
import type { Deal } from "../api/types";
import { ActivityForm } from "../components/ActivityForm";
import { LateBadge, StageBadge, StageDot } from "../components/Badges";
import { DealForm } from "../components/DealForm";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { DetailList, RecordHeader, RecordLoadState, Section } from "../components/RecordPage";
import { Timeline } from "../components/Timeline";
import { promptWonCloseDate } from "../components/WonCloseDatePrompt";
import { STAGES, type Stage } from "../lib/deals";
import { formatDate, formatMoney, formatPercent } from "../lib/format";

function StageStepper({ deal, onNeedsOrganization }: { deal: Deal; onNeedsOrganization: () => void }) {
  const save = useSaveRecord("deal");
  const refreshAll = useRefreshAll();
  const moveTo = (stage: Stage) => {
    if (stage === deal.stage || save.isPending) return;
    if (deal.organization_id === null) {
      toast.error("Choose an organization for this deal first.");
      onNeedsOrganization();
      return;
    }
    save.mutate(
      { id: deal.id, input: { stage } },
      {
        onSuccess: (saved) => {
          toast.success(`Moved to ${stage}`);
          promptWonCloseDate(saved as Deal, () => void refreshAll());
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };
  return (
    <nav className="stepper" aria-label="Stage">
      {STAGES.map((stage) => (
        <button
          key={stage}
          type="button"
          className="step"
          aria-current={stage === deal.stage ? "step" : undefined}
          onClick={() => moveTo(stage)}
        >
          <StageDot stage={stage} />
          {stage}
        </button>
      ))}
    </nav>
  );
}

export default function DealDetail() {
  const dealId = Number(useParams().dealId);
  const navigate = useNavigate();
  const { data: deal, error } = useDeal(dealId);
  const timeline = useDealTimeline(dealId);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);

  if (!deal) return <RecordLoadState error={error} kind="deal" listPath="/deals" />;

  const organizationLink = deal.organization_id ? (
    <Link className="link" to={`/organizations/${deal.organization_id}`}>
      {deal.organization_name}
    </Link>
  ) : null;
  const contactLink = deal.main_contact_id ? (
    <Link className="link" to={`/contacts/${deal.main_contact_id}`}>
      {deal.main_contact_name}
    </Link>
  ) : null;

  return (
    <>
      <RecordHeader
        backTo="/deals"
        backLabel="Deals"
        title={deal.name}
        badges={
          <>
            <StageBadge stage={deal.stage} />
            {deal.is_late && <LateBadge />}
          </>
        }
        subtitle={
          <>
            {organizationLink ?? <span className="muted">No organization</span>}
            {contactLink && <span aria-hidden="true">·</span>}
            {contactLink}
          </>
        }
        actions={
          <>
            <button type="button" className="button button-primary" onClick={() => setLogging(true)}>
              <Plus size={15} aria-hidden="true" /> Log activity
            </button>
            <button type="button" className="button" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> Edit
            </button>
            <button type="button" className="button" onClick={() => setDeleting(true)}>
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          </>
        }
      />

      <section className="panel section" style={{ marginBottom: 16 }}>
        <StageStepper deal={deal} onNeedsOrganization={() => setEditing(true)} />
      </section>

      <div className="record-grid">
        <Section title="Details">
          <DetailList
            items={[
              ["Stage", deal.stage],
              ["Value", <span className="mono">{formatMoney(deal.value_cents)}</span>],
              ["Probability", <span className="mono">{formatPercent(deal.probability)}</span>],
              ["Expected revenue", <span className="mono">{formatMoney(deal.expected_revenue_cents)}</span>],
              [
                "Close date",
                <span className={`mono${deal.is_late ? " late-text" : ""}`}>{formatDate(deal.close_date)}</span>,
              ],
              ["Organization", organizationLink],
              ["Main contact", contactLink],
            ]}
          />
        </Section>
        <Section title="Timeline">
          {timeline.data ? (
            <Timeline
              entries={timeline.data}
              logTarget={{ dealId: deal.id }}
              emptyMessage="Nothing logged yet. Use Log activity to add a note, call or email."
            />
          ) : (
            <p className="muted">Loading timeline</p>
          )}
        </Section>
      </div>

      <DealForm open={editing} deal={deal} onClose={() => setEditing(false)} />
      <ActivityForm open={logging} target={{ dealId: deal.id }} onClose={() => setLogging(false)} />
      <DeleteRecordDialog
        kind="deal"
        recordId={deleting ? deal.id : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/deals")}
      />
    </>
  );
}
