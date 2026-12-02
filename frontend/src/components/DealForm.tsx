import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRefreshAll, useSaveRecord } from "../api/hooks";
import type { Deal } from "../api/types";
import { dealSchema, type DealFormValues } from "../forms/schemas";
import { STAGES, STAGE_PROBABILITY, type Stage } from "../lib/deals";
import { centsToDollarInput, parseDollarsToCents } from "../lib/format";
import type { ComboboxOption } from "./Combobox";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { applyServerErrors } from "./formErrors";
import { ContactPicker, OrganizationPicker } from "./Pickers";
import { promptWonCloseDate } from "./WonCloseDatePrompt";

type DealFormProps = {
  open: boolean;
  deal?: Deal | null;
  initialStage?: Stage;
  initialOrganization?: ComboboxOption | null;
  initialContact?: ComboboxOption | null;
  onClose: () => void;
  onSaved?: (deal: Deal) => void;
};

function toValues(deal: Deal | null | undefined, initialStage: Stage, initialOrganization?: ComboboxOption | null, initialContact?: ComboboxOption | null): DealFormValues {
  const stage = deal?.stage ?? initialStage;
  return {
    name: deal?.name ?? "",
    organization_id: deal ? deal.organization_id : (initialOrganization?.id ?? null),
    main_contact_id: deal ? deal.main_contact_id : (initialContact?.id ?? null),
    stage,
    value: deal ? centsToDollarInput(deal.value_cents) : "",
    probability: String(deal?.probability ?? STAGE_PROBABILITY[stage]),
    close_date: deal?.close_date ?? "",
  };
}

export function DealForm({ open, deal, initialStage = "New", initialOrganization, initialContact, onClose, onSaved }: DealFormProps) {
  const save = useSaveRecord("deal");
  const refreshAll = useRefreshAll();
  const [formError, setFormError] = useState<string | null>(null);
  const [organization, setOrganization] = useState<ComboboxOption | null>(null);
  const [contact, setContact] = useState<ComboboxOption | null>(null);
  const { register, handleSubmit, reset, setError, setValue, watch, formState } = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: toValues(deal, initialStage, initialOrganization, initialContact),
  });

  useEffect(() => {
    if (open) {
      reset(toValues(deal, initialStage, initialOrganization, initialContact));
      setOrganization(
        deal
          ? deal.organization_id
            ? { id: deal.organization_id, label: deal.organization_name ?? "" }
            : null
          : (initialOrganization ?? null),
      );
      setContact(
        deal
          ? deal.main_contact_id
            ? { id: deal.main_contact_id, label: deal.main_contact_name ?? "" }
            : null
          : (initialContact ?? null),
      );
      setFormError(null);
    }
  }, [open, deal, initialStage, initialOrganization, initialContact, reset]);

  const stage = watch("stage");
  const stageChanged = deal ? stage !== deal.stage : false;

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    save.mutate(
      {
        id: deal?.id,
        input: {
          name: values.name,
          organization_id: values.organization_id,
          main_contact_id: values.main_contact_id,
          stage: values.stage,
          value_cents: parseDollarsToCents(values.value) ?? 0,
          probability: Number(values.probability),
          close_date: values.close_date,
        },
      },
      {
        onSuccess: (saved) => {
          const savedDeal = saved as Deal;
          toast.success(deal ? "Deal saved" : `${savedDeal.name} added`);
          if (deal && deal.stage !== "Won") promptWonCloseDate(savedDeal, () => void refreshAll());
          onSaved?.(savedDeal);
          onClose();
        },
        onError: (error) =>
          setFormError(applyServerErrors(error, setError, { value_cents: "value" })),
      },
    );
  });

  const errors = formState.errors;
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={deal ? "Edit deal" : "Add deal"}
      footer={
        <>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="deal-form" className="button button-primary" disabled={save.isPending}>
            Save
          </button>
        </>
      }
    >
      <form id="deal-form" className="form" onSubmit={onSubmit} noValidate>
        {formError && <div className="form-error">{formError}</div>}
        <Field label="Deal name" error={errors.name?.message}>
          <input className="input" autoFocus {...register("name")} />
        </Field>
        <Field
          label="Organization"
          error={errors.organization_id?.message}
          hint={deal && !deal.organization_id ? "This deal's organization was deleted. Choose one to save." : undefined}
        >
          <OrganizationPicker
            value={organization}
            onChange={(option) => {
              setOrganization(option);
              setValue("organization_id", option?.id ?? null, { shouldDirty: true, shouldValidate: formState.isSubmitted });
            }}
          />
        </Field>
        <Field label="Main contact" error={errors.main_contact_id?.message} hint="Optional. Contacts at the organization are listed first.">
          <ContactPicker
            organizationId={organization?.id ?? null}
            value={contact}
            onChange={(option) => {
              setContact(option);
              setValue("main_contact_id", option?.id ?? null, { shouldDirty: true });
            }}
          />
        </Field>
        <div className="form-row">
          <Field label="Stage" error={errors.stage?.message}>
            <select
              className="select"
              {...register("stage", {
                onChange: (event) => setValue("probability", String(STAGE_PROBABILITY[event.target.value as Stage])),
              })}
            >
              {STAGES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Close date" error={errors.close_date?.message}>
            <input className="input" type="date" {...register("close_date")} />
          </Field>
        </div>
        <div className="form-row">
          <Field label="Value (USD)" error={errors.value?.message}>
            <input className="input mono" inputMode="decimal" placeholder="12500" {...register("value")} />
          </Field>
          <Field
            label="Probability (%)"
            error={errors.probability?.message}
            hint={stageChanged ? `Changing the stage sets it to ${STAGE_PROBABILITY[stage]}%.` : undefined}
          >
            <input className="input mono" inputMode="numeric" readOnly={stageChanged} {...register("probability")} />
          </Field>
        </div>
      </form>
    </Drawer>
  );
}
