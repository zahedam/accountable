import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSaveRecord } from "../api/hooks";
import type { Contact } from "../api/types";
import { contactSchema, type ContactFormValues } from "../forms/schemas";
import { CONTACT_STATUSES, STATUS_LABEL } from "../lib/deals";
import type { ComboboxOption } from "./Combobox";
import { Drawer } from "./Drawer";
import { Field } from "./Field";
import { applyServerErrors } from "./formErrors";
import { OrganizationPicker } from "./Pickers";

type ContactFormProps = {
  open: boolean;
  contact?: Contact | null;
  initialOrganization?: ComboboxOption | null;
  onClose: () => void;
  onSaved?: (contact: Contact) => void;
};

function toValues(contact?: Contact | null, initialOrganization?: ComboboxOption | null): ContactFormValues {
  return {
    first_name: contact?.first_name ?? "",
    last_name: contact?.last_name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    job_title: contact?.job_title ?? "",
    organization_id: contact ? contact.organization_id : (initialOrganization?.id ?? null),
    status: contact?.status ?? "lead",
  };
}

function organizationOption(contact?: Contact | null, initialOrganization?: ComboboxOption | null) {
  if (contact) {
    return contact.organization_id ? { id: contact.organization_id, label: contact.organization_name ?? "" } : null;
  }
  return initialOrganization ?? null;
}

export function ContactForm({ open, contact, initialOrganization, onClose, onSaved }: ContactFormProps) {
  const save = useSaveRecord("contact");
  const [formError, setFormError] = useState<string | null>(null);
  const [organization, setOrganization] = useState<ComboboxOption | null>(null);
  const { register, handleSubmit, reset, setError, setValue, formState } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: toValues(contact, initialOrganization),
  });

  useEffect(() => {
    if (open) {
      reset(toValues(contact, initialOrganization));
      setOrganization(organizationOption(contact, initialOrganization));
      setFormError(null);
    }
  }, [open, contact, initialOrganization, reset]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    save.mutate(
      {
        id: contact?.id,
        input: {
          first_name: values.first_name,
          last_name: values.last_name || null,
          email: values.email || null,
          phone: values.phone || null,
          job_title: values.job_title || null,
          organization_id: values.organization_id,
          status: values.status,
        },
      },
      {
        onSuccess: (saved) => {
          toast.success(contact ? "Contact saved" : `${saved.name} added`);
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
      title={contact ? "Edit contact" : "Add contact"}
      footer={
        <>
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="contact-form" className="button button-primary" disabled={save.isPending}>
            Save
          </button>
        </>
      }
    >
      <form id="contact-form" className="form" onSubmit={onSubmit} noValidate>
        {formError && <div className="form-error">{formError}</div>}
        <div className="form-row">
          <Field label="First name" error={errors.first_name?.message}>
            <input className="input" autoFocus {...register("first_name")} />
          </Field>
          <Field label="Last name" error={errors.last_name?.message}>
            <input className="input" {...register("last_name")} />
          </Field>
        </div>
        <Field label="Email" error={errors.email?.message}>
          <input className="input" type="email" {...register("email")} />
        </Field>
        <div className="form-row">
          <Field label="Phone" error={errors.phone?.message}>
            <input className="input" type="tel" {...register("phone")} />
          </Field>
          <Field label="Job title" error={errors.job_title?.message}>
            <input className="input" {...register("job_title")} />
          </Field>
        </div>
        <Field
          label="Organization"
          error={errors.organization_id?.message}
          hint="Optional. A new lead can be added without one."
        >
          <OrganizationPicker
            value={organization}
            onChange={(option) => {
              setOrganization(option);
              setValue("organization_id", option?.id ?? null, { shouldDirty: true });
            }}
          />
        </Field>
        <Field label="Status" error={errors.status?.message}>
          <select className="select" {...register("status")}>
            {CONTACT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Drawer>
  );
}
