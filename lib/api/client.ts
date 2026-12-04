const BASE_URL = ((typeof window !== "undefined"
  ? window.location.origin
  : process.env.NEXT_PUBLIC_SITE_URL) || process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");

// One invalid field from a 400 validation response. `field` is the request
// path joined with dots ("" = the request as a whole); `rule` + `params` let
// the UI translate the message (see lib/formErrors.ts).
export interface ApiFieldError {
  field: string;
  code?: string;
  rule?: string;
  params?: Record<string, string | number | boolean>;
  message: string;
}

export class ApiError extends Error {
  status: number;
  issues?: unknown[];
  fieldErrors?: ApiFieldError[];

  constructor(status: number, message: string, issues?: unknown[], fieldErrors?: ApiFieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
    this.fieldErrors = fieldErrors;
  }
}

function parseFieldErrors(raw: unknown): ApiFieldError[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const errors = raw.filter(
    (e): e is ApiFieldError =>
      !!e && typeof e === "object" && typeof e.field === "string" && typeof e.message === "string"
  );
  return errors.length > 0 ? errors : undefined;
}

// download-url answers 409 when the stored file no longer matches the confirmed
// upload; the backend message tells the user to upload it again.
export function isStoredFileChangedError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 409;
}

// Confirm answers 422 when the stored file does not match the declared
// size/type; the backend has discarded the upload, so it must be done again.
export function isRejectedUploadError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 422;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;

  // Normalize first: Object.assign would drop the entries of a `Headers`
  // instance (they are not own enumerable properties). Plain objects, tuple
  // arrays and `Headers` all work; a caller's Content-Type wins.
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // `headers` goes last: spreading `options` after it would replace the merged
  // headers with the caller's and drop the JSON Content-Type.
  const res = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });

  if (!res.ok) {
    let body: { error?: string; message?: string; issues?: unknown[]; errors?: unknown } = {};
    try {
      body = await res.json();
    } catch {}
    throw new ApiError(
      res.status,
      body.error ?? body.message ?? `Request failed (${res.status})`,
      body.issues,
      parseFieldErrors(body.errors)
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}
