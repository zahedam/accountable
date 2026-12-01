import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, errorMessage } from "../api/client";

/** Puts the server's field messages next to the fields; returns a message for anything else. */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap: Record<string, Path<T>> = {},
): string | null {
  if (error instanceof ApiError && error.status === 422) {
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      setError(fieldMap[field] ?? (field as Path<T>), { type: "server", message });
    }
    return null;
  }
  return errorMessage(error);
}
