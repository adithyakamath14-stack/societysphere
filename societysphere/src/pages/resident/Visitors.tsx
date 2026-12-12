import { Check, Copy, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { visitorsApi } from "@/api/operations";
import { VisitorBadge } from "@/components/common/StatusBadges";
import { Button } from "@/components/ui/Button";
import { SearchInput, SelectField, TextField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { useMyVisitors } from "@/hooks/useMine";
import { ago, clock, shortDate } from "@/lib/format";
import type { Visitor, VisitorPurpose } from "@/types/domain";

type Filter = "all" | "waiting" | "expected" | "inside" | "past";
const PURPOSES: VisitorPurpose[] = ["Guest", "Delivery", "Cab", "Service", "Other"];

const isPast = (v: Visitor) => v.status === "left" || v.status === "rejected" || (v.status === "expected" && v.expired);

export default function Visitors() {
  const { toast } = useToast();
  const visitors = useMyVisitors();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const inviting = params.get("invite") === "1";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors
      .filter((v) => (filter === "all" ? true : filter === "past" ? isPast(v) : filter === "expected" ? v.status === "expected" && !v.expired : v.status === filter))
      .filter((v) => !q || v.name.toLowerCase().includes(q) || v.phone.includes(q))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }, [visitors, filter, query]);

  const count = (f: Filter) => visitors.filter((v) => (f === "past" ? isPast(v) : f === "expected" ? v.status === "expected" && !v.expired : v.status === f)).length;
  const closeInvite = () => setParams({}, { replace: true });

  return (
    <>
      <PageHeader
        title="Visitors"
        description="Approve people at the gate, and invite guests ahead of time so the guard lets them straight in."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setParams({ invite: "1" }, { replace: true })}>
            Invite a visitor
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search name or phone" label="Search visitors" className="w-full max-w-xs" />
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: visitors.length },
            { value: "waiting", label: "At the gate", count: count("waiting") },
            { value: "expected", label: "Approved", count: count("expected") },
            { value: "inside", label: "Inside", count: count("inside") },
            { value: "past", label: "Past", count: count("past") },
          ]}
        />
      </div>

      <Panel flush>
        {rows.length === 0 ? (
          <EmptyState title="No visitors here" text="Invite a guest and they will show up in this list with a pass code to share." />
        ) : (
          <ul className="divide-y divide-line/70">
            {rows.map((v) => (
              <VisitorRow key={v.id} v={v} />
            ))}
          </ul>
        )}
      </Panel>

      <InviteModal
        open={inviting}
        onClose={closeInvite}
        onDone={() => {
          toast("Invitation sent. Share the pass code with your guest.");
          closeInvite();
        }}
      />
    </>
  );
}

function VisitorRow({ v }: { v: Visitor }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const active = v.status === "expected" && !v.expired;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(v.code ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast(`Pass code: ${v.code}`);
    }
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[15.5px] font-medium">{v.name}</p>
          <VisitorBadge v={v} />
        </div>
        <p className="mt-0.5 text-[13px] text-ink-soft">
          {v.purpose} · {v.phone} · {v.status === "waiting" ? `Reached the gate ${ago(v.at)}` : v.status === "inside" ? `In since ${clock(v.at)}` : v.status === "expected" ? `Expected ${shortDate(v.at)}, ${clock(v.at)}` : `${shortDate(v.at)}, ${clock(v.at)}`}
        </p>
        {active && v.code && (
          <p className="mt-2 flex items-center gap-2 text-[13px]">
            <span className="text-ink-soft">Pass code</span>
            <code className="rounded-md border border-line bg-paper-2 px-2 py-0.5 font-mono text-[14px] tracking-wider">{v.code}</code>
            <button type="button" onClick={copy} className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[12.5px] font-medium hover:bg-paper-2">
              {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />} {copied ? "Copied" : "Copy"}
            </button>
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {v.status === "waiting" && (
          <>
            <Button variant="primary" size="sm" onClick={() => visitorsApi.approve(v.id, "resident").then(() => toast(`${v.name} approved`))}>
              Let in
            </Button>
            <Button size="sm" onClick={() => visitorsApi.reject(v.id).then(() => toast(`${v.name} turned away`))}>
              Turn away
            </Button>
          </>
        )}
        {active && (
          <Button size="sm" onClick={() => visitorsApi.reject(v.id, "Cancelled by resident").then(() => toast("Invitation cancelled"))}>
            Cancel invite
          </Button>
        )}
      </div>
    </li>
  );
}

const inOneHour = () => {
  const d = new Date(Date.now() + 3_600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
};

function InviteModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ name: "", phone: "", purpose: "Guest" as VisitorPurpose, arrival: inOneHour(), leave: "" });
  const [errors, setErrors] = useState<{ name?: string; phone?: string; arrival?: string; leave?: string }>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors({});
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Enter your guest's name.";
    if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Enter a 10-digit mobile number.";
    if (!form.arrival) next.arrival = "Pick when they arrive.";
    if (form.leave && new Date(form.leave) <= new Date(form.arrival)) next.leave = "They must leave after they arrive.";
    if (Object.keys(next).length) return setErrors(next);
    setBusy(true);
    try {
      await visitorsApi.invite({ name: form.name, phone: form.phone, purpose: form.purpose, arrival: new Date(form.arrival).toISOString(), leave: form.leave ? new Date(form.leave).toISOString() : undefined });
      setForm({ name: "", phone: "", purpose: "Guest", arrival: inOneHour(), leave: "" });
      onDone();
    } catch (e) {
      setErrors({ name: e instanceof Error ? e.message : "Could not send the invitation." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite a visitor"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Sending..." : "Send invitation"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Guest's name" value={form.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
        <TextField label="Mobile number" value={form.phone} error={errors.phone} inputMode="numeric" onChange={(e) => set({ phone: e.target.value })} />
        <SelectField label="Why are they coming?" value={form.purpose} onChange={(e) => set({ purpose: e.target.value as VisitorPurpose })}>
          {PURPOSES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </SelectField>
        <TextField label="Arrives" type="datetime-local" value={form.arrival} error={errors.arrival} onChange={(e) => set({ arrival: e.target.value })} />
        <TextField label="Leaves (optional)" type="datetime-local" value={form.leave} error={errors.leave} hint="The guard uses this as their exit time." onChange={(e) => set({ leave: e.target.value })} />
      </div>
    </Modal>
  );
}
