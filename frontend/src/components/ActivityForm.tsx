// Log or edit a note, call or email, with an optional follow-up date (R40).
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSaveActivity } from "../api/hooks";
import type { Activity, UserActivityType } from "../api/types";
import { activitySchema, type ActivityFormValues } from "../forms/schemas";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { applyServerErrors } from "./formErrors";

export const ACTIVITY_TYPE_LABEL: Record<UserActivityType, string> = { note: "Note", call: "Call", email: "Email" };

type ActivityFormProps = {
  open: boolean;
  /** What the new activity is logged on. Ignored when editing. */
  target: { contactId?: number; dealId?: number };
  activity?: Activity | null;
  onClose: () => void;
};

function toValues(activity?: Activity | null): ActivityFormValues {
  return {
    type: activity && activity.type !== "stage_change" ? activity.type : "note",
    description: activity?.description ?? "",
    occurred_at: (activity?.occurred_at ?? format(new Date(), "yyyy-MM-dd'T'HH:mm")).slice(0, 16),
    follow_up_date: activity?.follow_up_date ?? "",
  };
}

export function ActivityForm({ open, target, activity, onClose }: ActivityFormProps) {
  const save = useSaveActivity();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, reset, setError, formState } = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: toValues(activity),
  });

  const [defaultOccurredAt, setDefaultOccurredAt] = useState("");

  useEffect(() => {
    if (open) {
      const values = toValues(activity);
      reset(values);
      setDefaultOccurredAt(values.occurred_at);
      setFormError(null);
    }
  }, [open, activity, reset]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    // Left at its default (this minute), "When" means now, to the second, so it sorts after anything logged a moment ago.
    const untouched = !activity && values.occurred_at === defaultOccurredAt;
    const common = {
      type: values.type,
      description: values.description,
      occurred_at: untouched ? format(new Date(), "yyyy-MM-dd'T'HH:mm:ss") : `${values.occurred_at}:00`.slice(0, 19),
      follow_up_date: values.follow_up_date || null,
    };
    const input = activity
      ? common
      : { ...common, contact_id: target.contactId ?? null, deal_id: target.dealId ?? null };
    save.mutate(
      { id: activity?.id, input },
      {
        onSuccess: () => {
          toast.success(activity ? "Activity saved" : "Activity logged");
          onClose();
        },
        onError: (error) => setFormError(applyServerErrors(error, setError)),
      },
    );
  });

  const errors = formState.errors;
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={activity ? "Edit activity" : "Log activity"}
      footer={
        <>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="activity-form" className="button button-primary" disabled={save.isPending}>
            Save
          </button>
        </>
      }
    >
      <form id="activity-form" className="form" onSubmit={onSubmit} noValidate>
        {formError && <div className="form-error">{formError}</div>}
        <Field label="Type" error={errors.type?.message}>
          <select className="select" {...register("type")}>
            {(Object.keys(ACTIVITY_TYPE_LABEL) as UserActivityType[]).map((type) => (
              <option key={type} value={type}>
                {ACTIVITY_TYPE_LABEL[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <textarea className="textarea" autoFocus {...register("description")} />
        </Field>
        <div className="form-row">
          <Field label="When" error={errors.occurred_at?.message}>
            <input className="input" type="datetime-local" {...register("occurred_at")} />
          </Field>
          <Field label="Follow-up date" error={errors.follow_up_date?.message} hint="Optional. Shows on the dashboard until done.">
            <input className="input" type="date" {...register("follow_up_date")} />
          </Field>
        </div>
      </form>
    </Drawer>
  );
}
