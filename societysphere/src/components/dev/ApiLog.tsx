import { Activity, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { clearLog, logStore, type Crud, type LogEntry } from "@/api/log";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const TONE: Record<Crud, "ink" | "outline" | "amber" | "neutral"> = { Create: "ink", Read: "outline", Update: "amber", Delete: "neutral" };
const ORDER: Crud[] = ["Create", "Read", "Update", "Delete"];
const time = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });

/** The button for the top bar. It shows how many operations have run since sign-in. */
export function ApiLogButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  const log = useStore(logStore);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label="CRUD log"
      className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-medium transition-colors", open ? "border-ink bg-ink text-paper" : "border-line hover:border-ink")}
    >
      <Activity className="size-4" aria-hidden />
      <span className="hidden sm:inline">CRUD log</span>
      {log.length > 0 && <span className={cn("rounded-full px-1.5 text-[11.5px] tabular-nums", open ? "bg-paper text-ink" : "bg-amber text-ink")}>{log.length}</span>}
    </button>
  );
}

/**
 * A live list of every call the app makes to the backend, named as Create, Read, Update or Delete.
 * It floats over the page without blocking it, so you can click in the app and watch the requests appear.
 */
export function ApiLogPanel({ onClose }: { onClose: () => void }) {
  const log = useStore(logStore);
  const live = useSession()?.mode === "live";
  const [open, setOpen] = useState<number>();
  const count = (c: Crud) => log.filter((e) => e.crud === c).length;

  return (
    <section aria-label="CRUD log" className="fixed right-3 bottom-3 z-40 flex max-h-[min(34rem,70vh)] w-[min(27rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-ink bg-paper shadow-none">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[15px] font-semibold">Live CRUD log</h2>
          <p className="text-[12px] text-ink-soft">{ORDER.map((c) => `${c[0]} ${count(c)}`).join("  ·  ")}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={clearLog} className="h-8 cursor-pointer rounded-lg px-2.5 text-[13px] font-medium hover:bg-paper-2">
            Clear
          </button>
          <button type="button" onClick={onClose} aria-label="Close the CRUD log" className="grid size-8 cursor-pointer place-items-center rounded-lg hover:bg-paper-2">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </header>

      {log.length === 0 ? (
        <p className="px-4 py-6 text-[14px] text-ink-soft">
          {live ? "Nothing yet. Do something in the app, like adding a vehicle, and the request shows up here." : "Sample data makes no network calls, so there is nothing to log. Sign in with a live account to see the requests."}
        </p>
      ) : (
        <ul role="log" aria-live="off" className="min-h-0 flex-1 divide-y divide-line/70 overflow-y-auto">
          {log.map((e) => (
            <Row key={e.id} e={e} open={open === e.id} toggle={() => setOpen(open === e.id ? undefined : e.id)} />
          ))}
        </ul>
      )}
      <p className="border-t border-line px-4 py-2 text-[11.5px] text-ink-soft">POST creates, GET reads, PUT updates, DELETE deletes. Background refreshes are hidden.</p>
    </section>
  );
}

function Row({ e, open, toggle }: { e: LogEntry; open: boolean; toggle: () => void }) {
  return (
    <li>
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left hover:bg-paper-2/70">
        <Badge tone={TONE[e.crud]} className="w-[4.5rem] shrink-0 justify-center">
          {e.crud}
        </Badge>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-[12.5px]">
            {e.method} {e.path}
          </span>
          <span className="block text-[11.5px] text-ink-soft">
            {time(e.at)} · {e.ms} ms
          </span>
        </span>
        <span className={cn("shrink-0 font-mono text-[12.5px] font-semibold", !e.ok && "underline decoration-amber decoration-2 underline-offset-4")}>{e.status || "x"}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-ink-soft transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-2 bg-paper-2/60 px-4 py-3 text-[12.5px]">
          {e.message && (
            <p>
              <span className="font-medium">Server said: </span>
              {e.message}
            </p>
          )}
          {e.body ? (
            <div>
              <p className="font-medium">Sent</p>
              <pre className="mt-1 overflow-x-auto rounded-lg border border-line bg-paper p-2 font-mono text-[12px] whitespace-pre-wrap">{e.body}</pre>
            </div>
          ) : (
            <p className="text-ink-soft">No data was sent with this request.</p>
          )}
        </div>
      )}
    </li>
  );
}
