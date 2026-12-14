// src/lib/api.ts
//
// The one HTTP client for the whole frontend. Every feature calls the
// backend through these helpers.
//
// - Base URL: NEXT_PUBLIC_API_URL (e.g. http://localhost:4000/api)
// - Auth: the access token is kept in memory only and sent as
//   "Authorization: Bearer". The refresh token is an httpOnly cookie that
//   JavaScript cannot read; on a 401 the client refreshes once and retries.
// - Every call resolves to ApiResult<T> = { success, data } | { success, error }
//   and never throws.

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; status?: number };

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "student" | "volunteer" | "admin";
  avatarUrl?: string | null;
}

export interface Session {
  user: SessionUser;
  accessToken: string;
}

// ── Session state (memory only) ──────────────────────────────────────────

let accessToken: string | null = null;
const listeners = new Set<(session: Session | null) => void>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function setSession(session: Session | null): void {
  accessToken = session?.accessToken ?? null;
  listeners.forEach((fn) => fn(session));
}

/** Subscribe to login / refresh / logout. Returns an unsubscribe function. */
export function onSessionChange(fn: (session: Session | null) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

let refreshing: Promise<Session | null> | null = null;

/** Use the refresh cookie to get a new access token. Shared by concurrent callers. */
export function refreshSession(): Promise<Session | null> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Session } | null;
        const session = res.ok && json?.success && json.data ? json.data : null;
        setSession(session);
        return session;
      } catch {
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

// ── Requests ─────────────────────────────────────────────────────────────

type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Send the access token and retry once after refreshing on 401 (default true). */
  auth?: boolean;
  signal?: AbortSignal;
}

export function buildUrl(path: string, query?: Query): string {
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";

async function send<T>(path: string, opts: RequestOptions, retried: boolean): Promise<ApiResult<T>> {
  const auth = opts.auth ?? true;
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  if (opts.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? "GET",
      headers,
      credentials: "include",
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") return { success: false, error: "Request cancelled" };
    return { success: false, error: NETWORK_ERROR };
  }

  if (res.status === 401 && auth && !retried) {
    const session = await refreshSession();
    if (session) return send<T>(path, opts, true);
  }

  const json = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: string }
    | null;

  if (!res.ok || !json || json.success === false) {
    const error =
      json?.error ??
      (res.status === 429
        ? "Too many requests. Please wait a moment and try again."
        : res.status >= 500
          ? "The server had a problem. Please try again."
          : `Request failed (${res.status})`);
    return { success: false, error, status: res.status };
  }

  return { success: true, data: json.data as T };
}

export function apiFetch<T>(path: string, opts: RequestOptions = {}): Promise<ApiResult<T>> {
  return send<T>(path, opts, false);
}

export const api = {
  get: <T>(path: string, query?: Query, opts: Omit<RequestOptions, "method" | "query"> = {}) =>
    apiFetch<T>(path, { ...opts, method: "GET", query }),
  post: <T>(path: string, body?: unknown, opts: Omit<RequestOptions, "method" | "body"> = {}) =>
    apiFetch<T>(path, { ...opts, method: "POST", body }),
  put: <T>(path: string, body?: unknown, opts: Omit<RequestOptions, "method" | "body"> = {}) =>
    apiFetch<T>(path, { ...opts, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, opts: Omit<RequestOptions, "method" | "body"> = {}) =>
    apiFetch<T>(path, { ...opts, method: "PATCH", body }),
  del: <T>(path: string, opts: Omit<RequestOptions, "method"> = {}) =>
    apiFetch<T>(path, { ...opts, method: "DELETE" }),
};

/**
 * Multipart upload with progress (fetch cannot report upload progress).
 * `onProgress` receives 0-100.
 */
export function uploadWithProgress<T>(
  path: string,
  form: FormData,
  onProgress?: (percent: number) => void,
  retried = false,
): Promise<ApiResult<T>> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", buildUrl(path));
    xhr.withCredentials = true;
    if (accessToken) xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => resolve({ success: false, error: NETWORK_ERROR });
    xhr.onload = async () => {
      if (xhr.status === 401 && !retried && (await refreshSession())) {
        resolve(uploadWithProgress<T>(path, form, onProgress, true));
        return;
      }
      let json: { success?: boolean; data?: T; error?: string } | null = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && json?.success) {
        resolve({ success: true, data: json.data as T });
      } else {
        resolve({ success: false, error: json?.error ?? `Upload failed (${xhr.status})`, status: xhr.status });
      }
    };
    xhr.send(form);
  });
}
