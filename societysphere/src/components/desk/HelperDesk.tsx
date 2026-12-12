import { Ban, CalendarDays, KeyRound, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { helpersApi, helpLabel, type Lookup } from "@/api/helpers";
import { useStore } from "@/api/store";
import { helpersStore } from "@/api/stores";
import { Button } from "@/components/ui/Button";
import { SearchInput, TextField } from "@/components/ui/Fields";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { clock } from "@/lib/format";
import type { DailyHelper } from "@/types/domain";
import { AttendanceDrawer } from "./AttendanceDrawer";
import { HelperStatus } from "./HelperStatus";

type Filter = "all" | "inside" | "not_arrived" | "left";

/**
 * Maids, cooks and drivers who come every day. The guard types the code the helper shows;
 * the office can see everyone, open their attendance, and bar someone from the society.
 */
export function HelperDesk({ mode }: { mode: "guard" | "admin" }) {
  const { toast } = useToast();
  const helpers = useStore(helpersStore);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<DailyHelper | null>(null);
  const [barring, setBarring] = useState<DailyHelper | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return helpers
      .filter((h) => filter === "all" || h.today === filter)
      .filter((h) => !q || h.name.toLowerCase().includes(q) || h.flats.some((f) => f.toLowerCase().includes(q)) || helpLabel(h.kind).toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [helpers, filter, query]);
  const count = (f: Filter) => (f === "all" ? helpers.length : helpers.filter((h) => h.today === f).length);

  return (
    <>
      <PageHeader
        title="Daily help"
        description={mode === "guard" ? "Maids, cooks, drivers and others who come every day. Type the code they show you to check them in or out." : "Everyone who works in the society's homes, and when they come. You can open attendance or bar someone."}
      />
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Registered" value={helpers.length} />
        <StatTile label="Inside now" value={count("inside")} accent />
        <StatTile label="Not arrived yet" value={count("not_arrived")} />
      </div>

      {mode === "guard" && <CodeDesk />}

      <div className="mt-6 mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Name, type or flat" label="Search daily help" className="w-full max-w-xs" />
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: count("all") },
            { value: "inside", label: "Inside", count: count("inside") },
            { value: "not_arrived", label: "Not arrived", count: count("not_arrived") },
            { value: "left", label: "Left", count: count("left") },
          ]}
        />
      </div>

      <Panel flush>
        {rows.length === 0 ? (
          <EmptyState title="No one here" text={helpers.length === 0 ? "Residents add their daily help from their own Daily help page." : "Nothing matches that search."} />
        ) : (
          <ul className="divide-y divide-line/70">
            {rows.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                    <UserRound className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">
                      {h.name} <span className="font-normal text-ink-soft">· {helpLabel(h.kind)}</span>
                    </p>
                    <p className="text-[13px] text-ink-soft">Works for {h.flats.length ? h.flats.join(", ") : "no flat yet"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <HelperStatus h={h} />
                  {mode === "admin" && (
                    <>
                      <Button size="sm" icon={CalendarDays} onClick={() => setOpen(h)}>Attendance</Button>
                      <Button size="sm" icon={Ban} aria-label={`Bar ${h.name}`} onClick={() => setBarring(h)}>Bar</Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AttendanceDrawer helper={open} onClose={() => setOpen(null)} />
      <ConfirmDialog
        open={Boolean(barring)}
        onClose={() => setBarring(null)}
        title="Bar this helper?"
        body={`${barring?.name ?? ""} will be removed from every home they work for, and their gate code stops working.`}
        confirmLabel="Bar from society"
        onConfirm={() => barring && helpersApi.remove(barring.id).then(() => toast(`${barring.name} barred`))}
      />
    </>
  );
}

/** Type the six digits, see who it is, then check them in or out. */
function CodeDesk() {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Lookup>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const lookup = async () => {
    setError(undefined);
    setFound(undefined);
    setBusy(true);
    try {
      setFound(await helpersApi.lookup(code));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not look that code up.");
    } finally {
      setBusy(false);
    }
  };
  const check = async () => {
    if (!found) return;
    setBusy(true);
    try {
      toast(await helpersApi.check(code, found.next));
      setCode("");
      setFound(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record that.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="mt-6" title="Check in with a code" description="The helper shows a six digit code on their phone or a card. It changes every day.">
      <form
        className="flex flex-wrap items-start gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void lookup();
        }}
      >
        <TextField
          className="w-full max-w-[14rem]"
          label="Gate code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
            setFound(undefined);
            setError(undefined);
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="6 digits"
          error={error}
        />
        <Button type="submit" className="mt-[1.65rem]" icon={KeyRound} disabled={code.length !== 6 || busy}>
          Look up
        </Button>
      </form>
      {found && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink p-4">
          <div>
            <p className="text-[17px] font-semibold">
              {found.helper.name} <span className="font-normal text-ink-soft">· {helpLabel(found.helper.kind)}</span>
            </p>
            <p className="text-[13.5px] text-ink-soft">
              Works for {found.helper.flats.join(", ") || "no flat yet"}
              {found.inside && found.since ? ` · inside since ${clock(found.since)}` : ""}
            </p>
            {found.todayCode && <p className="mt-1 text-[13px] font-medium">That was an old code. Today's code is {found.todayCode}.</p>}
          </div>
          <Button variant="primary" onClick={check} disabled={busy}>
            {found.next === "in" ? "Check in" : "Check out"}
          </Button>
        </div>
      )}
    </Panel>
  );
}
