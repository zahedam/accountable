// R30: an organization's details, contacts, deals and summary figures.
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useOrganization } from "../api/hooks";
import { LateBadge, StageBadge, StatusBadge } from "../components/Badges";
import { ContactForm } from "../components/ContactForm";
import { DealForm } from "../components/DealForm";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { OrganizationForm } from "../components/OrganizationForm";
import { DetailList, RecordHeader, RecordLoadState, Section } from "../components/RecordPage";
import { formatDate, formatMoney } from "../lib/format";
import { websiteHref } from "../lib/links";

export default function OrganizationDetail() {
  const organizationId = Number(useParams().organizationId);
  const navigate = useNavigate();
  const { data: organization, error } = useOrganization(organizationId);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);

  if (!organization) return <RecordLoadState error={error} kind="organization" listPath="/organizations" />;
  const asOption = { id: organization.id, label: organization.name };

  return (
    <>
      <RecordHeader
        backTo="/organizations"
        backLabel="Organizations"
        title={organization.name}
        subtitle={
          <>
            {organization.industry && <span>{organization.industry}</span>}
            {organization.industry && organization.website && <span aria-hidden="true">·</span>}
            {organization.website && (
              <a className="link" href={websiteHref(organization.website)} target="_blank" rel="noreferrer">
                {organization.website}
              </a>
            )}
          </>
        }
        actions={
          <>
            <button type="button" className="button" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> Edit
            </button>
            <button type="button" className="button" onClick={() => setDeleting(true)}>
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          </>
        }
      />

      <div className="summary-figures">
        <div className="panel summary-figure">
          <div className="summary-label">Open pipeline</div>
          <div className="summary-value" data-testid="open-pipeline">{formatMoney(organization.summary.open_pipeline_cents)}</div>
        </div>
        <div className="panel summary-figure">
          <div className="summary-label">Expected revenue</div>
          <div className="summary-value">{formatMoney(organization.summary.expected_revenue_cents)}</div>
        </div>
        <div className="panel summary-figure">
          <div className="summary-label">Revenue won to date</div>
          <div className="summary-value">{formatMoney(organization.summary.won_to_date_cents)}</div>
        </div>
      </div>

      <div className="record-grid">
        <Section title="Details">
          <DetailList
            items={[
              ["Industry", organization.industry],
              [
                "Website",
                organization.website && (
                  <a className="link" href={websiteHref(organization.website)} target="_blank" rel="noreferrer">
                    {organization.website}
                  </a>
                ),
              ],
              ["Notes", organization.notes && <span style={{ whiteSpace: "pre-wrap" }}>{organization.notes}</span>],
            ]}
          />
        </Section>
        <div className="record-stack">
          <Section
            title={`Contacts (${organization.contacts.length})`}
            action={
              <button type="button" className="button button-small" onClick={() => setAddingContact(true)}>
                <Plus size={14} aria-hidden="true" /> Add contact
              </button>
            }
          >
            {organization.contacts.length === 0 ? (
              <p className="muted">No contacts at {organization.name} yet.</p>
            ) : (
              <table className="mini-table" aria-label="Contacts at this organization">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Job title</th>
                    <th>Email</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {organization.contacts.map((contact) => (
                    <tr key={contact.id} onClick={() => navigate(`/contacts/${contact.id}`)}>
                      <td className="cell-strong">{contact.name}</td>
                      <td>{contact.job_title}</td>
                      <td>{contact.email}</td>
                      <td>
                        <StatusBadge status={contact.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
          <Section
            title={`Deals (${organization.deals.length})`}
            action={
              <button type="button" className="button button-small" onClick={() => setAddingDeal(true)}>
                <Plus size={14} aria-hidden="true" /> Add deal
              </button>
            }
          >
            {organization.deals.length === 0 ? (
              <p className="muted">No deals with {organization.name} yet.</p>
            ) : (
              <table className="mini-table" aria-label="Deals with this organization">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Stage</th>
                    <th className="align-right">Value</th>
                    <th>Close date</th>
                  </tr>
                </thead>
                <tbody>
                  {organization.deals.map((deal) => (
                    <tr key={deal.id} onClick={() => navigate(`/deals/${deal.id}`)}>
                      <td className="cell-strong">{deal.name}</td>
                      <td>
                        <StageBadge stage={deal.stage} />
                      </td>
                      <td className="align-right mono">{formatMoney(deal.value_cents)}</td>
                      <td className="mono">
                        <span className={deal.is_late ? "late-text" : undefined}>{formatDate(deal.close_date)}</span>{" "}
                        {deal.is_late && <LateBadge />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
      </div>

      <OrganizationForm open={editing} organization={organization} onClose={() => setEditing(false)} />
      <ContactForm open={addingContact} initialOrganization={asOption} onClose={() => setAddingContact(false)} />
      <DealForm open={addingDeal} initialOrganization={asOption} onClose={() => setAddingDeal(false)} />
      <DeleteRecordDialog
        kind="organization"
        recordId={deleting ? organization.id : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/organizations")}
      />
    </>
  );
}
