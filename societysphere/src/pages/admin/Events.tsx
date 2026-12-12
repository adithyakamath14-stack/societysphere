import { MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { eventsApi, eventsStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/data/sample/helpers";
import { clock } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SocietyEvent } from "@/types/domain";

export default function Events() {
  const { toast } = useToast();
  const events = useStore(eventsStore);
  const [creating, setCreating] = useState(false);
  const [cancelling, setCancelling] = useState<SocietyEvent | null>(null);

  const upcoming = events.filter((e) => e.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.status !== "upcoming").sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader
        title="Events"
        description="Meetings, festivals and workshops. Residents reply Going or Maybe, and you see the count here."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            Create an event
          </Button>
        }
      />

      <h2 className="mb-3 text-[17px] font-semibold">Upcoming ({upcoming.length})</h2>
      {upcoming.length === 0 ? (
        <Panel>
          <EmptyState title="Nothing planned" text="Create an event so residents can RSVP." />
        </Panel>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {upcoming.map((e) => (
            <EventCard key={e.id} event={e} onCancel={() => setCancelling(e)} />
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-[17px] font-semibold">Past and cancelled</h2>
          <ul className="grid gap-4 lg:grid-cols-2">
            {past.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </ul>
        </>
      )}

      <CreateModal open={creating} onClose={() => setCreating(false)} />

      <ConfirmDialog
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel this event?"
        body={`Everyone who replied to "${cancelling?.title ?? ""}" is told it is cancelled.`}
        confirmLabel="Cancel event"
        onConfirm={() => cancelling && eventsApi.cancel(cancelling.id).then(() => toast("Event cancelled"))}
      />
    </>
  );
}

function EventCard({ event: e, onCancel }: { event: SocietyEvent; onCancel?: () => void }) {
  const d = new Date(e.date);
  const dim = e.status !== "upcoming";
  return (
    <li className={cn("flex min-w-0 gap-4 rounded-2xl border border-line bg-paper p-5", dim && "opacity-75")}>
      <div className="grid size-16 shrink-0 place-items-center rounded-xl border border-line bg-paper-2 text-center leading-none">
        <span>
          <span className="block text-[11.5px] text-ink-soft uppercase">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
          <span className="block font-display text-[24px] font-semibold">{d.getDate()}</span>
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-[18px] leading-snug font-semibold">{e.title}</h3>
          {e.status === "cancelled" && <Badge tone="outline">Cancelled</Badge>}
          {e.status === "done" && <Badge tone="neutral">Done</Badge>}
        </div>
        <p className="mt-1 text-[14px] text-ink-soft">{e.description}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {e.venue}
          </span>
          <span>
            {d.toLocaleDateString("en-IN", { weekday: "long" })}, {clock(e.date)}
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px]">
            <span className="font-semibold tabular-nums">{e.going}</span> going, <span className="font-semibold tabular-nums">{e.maybe}</span> maybe
          </p>
          {onCancel && (
            <Button size="sm" onClick={onCancel}>
              Cancel event
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

function CreateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", description: "", venue: "Clubhouse", date: dayKey(7), time: "18:00" });
  const [errors, setErrors] = useState<{ title?: string; venue?: string }>({});

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = "Name the event.";
    if (!form.venue.trim()) next.venue = "Say where it will be.";
    if (next.title || next.venue) return setErrors(next);
    const [h, m] = form.time.split(":").map(Number);
    const [y, mo, d] = form.date.split("-").map(Number);
    await eventsApi.create({ title: form.title.trim(), description: form.description.trim(), venue: form.venue.trim(), date: new Date(y, mo - 1, d, h, m).toISOString() });
    toast("Event created");
    setForm({ title: "", description: "", venue: "Clubhouse", date: dayKey(7), time: "18:00" });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create an event"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Create event
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Event name" value={form.title} error={errors.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrors({ ...errors, title: undefined }); }} autoComplete="off" />
        <TextField label="Date" type="date" min={dayKey(0)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <TextField label="Start time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        <TextField className="sm:col-span-2" label="Venue" value={form.venue} error={errors.venue} onChange={(e) => { setForm({ ...form, venue: e.target.value }); setErrors({ ...errors, venue: undefined }); }} />
        <TextArea className="sm:col-span-2" label="Details" hint="Optional." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
    </Modal>
  );
}
