const BASE_URL = ((typeof window !== "undefined"
  ? window.location.origin
  : process.env.NEXT_PUBLIC_SITE_URL) || process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  issues?: unknown[];

  constructor(status: number, message: string, issues?: unknown[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
  }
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
    let body: { error?: string; issues?: unknown[] } = {};
    try {
      body = await res.json();
    } catch {}
    throw new ApiError(
      res.status,
      body.error ?? `Request failed (${res.status})`,
      body.issues
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}
