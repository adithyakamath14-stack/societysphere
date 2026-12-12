import { Check, Copy, Package, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { deliveriesApi } from "@/api/deliveries";
import { DeliveryBadge } from "@/components/desk/DeliveryBadge";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { useMyDeliveries } from "@/hooks/useMine";
import { ago, clock, shortDate } from "@/lib/format";
import type { Delivery } from "@/types/domain";

type Filter = "now" | "past";
const isOpen = (d: Delivery) => d.status === "expected" || d.status === "arrived";
const blank = { courier: "", phone: "", company: "", items: "", expectedAt: "", trackingNumber: "", notes: "" };

export default function Deliveries() {
  const { toast } = useToast();
  const all = useMyDeliveries();
  const [filter, setFilter] = useState<Filter>("now");
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState<string>();
  const [cancelling, setCancelling] = useState<Delivery | null>(null);

  const rows = useMemo(() => all.filter((d) => (filter === "now" ? isOpen(d) : !isOpen(d))).sort((a, b) => +new Date(b.at) - +new Date(a.at)), [all, filter]);

  return (
    <>
      <PageHeader
        title="Deliveries"
        description="Tell the gate a parcel is coming and the guard lets the courier in without calling you. You are told when it reaches the gate."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Expect a delivery
          </Button>
        }
      />
      <Segmented label="Show" value={filter} onChange={setFilter} className="mb-4" options={[{ value: "now", label: "Coming", count: all.filter(isOpen).length }, { value: "past", label: "Past", count: all.filter((d) => !isOpen(d)).length }]} />

      <Panel flush>
        {rows.length === 0 ? (
          <EmptyState title={filter === "now" ? "Nothing on its way" : "No past deliveries"} text={filter === "now" ? "Expecting a parcel? Use the button above so the gate knows." : undefined} />
        ) : (
          <ul className="divide-y divide-line/70">
            {rows.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                    <Package className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{d.company ? `${d.company} · ${d.courier}` : d.courier}</p>
                      <DeliveryBadge status={d.status} />
                    </div>
                    <p className="mt-0.5 text-[13.5px] text-ink-soft">
                      {d.items}
                      {d.trackingNumber ? ` · ${d.trackingNumber}` : ""}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
                      {d.status === "arrived" && d.arrivedAt
                        ? `Reached the gate ${ago(d.arrivedAt)}`
                        : d.status === "delivered" && d.deliveredAt
                          ? `Received ${shortDate(d.deliveredAt)}, ${clock(d.deliveredAt)}`
                          : d.status === "rejected"
                            ? d.reason ?? "Cancelled"
                            : d.expectedAt
                              ? `Expected ${shortDate(d.expectedAt)}, ${clock(d.expectedAt)}`
                              : `Added ${ago(d.at)}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {d.status === "expected" && <Button size="sm" onClick={() => setCancelling(d)}>Cancel</Button>}
                  {d.status === "arrived" && (
                    <Button size="sm" variant="primary" onClick={() => deliveriesApi.deliver(d.id).then(() => toast("Marked as received"))}>
                      I got it
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ExpectDialog open={adding} onClose={() => setAdding(false)} onDone={(c) => { setAdding(false); setCode(c); }} />
      <CodeDialog code={code} onClose={() => setCode(undefined)} />
      <ConfirmDialog
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel this delivery?"
        body={`The gate will not let ${cancelling?.courier ?? "the courier"} in for this one.`}
        confirmLabel="Cancel delivery"
        onConfirm={() => cancelling && deliveriesApi.reject(cancelling.id, "Cancelled by the resident").then(() => toast("Delivery cancelled"))}
      />
    </>
  );
}

function ExpectDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (code: string) => void }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const on = (k: keyof typeof blank) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value });
    setError(undefined);
  };

  const submit = async () => {
    if (form.courier.trim().length < 2) return setError("Enter the courier's name. If you do not know it, write the company.");
    if (!/^[0-9]{10}$/.test(form.phone.trim())) return setError("Enter the courier's 10 digit mobile number.");
    if (!form.items.trim()) return setError("Say what is coming, like “1 parcel”.");
    setBusy(true);
    try {
      const code = await deliveriesApi.expect({ ...form, expectedAt: form.expectedAt ? new Date(form.expectedAt).toISOString() : undefined });
      setForm(blank);
      onDone(code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not tell the gate.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Expect a delivery"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Telling the gate..." : "Tell the gate"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Courier name" value={form.courier} onChange={on("courier")} placeholder="Sunil Kumar" autoComplete="off" />
        <TextField label="Courier mobile" value={form.phone} onChange={on("phone")} placeholder="9876543210" inputMode="numeric" maxLength={10} autoComplete="off" />
        <TextField label="Company (optional)" value={form.company} onChange={on("company")} placeholder="Amazon" autoComplete="off" />
        <TextField label="Expected around (optional)" type="datetime-local" value={form.expectedAt} onChange={on("expectedAt")} />
        <TextField className="sm:col-span-2" label="What is coming" value={form.items} onChange={on("items")} placeholder="Kitchen mixer, 1 parcel" autoComplete="off" />
        <TextField label="Tracking number (optional)" value={form.trackingNumber} onChange={on("trackingNumber")} autoComplete="off" />
        <TextArea label="Note for the guard (optional)" value={form.notes} onChange={on("notes")} rows={2} placeholder="Leave it at the gate" />
      </div>
      {error && <p role="alert" className="mt-3 text-[13px] font-medium">{error}</p>}
    </Modal>
  );
}

function CodeDialog({ code, onClose }: { code?: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Modal open={code !== undefined} onClose={onClose} title="The gate knows" footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      <p className="text-[14.5px] text-ink-soft">The guard can now let the courier in. You will get a message when they reach the gate.</p>
      {code && (
        <div className="mt-4 rounded-2xl border border-line bg-paper-2 p-4 text-center">
          <p className="text-[12.5px] font-medium tracking-wide text-ink-soft uppercase">Delivery code, valid 30 minutes</p>
          <p className="mt-1 font-mono text-[32px] font-semibold tracking-[0.18em]">{code}</p>
          <Button
            size="sm"
            className="mt-2"
            icon={copied ? Check : Copy}
            onClick={() => {
              void navigator.clipboard?.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            {copied ? "Copied" : "Copy code"}
          </Button>
          <p className="mt-2 text-[12.5px] text-ink-soft">Give it to the courier if they ask for proof the parcel is yours.</p>
        </div>
      )}
    </Modal>
  );
}
