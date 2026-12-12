import { createStore } from "./store";

/** What each HTTP verb means for the data. This is the CRUD vocabulary the panel shows. */
export type Crud = "Create" | "Read" | "Update" | "Delete";
const CRUD: Record<string, Crud> = { POST: "Create", GET: "Read", PUT: "Update", PATCH: "Update", DELETE: "Delete" };

export type LogEntry = {
  id: number;
  at: number;
  method: string;
  path: string;
  crud: Crud;
  status: number;
  ok: boolean;
  ms: number;
  /** What was sent, with passwords and tokens hidden. */
  body?: string;
  /** What the server said back. */
  message?: string;
};

const MAX = 80;
export const logStore = createStore<LogEntry[]>([]);
export const clearLog = () => logStore.set([]);

let nextId = 1;
let quiet = 0;

/** Background refreshes read data on a timer. They are left out of the log so the person's own actions stand out. */
export async function withQuiet<T>(fn: () => Promise<T>): Promise<T> {
  quiet += 1;
  try {
    return await fn();
  } finally {
    quiet -= 1;
  }
}

const HIDDEN = /pass|token|otp/i;
function show(body: unknown): string | undefined {
  if (body === undefined) return undefined;
  const clean = (v: unknown): unknown => (v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, HIDDEN.test(k) ? "***" : clean(x)])) : v);
  const text = JSON.stringify(clean(body), null, 1);
  return text.length > 600 ? `${text.slice(0, 600)}...` : text;
}

export function record(e: { method: string; path: string; status: number; ms: number; body?: unknown; message?: string }) {
  if (quiet > 0 && e.method === "GET") return;
  const entry: LogEntry = { id: nextId++, at: Date.now(), method: e.method, path: e.path.split("?")[0], crud: CRUD[e.method] ?? "Read", status: e.status, ok: e.status >= 200 && e.status < 300, ms: e.ms, body: show(e.body), message: e.message };
  logStore.set((all) => [entry, ...all].slice(0, MAX));
}
