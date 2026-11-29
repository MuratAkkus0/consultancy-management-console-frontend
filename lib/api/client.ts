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

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.headers) {
    Object.assign(headers, options.headers);
  }

  const res = await fetch(url, {
    credentials: "include",
    headers,
    ...options,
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
