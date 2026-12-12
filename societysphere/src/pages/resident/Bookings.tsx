import { useEffect, useState } from "react";
import { bookingsApi, facilitiesStore, type SlotOption } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/data/sample/helpers";
import { useMyBookings } from "@/hooks/useMine";
import { longDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types/domain";

const dayLabel = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return { top: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" }), bottom: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
};
const TONE: Record<Booking["status"], "neutral" | "amber" | "ink" | "outline"> = { approved: "ink", pending: "amber", rejected: "outline", blocked: "neutral", cancelled: "neutral" };
const LABEL: Record<Booking["status"], string> = { approved: "Approved", pending: "Waiting for approval", rejected: "Declined", blocked: "Blocked", cancelled: "Cancelled" };

export default function Bookings() {
  const { toast } = useToast();
  const facilities = useStore(facilitiesStore);
  const mine = useMyBookings();
  const [pickedId, setPickedId] = useState("");
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const facility = facilities.find((f) => f.id === pickedId) ?? facilities[0];
  const date = dayKey(offset);

  useEffect(() => {
    if (!facility) return;
    let cancelled = false;
    setLoading(true);
    bookingsApi
      .slots(facility.id, date)
      .then((s) => !cancelled && setSlots(s))
      .catch(() => !cancelled && setSlots(facility.slots.map((x) => ({ slot: x, taken: false }))))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [facility, date, reload]);

  const book = async () => {
    if (!facility || !slot) return;
    setBusy(true);
    try {
      await bookingsApi.request(facility.id, date, slot);
      toast(facility.needsApproval === false ? "Booked" : "Requested. The committee will confirm it.");
      setSlot(null);
    } finally {
      setBusy(false);
      setReload((n) => n + 1);
    }
  };

  const nameOf = (id: string) => facilities.find((f) => f.id === id)?.label ?? id;
  const today = dayKey(0);
  const upcoming = mine.filter((b) => (b.status === "pending" || b.status === "approved") && b.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const earlier = mine.filter((b) => !upcoming.includes(b)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  if (!facility) {
    return (
      <>
        <PageHeader title="Book a facility" />
        <EmptyState title="Nothing to book yet" text="The committee has not set up any facilities." />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Book a facility" description="Pick a facility, a day and a time. Some bookings need the committee to approve them." />

      <div className="mb-4">
        <Segmented
          label="Facility"
          value={facility.id}
          onChange={(id) => {
            setPickedId(id);
            setSlot(null);
          }}
          options={facilities.map((f) => ({ value: f.id, label: f.label }))}
        />
      </div>

      <Panel title={facility.label} description={`${facility.rate}${facility.needsApproval ? " · needs approval" : ""}`}>
        <div role="radiogroup" aria-label="Day" className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {Array.from({ length: 7 }, (_, i) => {
            const l = dayLabel(i);
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={offset === i}
                onClick={() => {
                  setOffset(i);
                  setSlot(null);
                }}
                className={cn("shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-center text-[13px] transition-colors", offset === i ? "border-ink bg-ink text-paper" : "border-line hover:border-ink")}
              >
                <span className="block font-medium">{l.top}</span>
                <span className={cn("block text-[12px]", offset === i ? "text-paper/75" : "text-ink-soft")}>{l.bottom}</span>
              </button>
            );
          })}
        </div>

        {loading && slots.length === 0 ? (
          <p className="py-6 text-center text-ink-soft">Checking what is free...</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {slots.map((s) => (
              <li key={s.slot}>
                <button
                  type="button"
                  disabled={s.taken}
                  aria-pressed={slot === s.slot}
                  onClick={() => setSlot(s.slot)}
                  className={cn(
                    "h-14 w-full cursor-pointer rounded-xl border px-3 text-[14px] transition-colors disabled:cursor-not-allowed",
                    s.taken ? "border-dashed border-line bg-paper-2 text-ink-soft line-through" : slot === s.slot ? "border-ink bg-amber font-medium" : "border-line hover:border-ink",
                  )}
                >
                  {s.slot}
                  {s.taken && <span className="block text-[11.5px] no-underline">Taken</span>}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Button variant="primary" disabled={!slot || busy} onClick={book}>
            {busy ? "Booking..." : slot ? `Request ${slot}` : "Pick a time"}
          </Button>
          {slot && <span className="text-[13.5px] text-ink-soft">{longDate(date)}</span>}
        </div>
      </Panel>

      <Panel className="mt-6" title="My bookings" flush>
        {upcoming.length + earlier.length === 0 ? (
          <EmptyState title="No bookings yet" text="Your upcoming and past bookings appear here." />
        ) : (
          <ul className="divide-y divide-line/70">
            {[...upcoming, ...earlier].map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-medium">{nameOf(b.facilityId)}</p>
                  <p className="text-[13px] text-ink-soft">
                    {longDate(b.date)} · {b.slot}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={TONE[b.status]}>{LABEL[b.status]}</Badge>
                  {upcoming.includes(b) && (
                    <Button size="sm" onClick={() => bookingsApi.cancel(b.id).then(() => { toast("Booking cancelled"); setReload((n) => n + 1); })}>
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
