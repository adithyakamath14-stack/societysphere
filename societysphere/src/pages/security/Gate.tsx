import { UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { visitorsApi } from "@/api/operations";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { visitorsStore } from "@/api/stores";
import { VisitorBadge } from "@/components/common/StatusBadges";
import { Button } from "@/components/ui/Button";
import { SearchInput, SelectField, TextField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { ago, clock } from "@/lib/format";
import type { Visitor, VisitorPurpose } from "@/types/domain";

const PURPOSES: VisitorPurpose[] = ["Guest", "Delivery", "Cab", "Service", "Other"];
const matches = (v: Visitor, q: string) => [v.name, v.phone, v.flatNo, v.vehicle, v.resident].some((x) => x?.toLowerCase().includes(q));

export default function Gate() {
  const { toast } = useToast();
  const demo = useSession()?.mode === "demo";
  const visitors = useStore(visitorsStore);
  const [query, setQuery] = useState("");
  const [walkIn, setWalkIn] = useState(false);
  const [action, setAction] = useState<{ visitor: Visitor; kind: "in" | "out" } | null>(null);

  const q = query.trim().toLowerCase();
  const view = useMemo(() => (q ? visitors.filter((v) => matches(v, q)) : visitors), [visitors, q]);
  const waiting = view.filter((v) => v.status === "waiting");
  const expected = view.filter((v) => v.status === "expected" && !v.expired);
  const inside = view.filter((v) => v.status === "inside");

  return (
    <>
      <PageHeader
        title="Gate desk"
        description="Log who arrives, let approved visitors in, and check them out when they leave."
        actions={
          <Button variant="primary" icon={UserPlus} onClick={() => setWalkIn(true)}>
            Log a walk-in
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Inside now" value={visitors.filter((v) => v.status === "inside").length} />
        <StatTile label="Waiting for a resident" value={visitors.filter((v) => v.status === "waiting").length} accent />
        <StatTile label="Approved, not arrived" value={visitors.filter((v) => v.status === "expected" && !v.expired).length} />
        <StatTile label="Seen today" value={visitors.filter((v) => new Date(v.at).toDateString() === new Date().toDateString()).length} />
      </div>

      <div className="mt-6">
        <SearchInput value={query} onChange={setQuery} placeholder="Find by name, phone, flat or vehicle" label="Find a visitor" className="w-full max-w-md" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Waiting for the resident" description="Logged at the gate. The resident decides.">
          {waiting.length === 0 ? (
            <p className="py-3 text-ink-soft">Nobody is waiting.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {waiting.map((v) => (
                <li key={v.id} className="py-3 first:pt-0">
                  <p className="font-medium">{v.name}</p>
                  <p className="text-[13px] text-ink-soft">
                    For {v.flatNo} ({v.resident}) · {ago(v.at)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => visitorsApi.reject(v.id, "Turned away at the gate").then(() => toast(`${v.name} turned away`))}>
                      Turn away
                    </Button>
                    {demo && (
                      <Button size="sm" variant="ghost" onClick={() => visitorsApi.approve(v.id, "resident").then(() => toast(`${v.resident} approved ${v.name}`))}>
                        Demo: resident approves
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Approved, let in" description="Check them in when they arrive.">
          {expected.length === 0 ? (
            <p className="py-3 text-ink-soft">Nobody expected right now.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {expected.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{v.name}</p>
                    <p className="text-[13px] text-ink-soft">
                      {v.flatNo} · {v.purpose}
                      {v.needsCode ? " · pass code needed" : ""}
                    </p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => setAction({ visitor: v, kind: "in" })}>
                    Check in
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Inside now" description="Check them out as they leave.">
          {inside.length === 0 ? (
            <p className="py-3 text-ink-soft">Nobody is inside.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {inside.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{v.name}</p>
                    <p className="text-[13px] text-ink-soft">
                      {v.flatNo} · since {clock(v.at)}
                    </p>
                  </div>
                  <Button size="sm" onClick={() => setAction({ visitor: v, kind: "out" })}>
                    Check out
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {q && waiting.length + expected.length + inside.length === 0 && (
        <Panel className="mt-6">
          <EmptyState title="Nobody matches" text="Check the spelling, or log them as a walk-in." />
        </Panel>
      )}

      <WalkInModal open={walkIn} onClose={() => setWalkIn(false)} />
      <PassModal action={action} onClose={() => setAction(null)} />
      <span className="sr-only" aria-hidden>{waiting.length}</span>
    </>
  );
}

function PassModal({ action, onClose }: { action: { visitor: Visitor; kind: "in" | "out" } | null; onClose: () => void }) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [stay, setStay] = useState("60");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const v = action?.visitor;

  const submit = async () => {
    if (!action || !v) return;
    setBusy(true);
    setError(undefined);
    try {
      if (action.kind === "in") await visitorsApi.checkIn(v.id, { code, stayMinutes: Number(stay) });
      else await visitorsApi.checkOut(v.id, code);
      toast(action.kind === "in" ? `${v.name} let in` : `${v.name} checked out`);
      setCode("");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not do that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(action)}
      onClose={() => {
        setError(undefined);
        setCode("");
        onClose();
      }}
      title={action?.kind === "in" ? `Check in ${v?.name ?? ""}` : `Check out ${v?.name ?? ""}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Working..." : action?.kind === "in" ? "Let them in" : "Check out"}
          </Button>
        </>
      }
    >
      {v && (
        <div className="space-y-4">
          <p className="text-[14px] text-ink-soft">
            Visiting {v.flatNo} ({v.resident}). <VisitorBadge v={v} />
          </p>
          {v.needsCode ? (
            <TextField label="Pass code" value={code} error={error} onChange={(e) => { setCode(e.target.value); setError(undefined); }} autoComplete="off" hint="Ask the visitor for the 8-character code, or scan their QR." className="font-mono" />
          ) : (
            error && <p className="text-[13px] font-medium">{error}</p>
          )}
          {action?.kind === "in" && (
            <SelectField label="How long will they stay?" value={stay} onChange={(e) => setStay(e.target.value)}>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="120">2 hours</option>
              <option value="240">4 hours</option>
              <option value="720">12 hours</option>
            </SelectField>
          )}
        </div>
      )}
    </Modal>
  );
}

function WalkInModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", phone: "", flatNo: "", purpose: "Guest" as VisitorPurpose, vehicle: "" });
  const [errors, setErrors] = useState<{ name?: string; phone?: string; flatNo?: string }>({});
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...p }));
    setErrors({});
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Enter the visitor's name.";
    if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Enter a 10-digit mobile number.";
    if (!form.flatNo.trim()) next.flatNo = "Which flat are they visiting? For example B-501.";
    if (Object.keys(next).length) return setErrors(next);
    setBusy(true);
    try {
      await visitorsApi.walkIn(form);
      toast(`${form.name.trim()} logged. The resident has been asked.`);
      setForm({ name: "", phone: "", flatNo: "", purpose: "Guest", vehicle: "" });
      onClose();
    } catch (e) {
      setErrors({ flatNo: e instanceof Error ? e.message : "Could not log the visitor." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log a walk-in"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Logging..." : "Ask the resident"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Visitor's name" value={form.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
        <TextField label="Mobile number" value={form.phone} error={errors.phone} inputMode="numeric" onChange={(e) => set({ phone: e.target.value })} />
        <TextField label="Visiting flat" value={form.flatNo} error={errors.flatNo} onChange={(e) => set({ flatNo: e.target.value })} placeholder="B-501" autoComplete="off" />
        <SelectField label="Why are they here?" value={form.purpose} onChange={(e) => set({ purpose: e.target.value as VisitorPurpose })}>
          {PURPOSES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </SelectField>
        <TextField label="Vehicle (optional)" value={form.vehicle} onChange={(e) => set({ vehicle: e.target.value })} autoComplete="off" />
      </div>
    </Modal>
  );
}
