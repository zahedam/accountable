// Asks before deleting, naming the record and what happens to linked records (R15).
import { toast } from "sonner";
import { errorMessage } from "../api/client";
import { useDeleteImpact, useDeleteRecord, type RecordKind } from "../api/hooks";
import type { DeleteImpact } from "../api/types";
import { contactDeleteMessage, dealDeleteMessage, organizationDeleteMessage } from "../lib/deleteMessages";
import { ConfirmDialog } from "./ConfirmDialog";

type DeleteRecordDialogProps = {
  kind: RecordKind;
  recordId: number | null;
  onClose: () => void;
  onDeleted?: () => void;
};

function messageFor(kind: RecordKind, impact: unknown) {
  if (kind === "organization") return organizationDeleteMessage(impact as DeleteImpact["organization"]);
  if (kind === "contact") return contactDeleteMessage(impact as DeleteImpact["contact"]);
  return dealDeleteMessage(impact as DeleteImpact["deal"]);
}

export function DeleteRecordDialog({ kind, recordId, onClose, onDeleted }: DeleteRecordDialogProps) {
  const impact = useDeleteImpact(kind, recordId);
  const deleteRecord = useDeleteRecord(kind);
  const message = impact.data ? messageFor(kind, impact.data) : { title: "Delete?", body: "Checking linked records" };

  const confirm = () => {
    if (recordId === null) return;
    deleteRecord.mutate(recordId, {
      onSuccess: () => {
        toast.success(`${message.title.replace(/^Delete /, "").replace(/\?$/, "")} deleted`);
        onClose();
        onDeleted?.();
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  return (
    <ConfirmDialog
      open={recordId !== null}
      onOpenChange={(open) => !open && onClose()}
      title={message.title}
      body={message.body}
      confirmLabel="Delete"
      onConfirm={confirm}
      busy={!impact.data || deleteRecord.isPending}
    />
  );
}
