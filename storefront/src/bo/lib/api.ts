/**
 * Backoffice API client.
 * Browser fetches go through the storefront /p proxy to avoid local/dev CORS
 * allowlist drift. Server-side callers can still use the API worker directly.
 */

export function apiBaseUrl(): string {
  if (typeof window !== "undefined") return "/p";
  return (
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    process.env.API_PROXY_URL?.trim() ||
    "http://localhost:8787"
  );
}

/** True when using Workers API (JWT auth). Always true when API is the backend. */
export function useWorkersApi(): boolean {
  return true;
}

let authTokenGetter: (() => Promise<string | null>) | null = null;

export function setAuthTokenGetter(getter: (() => Promise<string | null>) | null) {
  authTokenGetter = getter;
}

async function authHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const h: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...extra,
  };
  if (authTokenGetter) {
    const token = await authTokenGetter();
    if (token) h["Authorization"] = `Bearer ${token}`;
  }
  return h;
}

export async function apiGet<T>(path: string): Promise<{ status: number; data: T }> {
  const url = `${apiBaseUrl()}${path}`.replace(/([^:]\/)\/+/g, "$1");
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: await authHeaders(),
  });
  let data: T | null = null;
  try {
    data = (await res.json()) as T;
  } catch {
    data = null;
  }
  return { status: res.status, data: data as T };
}

export async function apiGetWithParams<T>(
  path: string,
  params: Record<string, string | number | undefined>
): Promise<{ status: number; data: T }> {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") search.set(k, String(v));
  }
  const qs = search.toString();
  const fullPath = qs ? `${path}?${qs}` : path;
  return apiGet<T>(fullPath);
}

/** Fetch binary/blob (e.g. CSV, XML) with auth. Returns raw Response. */
export async function apiGetBlob(
  path: string,
  params?: Record<string, string | number | undefined>,
  accept?: string
): Promise<Response> {
  const search = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") search.set(k, String(v));
    }
  }
  const qs = search.toString();
  const fullPath = qs ? `${path}?${qs}` : path;
  const url = `${apiBaseUrl()}${fullPath}`.replace(/([^:]\/)\/+/g, "$1");
  return fetch(url, {
    method: "GET",
    credentials: "include",
    headers: await authHeaders({ Accept: accept ?? "text/csv" }),
  });
}

export async function apiPatch<T>(
  path: string,
  body: unknown
): Promise<{ status: number; data: T }> {
  const url = `${apiBaseUrl()}${path}`.replace(/([^:]\/)\/+/g, "$1");
  const res = await fetch(url, {
    method: "PATCH",
    credentials: "include",
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });
  let data: T | null = null;
  try {
    data = (await res.json()) as T;
  } catch {
    data = null;
  }
  return { status: res.status, data: data as T };
}

export async function apiPost<T>(path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const url = `${apiBaseUrl()}${path}`.replace(/([^:]\/)\/+/g, "$1");
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: await authHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data: T | null = null;
  try {
    data = (await res.json()) as T;
  } catch {
    data = null;
  }
  return { status: res.status, data: data as T };
}

export async function apiDelete(path: string): Promise<{ status: number; data: unknown }> {
  const url = `${apiBaseUrl()}${path}`.replace(/([^:]\/)\/+/g, "$1");
  const res = await fetch(url, {
    method: "DELETE",
    credentials: "include",
    headers: await authHeaders(),
  });
  // 204 No Content has no body - parsing JSON would throw
  if (res.status === 204) return { status: 204, data: null };
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

/** POST FormData (e.g. file upload). Omits Content-Type so browser sets multipart boundary. */
export async function apiPostFormData<T>(path: string, formData: FormData): Promise<{ status: number; data: T }> {
  const url = `${apiBaseUrl()}${path}`.replace(/([^:]\/)\/+/g, "$1");
  const headers: Record<string, string> = { Accept: "application/json" };
  if (authTokenGetter) {
    const token = await authTokenGetter();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers,
    body: formData,
  });
  let data: T | null = null;
  try {
    data = (await res.json()) as T;
  } catch {
    data = null;
  }
  return { status: res.status, data: data as T };
}
