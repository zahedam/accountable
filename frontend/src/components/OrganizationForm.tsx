import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useIndustries, useSaveRecord } from "../api/hooks";
import type { Organization } from "../api/types";
import { organizationSchema, type OrganizationFormValues } from "../forms/schemas";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { applyServerErrors } from "./formErrors";

type OrganizationFormProps = {
  open: boolean;
  organization?: Organization | null;
  onClose: () => void;
  onSaved?: (organization: Organization) => void;
};

function toValues(organization?: Organization | null): OrganizationFormValues {
  return {
    name: organization?.name ?? "",
    website: organization?.website ?? "",
    industry: organization?.industry ?? "",
    notes: organization?.notes ?? "",
  };
}

export function OrganizationForm({ open, organization, onClose, onSaved }: OrganizationFormProps) {
  const save = useSaveRecord("organization");
  const industries = useIndustries();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, reset, setError, formState } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: toValues(organization),
  });

  useEffect(() => {
    if (open) {
      reset(toValues(organization));
      setFormError(null);
    }
  }, [open, organization, reset]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    save.mutate(
      {
        id: organization?.id,
        input: {
          name: values.name,
          website: values.website || null,
          industry: values.industry || null,
          notes: values.notes || null,
        },
      },
      {
        onSuccess: (saved) => {
          toast.success(organization ? "Organization saved" : `${saved.name} added`);
          onSaved?.(saved);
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
      title={organization ? "Edit organization" : "Add organization"}
      footer={
        <>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="organization-form" className="button button-primary" disabled={save.isPending}>
            Save
          </button>
        </>
      }
    >
      <form id="organization-form" className="form" onSubmit={onSubmit} noValidate>
        {formError && <div className="form-error">{formError}</div>}
        <Field label="Name" error={errors.name?.message}>
          <input className="input" autoFocus {...register("name")} />
        </Field>
        <Field label="Website" error={errors.website?.message}>
          <input className="input" placeholder="acme.com" {...register("website")} />
        </Field>
        <Field label="Industry" error={errors.industry?.message}>
          <input className="input" list="industry-suggestions" {...register("industry")} />
        </Field>
        <datalist id="industry-suggestions">
          {(industries.data ?? []).map((industry) => (
            <option key={industry} value={industry} />
          ))}
        </datalist>
        <Field label="Notes" error={errors.notes?.message}>
          <textarea className="textarea" {...register("notes")} />
        </Field>
      </form>
    </Drawer>
  );
}
