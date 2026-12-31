// One fetch helper for the browser and the server.
// Browser: same-origin /api (proxied to the API by next.config rewrites), cookies included.
// Server: straight to API_URL.
import type { ApiError } from "@eventsphere/shared";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errorCode?: string,
    readonly messages: string[] = [message],
  ) {
    super(message);
  }
}

const base = () => (typeof window === "undefined" ? (process.env.API_URL ?? "http://localhost:4000") : "/api");

/** Uploaded files are stored as /uploads/...; the browser loads them through the proxy. */
function normalize<T>(value: T): T {
  if (typeof value === "string") return (value.startsWith("/uploads/") ? `/api${value}` : value) as T;
  if (Array.isArray(value)) return value.map(normalize) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)])) as T;
  }
  return value;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(`${base()}${path}`, {
    ...rest,
    credentials: "include",
    headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => undefined);
  if (!res.ok) {
    const err = (body ?? {}) as Partial<ApiError>;
    const list = Array.isArray(err.message) ? err.message : [err.message ?? `Request failed (${res.status})`];
    throw new ApiRequestError(res.status, list[0], err.errorCode, list);
  }
  return normalize(body as T);
}

/** Turns API validation messages ("field: message") into a field -> message map for forms. */
export function fieldErrorsFrom(err: unknown): Record<string, string> {
  if (!(err instanceof ApiRequestError)) return { form: "Something went wrong. Check your connection and try again." };
  const out: Record<string, string> = {};
  for (const m of err.messages) {
    const match = /^([\w.]+): (.+)$/.exec(m);
    if (match) out[match[1]] ??= match[2];
    else out.form ??= m;
  }
  return out;
}
