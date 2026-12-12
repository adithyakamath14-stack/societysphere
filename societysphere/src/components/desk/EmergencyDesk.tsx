import { CheckCheck, Pencil, Phone, Plus, Siren, Trash2 } from "lucide-react";
import { useState } from "react";
import { ALERT_ORDER, contactsApi, emergencyApi, KIND_LABEL, CONTACT_LABEL, type ContactInput } from "@/api/safety";
import { useStore } from "@/api/store";
import { alertsStore, contactsStore } from "@/api/stores";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { ago, clock, shortDate } from "@/lib/format";
import type { ContactKind, EmergencyAlert, EmergencyContact } from "@/types/domain";
import { ContactList } from "./ContactList";

const CONTACT_KINDS = Object.entries(CONTACT_LABEL) as [ContactKind, string][];

/** The emergency page for the guard and the office. Only the office can change the list of numbers. */
export function EmergencyDesk({ manageContacts }: { manageContacts: boolean }) {
  const { toast } = useToast();
  const alerts = useStore(alertsStore);
  const contacts = useStore(contactsStore);
  const [resolving, setResolving] = useState<EmergencyAlert | null>(null);
  const [editing, setEditing] = useState<EmergencyContact | "new" | null>(null);
  const [removing, setRemoving] = useState<EmergencyContact | null>(null);

  const open = alerts.filter((a) => a.status !== "resolved").sort((a, b) => ALERT_ORDER[a.status] - ALERT_ORDER[b.status] || +new Date(b.at) - +new Date(a.at));
  const past = alerts.filter((a) => a.status === "resolved").sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const weekAgo = Date.now() - 7 * 86_400_000;

  return (
    <>
      <PageHeader title="Emergency" description="SOS alarms from residents appear here at once. Say you are responding, then close the alert when it is dealt with." />
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Waiting for a response" value={alerts.filter((a) => a.status === "active").length} accent={alerts.some((a) => a.status === "active")} />
        <StatTile label="Being handled" value={alerts.filter((a) => a.status === "acknowledged").length} />
        <StatTile label="Resolved this week" value={past.filter((a) => +new Date(a.at) > weekAgo).length} />
      </div>

      <Panel className="mt-6" title="Open alerts" flush>
        {open.length === 0 ? (
          <EmptyState title="All quiet" text="No one is asking for help right now." />
        ) : (
          <ul className="divide-y divide-line/70">
            {open.map((a) => (
              <li key={a.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={a.status === "active" ? "amber" : "outline"} icon={Siren}>
                        {a.status === "active" ? "Needs a response" : "Responding"}
                      </Badge>
                      <p className="font-semibold">{KIND_LABEL[a.kind]}</p>
                    </div>
                    <p className="mt-1 text-[14.5px]">
                      {a.flatNo || "Unknown flat"} · {a.resident}
                      <span className="text-ink-soft"> · {ago(a.at)}</span>
                    </p>
                    {a.note && <p className="mt-1 text-[14px] text-ink-soft">“{a.note}”</p>}
                    {a.acknowledgedBy && (
                      <p className="mt-1 text-[13px] text-ink-soft">
                        {a.acknowledgedBy} responded{a.acknowledgedAt ? ` at ${clock(a.acknowledgedAt)}` : ""}.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {a.phone && (
                      <a href={`tel:${a.phone}`} className="inline-flex h-8 items-center gap-2 rounded-xl border border-line px-3 text-[13px] font-medium hover:border-ink">
                        <Phone className="size-3.5" aria-hidden /> Call {a.resident.split(" ")[0]}
                      </a>
                    )}
                    {a.status === "active" && (
                      <Button size="sm" variant="primary" onClick={() => emergencyApi.acknowledge(a.id).then(() => toast("Marked as responding"))}>
                        I am responding
                      </Button>
                    )}
                    <Button size="sm" icon={CheckCheck} onClick={() => setResolving(a)}>
                      Close alert
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <Panel
          title="Emergency numbers"
          description="Residents see these on their own Emergency page."
          flush
          actions={manageContacts ? <Button size="sm" icon={Plus} onClick={() => setEditing("new")}>Add a number</Button> : undefined}
        >
          <ContactList
            contacts={contacts}
            actions={
              manageContacts
                ? (c) => (
                    <>
                      <Button size="sm" icon={Pencil} aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)} />
                      <Button size="sm" icon={Trash2} aria-label={`Remove ${c.name}`} onClick={() => setRemoving(c)} />
                    </>
                  )
                : undefined
            }
          />
        </Panel>

        <Panel title="Earlier alerts" flush>
          {past.length === 0 ? (
            <EmptyState title="Nothing yet" text="Closed alerts are kept here." />
          ) : (
            <ul className="divide-y divide-line/70">
              {past.slice(0, 12).map((a) => (
                <li key={a.id} className="px-5 py-3.5">
                  <p className="text-[14.5px] font-medium">
                    {KIND_LABEL[a.kind]} · {a.flatNo}
                  </p>
                  <p className="text-[13px] text-ink-soft">
                    {a.resident} · {shortDate(a.at)}, {clock(a.at)}
                    {a.resolutionNote ? ` · ${a.resolutionNote}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <CloseAlert alert={resolving} onClose={() => setResolving(null)} />
      <ContactForm editing={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove this number?"
        body={`${removing?.name ?? ""} will disappear from every resident's emergency page.`}
        confirmLabel="Remove number"
        onConfirm={() => removing && contactsApi.remove(removing.id).then(() => toast("Number removed"))}
      />
    </>
  );
}

function CloseAlert({ alert, onClose }: { alert: EmergencyAlert | null; onClose: () => void }) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!alert) return;
    setBusy(true);
    try {
      await emergencyApi.resolve(alert.id, note);
      toast("Alert closed");
      setNote("");
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={Boolean(alert)}
      onClose={onClose}
      title="Close this alert"
      footer={
        <>
          <Button onClick={onClose}>Not yet</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Closing..." : "Close alert"}
          </Button>
        </>
      }
    >
      <p className="mb-4 text-[14.5px] text-ink-soft">
        {alert ? `${KIND_LABEL[alert.kind]} at ${alert.flatNo}.` : ""} The resident is told it was closed.
      </p>
      <TextField label="What happened? (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ambulance called, patient taken to hospital" autoComplete="off" maxLength={300} />
    </Modal>
  );
}

function ContactForm({ editing, onClose }: { editing: EmergencyContact | "new" | null; onClose: () => void }) {
  const { toast } = useToast();
  const existing = editing && editing !== "new" ? editing : null;
  const [form, setForm] = useState<ContactInput>({ name: "", phone: "", kind: "other", note: "" });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState<typeof editing>(null);

  // Fill the form each time it is opened for a different row.
  if (editing !== seen) {
    setSeen(editing);
    setError(undefined);
    setForm(existing ? { name: existing.name, phone: existing.phone, kind: existing.kind, note: existing.note ?? "" } : { name: "", phone: "", kind: "other", note: "" });
  }

  const submit = async () => {
    if (form.name.trim().length < 2) return setError("Enter a name.");
    if (!/^[0-9+\-() ]{3,20}$/.test(form.phone.trim())) return setError("Enter a valid phone number.");
    setBusy(true);
    try {
      const input = { ...form, name: form.name.trim(), phone: form.phone.trim() };
      if (existing) await contactsApi.update(existing.id, input);
      else await contactsApi.add(input);
      toast(existing ? "Number saved" : "Number added");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the number.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(editing)}
      onClose={onClose}
      title={existing ? "Edit number" : "Add an emergency number"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Saving..." : existing ? "Save number" : "Add number"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(undefined); }} placeholder="Sunrise Hospital" autoComplete="off" />
        <TextField label="Phone" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setError(undefined); }} placeholder="9000044444" autoComplete="off" inputMode="tel" />
        <SelectField label="Type" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ContactKind })}>
          {CONTACT_KINDS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </SelectField>
        <TextField label="Note (optional)" value={form.note ?? ""} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Open all night" autoComplete="off" maxLength={120} />
      </div>
      {error && <p role="alert" className="mt-3 text-[13px] font-medium">{error}</p>}
    </Modal>
  );
}
