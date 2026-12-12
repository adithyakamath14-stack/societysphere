import { record } from "./log";
import { getToken } from "./token";

/**
 * The one place the frontend talks to the Express backend.
 * Every page imports from `@/api/...`, never calls fetch directly.
 * In development Vite forwards `/api` to http://localhost:5000 (see vite.config.ts), so there is no CORS to set up.
 */
export const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized: (() => void) | null = null;
/** The session module registers what to do when the server says the token is no longer valid. */
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

type Init = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

/** Backend errors arrive as { message } or as { errors: [{ msg }] }. Show the first readable one. */
function messageFrom(data: unknown, status: number): string {
  const d = data as { message?: string; errors?: { msg?: string }[] } | null;
  if (d?.message) return d.message;
  const first = d?.errors?.find((e) => e.msg)?.msg;
  if (first) return first;
  if (status === 429) return "Too many tries. Wait a moment and try again.";
  return `Something went wrong (error ${status}). Try again.`;
}

/** One short line for the log: the server's message, or how many rows came back ("12 visitors"). */
function summarise(data: unknown): string | undefined {
  const d = data as Record<string, unknown> | null;
  if (!d) return undefined;
  if (typeof d.message === "string") return d.message;
  const list = Object.entries(d).find(([, v]) => Array.isArray(v));
  return list ? `${(list[1] as unknown[]).length} ${list[0]}` : undefined;
}

export async function request<T = Record<string, unknown>>(path: string, init: Init = {}): Promise<T> {
  const token = getToken();
  const method = init.method ?? "GET";
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    record({ method, path, status: 0, ms: ms(), body: init.body, message: "Cannot reach the server" });
    throw new ApiError("Cannot reach the server. Check that the backend is running on port 5000.", 0);
  }
  const data = await res.json().catch(() => null);
  record({ method, path, status: res.status, ms: ms(), body: init.body, message: res.ok ? summarise(data) : messageFrom(data, res.status) });
  if (!res.ok || (data && (data as { success?: boolean }).success === false)) {
    if (res.status === 401 && token && !path.startsWith("/auth/login")) onUnauthorized?.();
    throw new ApiError(messageFrom(data, res.status), res.status);
  }
  return data as T;
}

/** Fake network delay so loading states are visible while we use sample data. */
export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
