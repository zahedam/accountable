// A small fetch wrapper. Errors come back as ApiError, with field messages for forms on a 422.

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldErrors;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type QueryValue = string | number | boolean | null | undefined;

export function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

async function readError(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // not JSON
  }
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (response.status === 422 && Array.isArray(detail)) {
    const fieldErrors: FieldErrors = {};
    for (const item of detail as { field: string; message: string }[]) {
      fieldErrors[item.field] = item.message;
    }
    const first = Object.values(fieldErrors)[0] ?? "Check the highlighted fields";
    return new ApiError(422, first, fieldErrors);
  }
  if (typeof detail === "string") {
    return new ApiError(response.status, detail);
  }
  if (response.status >= 500) {
    return new ApiError(response.status, "Something went wrong on the server. Try again.");
  }
  return new ApiError(response.status, `The request failed (${response.status}).`);
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Record<string, QueryValue> } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}${buildQuery(options.query ?? {})}`, {
      method: options.method ?? "GET",
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach Accountable's server. Check it is running.");
  }
  if (!response.ok) {
    throw await readError(response);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Try again.";
}
