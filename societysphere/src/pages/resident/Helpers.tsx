import { CalendarDays, Check, Copy, KeyRound, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { helpersApi, HELP_KINDS, helpLabel, type HelperInput } from "@/api/helpers";
import { AttendanceDrawer } from "@/components/desk/AttendanceDrawer";
import { HelperStatus } from "@/components/desk/HelperStatus";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { useMyHelpers } from "@/hooks/useMine";
import type { DailyHelper, HelpKind } from "@/types/domain";

export default function Helpers() {
  const { toast } = useToast();
  const helpers = useMyHelpers();
  const [editing, setEditing] = useState<DailyHelper | "new" | null>(null);
  const [linking, setLinking] = useState(false);
  const [open, setOpen] = useState<DailyHelper | null>(null);
  const [removing, setRemoving] = useState<DailyHelper | null>(null);
  const [copied, setCopied] = useState<string>();

  const copy = (h: DailyHelper) => {
    if (!h.code) return;
    void navigator.clipboard?.writeText(h.code);
    setCopied(h.id);
    setTimeout(() => setCopied(undefined), 1800);
  };

  return (
    <>
      <PageHeader
        title="Daily help"
        description="Maids, cooks, drivers and others who come every day. Each one gets a six digit gate code that changes daily, and you are told when they arrive and leave."
        actions={
          <div className="flex gap-2">
            <Button icon={KeyRound} onClick={() => setLinking(true)}>Add by code</Button>
            <Button variant="primary" icon={Plus} onClick={() => setEditing("new")}>Add someone</Button>
          </div>
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="On your list" value={helpers.length} />
        <StatTile label="Inside now" value={helpers.filter((h) => h.today === "inside").length} accent />
        <StatTile label="Not arrived yet" value={helpers.filter((h) => h.today === "not_arrived").length} />
      </div>

      <Panel className="mt-6" flush>
        {helpers.length === 0 ? (
          <EmptyState title="No one on your list" text="Add your maid, cook or driver so the guard can let them in without calling you." />
        ) : (
          <ul className="divide-y divide-line/70">
            {helpers.map((h) => (
              <li key={h.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                      <UserRound className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">
                        {h.name} <span className="font-normal text-ink-soft">· {helpLabel(h.kind)}</span>
                      </p>
                      <p className="text-[13px] text-ink-soft">
                        {h.phone || "No phone saved"}
                        {h.flats.length > 1 ? ` · also works for ${h.flats.length - 1} other home${h.flats.length > 2 ? "s" : ""}` : ""}
                      </p>
                    </div>
                  </div>
                  <HelperStatus h={h} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {h.code && (
                    <button type="button" onClick={() => copy(h)} aria-label={`Copy ${h.name}'s gate code`} className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-xl border border-ink px-3 font-mono text-[13.5px] tracking-widest">
                      {copied === h.id ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                      {h.code}
                    </button>
                  )}
                  <Button size="sm" icon={CalendarDays} onClick={() => setOpen(h)}>Attendance and pass</Button>
                  <Button size="sm" icon={Pencil} onClick={() => setEditing(h)}>Edit</Button>
                  <Button size="sm" icon={Trash2} aria-label={`Remove ${h.name}`} onClick={() => setRemoving(h)}>Remove</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <HelperForm editing={editing} onClose={() => setEditing(null)} />
      <LinkDialog open={linking} onClose={() => setLinking(false)} />
      <AttendanceDrawer helper={open} onClose={() => setOpen(null)} showPass />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove from your list?"
        body={`${removing?.name ?? ""} will no longer be let in on your behalf. Other homes they work for are not affected.`}
        confirmLabel="Remove from my list"
        onConfirm={() => removing && helpersApi.remove(removing.id).then(() => toast(`${removing.name} removed`))}
      />
    </>
  );
}

function HelperForm({ editing, onClose }: { editing: DailyHelper | "new" | null; onClose: () => void }) {
  const { toast } = useToast();
  const existing = editing && editing !== "new" ? editing : null;
  const [form, setForm] = useState<HelperInput>({ name: "", phone: "", kind: "maid", email: "" });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState<typeof editing>(null);

  if (editing !== seen) {
    setSeen(editing);
    setError(undefined);
    setForm(existing ? { name: existing.name, phone: existing.phone, kind: existing.kind, email: existing.email ?? "" } : { name: "", phone: "", kind: "maid", email: "" });
  }

  const submit = async () => {
    if (form.name.trim().length < 2) return setError("Enter their name.");
    if (form.phone.trim() && !/^[0-9+\-() ]{6,20}$/.test(form.phone.trim())) return setError("Enter a valid phone number, or leave it empty.");
    setBusy(true);
    try {
      if (existing) {
        await helpersApi.update(existing.id, form);
        toast("Details saved");
      } else {
        toast(await helpersApi.add(form));
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(editing)}
      onClose={onClose}
      title={existing ? `Edit ${existing.name}` : "Add someone"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Saving..." : existing ? "Save details" : "Add to my list"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(undefined); }} placeholder="Lakshmi Devi" autoComplete="off" />
        <SelectField label="What they do" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as HelpKind })}>
          {HELP_KINDS.map((k) => (
            <option key={k.value} value={k.value}>{k.label}</option>
          ))}
        </SelectField>
        <TextField label="Phone (optional)" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setError(undefined); }} inputMode="tel" autoComplete="off" />
        <TextField label="Email for the daily code (optional)" type="email" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" />
      </div>
      {error && <p role="alert" className="mt-3 text-[13px] font-medium">{error}</p>}
    </Modal>
  );
}

function LinkDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      toast(await helpersApi.link(code));
      setCode("");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add them.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add by code"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy || code.length !== 6}>
            {busy ? "Adding..." : "Add to my list"}
          </Button>
        </>
      }
    >
      <p className="mb-4 text-[14.5px] text-ink-soft">Does someone already work for a neighbour? Ask for today's six digit code, and they join your list too. The other home is told.</p>
      <TextField label="Today's gate code" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(undefined); }} inputMode="numeric" placeholder="6 digits" autoComplete="off" error={error} />
    </Modal>
  );
}
