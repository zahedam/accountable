// R31: a contact's details, organization, deals where they're the main contact, and timeline.
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useContact, useContactTimeline } from "../api/hooks";
import { LateBadge, StageBadge, StatusBadge } from "../components/Badges";
import { ActivityForm } from "../components/ActivityForm";
import { ContactForm } from "../components/ContactForm";
import { DeleteRecordDialog } from "../components/DeleteRecordDialog";
import { DetailList, RecordHeader, RecordLoadState, Section } from "../components/RecordPage";
import { Timeline } from "../components/Timeline";
import { STATUS_LABEL } from "../lib/deals";
import { formatDate, formatMoney } from "../lib/format";

export default function ContactDetail() {
  const contactId = Number(useParams().contactId);
  const navigate = useNavigate();
  const { data: contact, error } = useContact(contactId);
  const timeline = useContactTimeline(contactId);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);

  if (!contact) return <RecordLoadState error={error} kind="contact" listPath="/contacts" />;

  const organizationLink = contact.organization_id ? (
    <Link className="link" to={`/organizations/${contact.organization_id}`}>
      {contact.organization_name}
    </Link>
  ) : null;

  return (
    <>
      <RecordHeader
        backTo="/contacts"
        backLabel="Contacts"
        title={contact.name}
        badges={<StatusBadge status={contact.status} />}
        subtitle={
          contact.job_title || organizationLink ? (
            <>
              {contact.job_title && <span>{contact.job_title}</span>}
              {contact.job_title && organizationLink && <span>at</span>}
              {organizationLink}
            </>
          ) : undefined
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

      <div className="record-grid">
        <div className="record-stack">
          <Section title="Details">
            <DetailList
              items={[
                ["Email", contact.email && <a className="link" href={`mailto:${contact.email}`}>{contact.email}</a>],
                ["Phone", contact.phone && <span className="mono">{contact.phone}</span>],
                ["Job title", contact.job_title],
                ["Organization", organizationLink],
                ["Status", STATUS_LABEL[contact.status]],
              ]}
            />
          </Section>
          <Section title={`Deals (${contact.deals.length})`}>
            {contact.deals.length === 0 ? (
              <p className="muted">Not the main contact on any deal.</p>
            ) : (
              <table className="mini-table" aria-label="Deals where this is the main contact">
                <tbody>
                  {contact.deals.map((deal) => (
                    <tr key={deal.id} onClick={() => navigate(`/deals/${deal.id}`)}>
                      <td>
                        <div className="cell-strong">{deal.name}</div>
                        <div className="muted mono" style={{ fontSize: 12 }}>
                          {formatMoney(deal.value_cents)} · <span className={deal.is_late ? "late-text" : undefined}>{formatDate(deal.close_date)}</span>
                        </div>
                      </td>
                      <td className="align-right">
                        {deal.is_late && <LateBadge />} <StageBadge stage={deal.stage} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
        </div>
        <Section title="Timeline">
          {timeline.data ? (
            <Timeline
              entries={timeline.data}
              showDealLinks
              logTarget={{ contactId: contact.id }}
              emptyMessage="Nothing logged yet. Use Log activity to add a note, call or email."
            />
          ) : (
            <p className="muted">Loading timeline</p>
          )}
        </Section>
      </div>

      <ContactForm open={editing} contact={contact} onClose={() => setEditing(false)} />
      <ActivityForm open={logging} target={{ contactId: contact.id }} onClose={() => setLogging(false)} />
      <DeleteRecordDialog
        kind="contact"
        recordId={deleting ? contact.id : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/contacts")}
      />
    </>
  );
}
