import { Ban, Check, Lock, X } from "lucide-react";
import { useMemo, useState } from "react";
import { bookingsApi, bookingsStore, facilitiesStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterSelect } from "@/components/ui/Fields";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/data/sample/helpers";
import { cn } from "@/lib/utils";
import type { Booking, BookingStatus, FacilityId } from "@/types/domain";

const dayLabel = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return { top: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" }), bottom: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) };
};

const STATUS_TONE: Record<BookingStatus, "neutral" | "amber" | "ink" | "outline"> = { approved: "ink", pending: "amber", rejected: "outline", blocked: "neutral", cancelled: "outline" };

export default function Bookings() {
  const { toast } = useToast();
  const bookings = useStore(bookingsStore);
  const facilities = useStore(facilitiesStore);
  const [pickedId, setFacilityId] = useState<FacilityId>("");
  const [offset, setOffset] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");

  const facility = facilities.find((f) => f.id === pickedId) ?? facilities[0];
  const facilityId = facility?.id ?? "";
  const nameOf = (id: string) => facilities.find((f) => f.id === id)?.label ?? id;
  const date = dayKey(offset);
  const live = bookings.filter((b) => b.status !== "rejected");
  const slotBooking = (slot: string) => live.find((b) => b.facilityId === facilityId && b.date === date && b.slot === slot);

  const block = (slot: string) =>
    bookingsApi
      .block(facilityId, date, slot)
      .then(() => toast(`${slot} blocked`))
      .catch((e: Error) => toast(e.message));

  const rows = useMemo(
    () => bookings.filter((b) => statusFilter === "all" || b.status === statusFilter).sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)),
    [bookings, statusFilter],
  );

  const columns: Column<Booking>[] = [
    { id: "facility", header: "Facility", sortValue: (b) => b.facilityId, cell: (b) => <span className="font-medium capitalize">{nameOf(b.facilityId)}</span> },
    { id: "date", header: "Date", sortValue: (b) => b.date, cell: (b) => new Date(b.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) },
    { id: "slot", header: "Slot", cell: (b) => b.slot },
    {
      id: "who",
      header: "Booked by",
      sortValue: (b) => b.flatNo,
      cell: (b) => (
        <div>
          <p className="font-medium tabular-nums">{b.flatNo}</p>
          <p className="text-[12.5px] text-ink-soft">{b.resident}</p>
        </div>
      ),
    },
    { id: "status", header: "Status", sortValue: (b) => b.status, cell: (b) => <Badge tone={STATUS_TONE[b.status]}>{b.status[0].toUpperCase() + b.status.slice(1)}</Badge> },
    {
      id: "act",
      header: "",
      align: "right",
      cell: (b) =>
        b.status === "pending" ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="primary" onClick={() => bookingsApi.approve(b.id).then(() => toast("Booking approved"))}>
              Approve
            </Button>
            <Button size="sm" onClick={() => bookingsApi.reject(b.id).then(() => toast("Booking declined"))}>
              Decline
            </Button>
          </div>
        ) : b.status === "blocked" ? (
          <Button size="sm" onClick={() => bookingsApi.unblock(b.id).then(() => toast("Slot is free again"))}>
            Unblock
          </Button>
        ) : null,
    },
  ];

  if (!facility) {
    return (
      <>
        <PageHeader title="Facility booking" description="See every slot at a glance." />
        <EmptyState title="No facilities set up" text="Add facilities such as the gym or clubhouse and residents can book them here." />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Facility booking" description="See every slot at a glance. Approve requests, or block a slot for repairs or a private event." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Facility"
          value={facilityId}
          onChange={setFacilityId}
          options={facilities.map((f) => ({ value: f.id, label: f.label, count: live.filter((b) => b.facilityId === f.id && b.status === "pending").length || undefined }))}
        />
      </div>

      <Panel title={`${facility.label}, ${dayLabel(offset).top === "Today" || dayLabel(offset).top === "Tomorrow" ? dayLabel(offset).top.toLowerCase() : dayLabel(offset).top + " " + dayLabel(offset).bottom}`} description={facility.rate}>
        <div role="radiogroup" aria-label="Day" className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {Array.from({ length: 7 }, (_, i) => {
            const l = dayLabel(i);
            const active = i === offset;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setOffset(i)}
                className={cn("shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-center transition-colors", active ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink")}
              >
                <span className="block text-[13px] font-medium">{l.top}</span>
                <span className={cn("block text-[12px]", active ? "text-paper/70" : "text-ink-soft")}>{l.bottom}</span>
              </button>
            );
          })}
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facility.slots.map((slot) => {
            const b = slotBooking(slot);
            return (
              <li key={slot} className={cn("flex min-h-28 flex-col justify-between rounded-xl border p-4", !b ? "border-dashed border-ink-soft/60" : b.status === "pending" ? "border-ink bg-amber/30" : b.status === "blocked" ? "border-line bg-paper-3" : "border-ink bg-paper-2")}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-[17px] font-semibold">{slot}</p>
                  {b ? <Badge tone={STATUS_TONE[b.status]}>{b.status === "blocked" ? "Blocked" : b.status === "pending" ? "Request" : "Booked"}</Badge> : <Badge tone="outline">Free</Badge>}
                </div>
                {b ? (
                  <div>
                    <p className="text-[14px]">{b.status === "blocked" ? "Held by the office" : `${b.flatNo}, ${b.resident}`}</p>
                    <div className="mt-2 flex gap-2">
                      {b.status === "pending" && (
                        <>
                          <Button size="sm" variant="primary" icon={Check} onClick={() => bookingsApi.approve(b.id).then(() => toast("Booking approved"))}>
                            Approve
                          </Button>
                          <Button size="sm" icon={X} onClick={() => bookingsApi.reject(b.id).then(() => toast("Booking declined"))}>
                            Decline
                          </Button>
                        </>
                      )}
                      {b.status === "blocked" && (
                        <Button size="sm" icon={Lock} onClick={() => bookingsApi.unblock(b.id).then(() => toast("Slot is free again"))}>
                          Unblock
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <Button size="sm" icon={Ban} className="mt-3 self-start" onClick={() => block(slot)}>
                    Block this slot
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel className="mt-6" title="All bookings" flush actions={
        <FilterSelect label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Any status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="blocked">Blocked</option>
          <option value="rejected">Declined</option>
        </FilterSelect>
      }>
        <DataTable caption="All facility bookings" columns={columns} rows={rows} rowKey={(b) => b.id} empty={<EmptyState title="No bookings" text="Requests from residents appear here." />} />
      </Panel>
    </>
  );
}
