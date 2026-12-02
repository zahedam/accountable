import { useState } from "react";
import { useContactOptions, useOrganizationOptions } from "../api/hooks";
import { Combobox, type ComboboxOption } from "./Combobox";

type PickerProps = {
  id?: string;
  value: ComboboxOption | null;
  onChange: (option: ComboboxOption | null) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function OrganizationPicker(props: PickerProps) {
  const [query, setQuery] = useState("");
  const options = useOrganizationOptions(query);
  return (
    <Combobox
      {...props}
      placeholder="Search organizations"
      clearLabel="Clear organization"
      options={(options.data ?? []).map((option) => ({ id: option.id, label: option.name }))}
      onQueryChange={setQuery}
    />
  );
}

/** Lists contacts at the deal's organization first. */
export function ContactPicker({ organizationId, ...props }: PickerProps & { organizationId: number | null }) {
  const [query, setQuery] = useState("");
  const options = useContactOptions(query, organizationId);
  return (
    <Combobox
      {...props}
      placeholder="Search contacts"
      clearLabel="Clear main contact"
      options={(options.data ?? []).map((option) => ({
        id: option.id,
        label: option.name,
        detail: option.organization_name,
      }))}
      onQueryChange={setQuery}
    />
  );
}
