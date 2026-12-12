import { Car, CalendarCheck, DoorOpen, HardHat, TriangleAlert, UserPlus, Users, Wallet, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { activityStore } from "@/api/activity";
import { bookingsApi, bookingsStore, eventsStore, noticesStore } from "@/api/community";
import { paymentsStore } from "@/api/money";
import { complaintsStore, parkingStore, visitorsApi, visitorsStore } from "@/api/operations";
import { flatsStore, residentsApi, residentsStore, staffStore } from "@/api/people";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { monthKey, monthLabel } from "@/data/sample/helpers";
import { ago, clock, inr, shortDate } from "@/lib/format";

function Row({ icon: Icon, title, meta, children }: { icon: LucideIcon; title: string; meta: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
        <Icon className="size-[18px]" strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate text-[14.5px] font-medium">{title}</p>
        <p className="truncate text-[13px] text-ink-soft">{meta}</p>
      </div>
      <div className="flex gap-2">{children}</div>
    </li>
  );
}

export default function Overview() {
  const { toast } = useToast();
  const visitors = useStore(visitorsStore);
  const complaints = useStore(complaintsStore);
  const payments = useStore(paymentsStore);
  const residents = useStore(residentsStore);
  const flats = useStore(flatsStore);
  const staff = useStore(staffStore);
  const parking = useStore(parkingStore);
  const bookings = useStore(bookingsStore);
  const activity = useStore(activityStore);
  const events = useStore(eventsStore);
  const notices = useStore(noticesStore);

  const month = monthKey(0);
  const thisMonth = payments.filter((p) => p.month === month);
  const billed = thisMonth.reduce((s, p) => s + p.amount, 0);
  const collected = thisMonth.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const pct = billed ? Math.round((collected / billed) * 100) : 0;
  const unpaidPrev = payments.filter((p) => p.month !== month && p.status === "overdue").length;

  const waiting = visitors.filter((v) => v.status === "waiting");
  const pendingResidents = residents.filter((r) => r.status === "pending");
  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const unassigned = complaints.filter((c) => c.status === "open" && !c.assigneeId);
  const openComplaints = complaints.filter((c) => c.status !== "resolved").length;
  const nothingWaiting = !waiting.length && !pendingResidents.length && !pendingBookings.length && !unassigned.length;

  const freeSlots = parking.filter((s) => s.status === "free").length;
  const nextEvents = events.filter((e) => e.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const pinned = notices.find((n) => n.pinned);

  return (
    <>
      <PageHeader
        title="Overview"
        description="What is happening in Green Valley Society right now, and what is waiting for you."
        actions={
          <Link to="/admin/notices" className="inline-flex h-10 items-center rounded-xl border border-ink bg-ink px-4 text-[14px] font-medium text-paper hover:bg-ink/85">
            Post a notice
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Residents" value={residents.filter((r) => r.status === "active").length} hint={`${flats.filter((f) => f.occupied).length} of ${flats.length} flats occupied`} icon={Users} />
        <StatTile label="Visitors inside" value={visitors.filter((v) => v.status === "inside").length} hint={`${waiting.length} waiting at the gate`} icon={DoorOpen} accent={waiting.length > 0} />
        <StatTile label="Open complaints" value={openComplaints} hint={`${unassigned.length} not yet assigned`} icon={TriangleAlert} />
        <StatTile label={`${monthLabel(month, "short")} dues`} value={`${pct}%`} hint={`${inr(collected)} of ${inr(billed)}`} icon={Wallet} />
        <StatTile label="Free parking" value={freeSlots} hint={`of ${parking.length} slots`} icon={Car} />
        <StatTile label="Staff on duty" value={staff.filter((s) => s.onDuty).length} hint={`of ${staff.length} staff`} icon={HardHat} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Needs your attention" description="Decide here, or open the page for the full list.">
          {nothingWaiting ? (
            <EmptyState title="All clear" text="No visitors waiting, sign-ups, booking requests or unassigned complaints." />
          ) : (
            <ul className="divide-y divide-line/70">
              {waiting.map((v) => (
                <Row key={v.id} icon={DoorOpen} title={`${v.name} at the gate`} meta={`For ${v.flatNo} (${v.resident}) · ${v.purpose}, ${clock(v.at)}`}>
                  <Button size="sm" variant="primary" onClick={() => visitorsApi.approve(v.id).then(() => toast(`${v.name} let in`))}>
                    Let in
                  </Button>
                  <Button size="sm" onClick={() => visitorsApi.reject(v.id).then(() => toast(`${v.name} turned away`))}>
                    Turn away
                  </Button>
                </Row>
              ))}
              {pendingResidents.map((r) => (
                <Row key={r.id} icon={UserPlus} title={`${r.name} wants to join`} meta={`${r.kind === "owner" ? "Owner" : "Tenant"} of ${r.flatNo} · signed up ${ago(r.since)}`}>
                  <Button size="sm" variant="primary" onClick={() => residentsApi.approve(r.id).then(() => toast(`${r.name} approved`))}>
                    Approve
                  </Button>
                  <Button size="sm" onClick={() => residentsApi.reject(r.id).then(() => toast("Sign-up declined"))}>
                    Decline
                  </Button>
                </Row>
              ))}
              {pendingBookings.map((b) => (
                <Row key={b.id} icon={CalendarCheck} title={`${b.facilityId[0].toUpperCase()}${b.facilityId.slice(1)} request from ${b.flatNo}`} meta={`${shortDate(b.date)} · ${b.slot}`}>
                  <Button size="sm" variant="primary" onClick={() => bookingsApi.approve(b.id).then(() => toast("Booking approved"))}>
                    Approve
                  </Button>
                  <Button size="sm" onClick={() => bookingsApi.reject(b.id).then(() => toast("Booking declined"))}>
                    Decline
                  </Button>
                </Row>
              ))}
              {unassigned.map((c) => (
                <Row key={c.id} icon={TriangleAlert} title={c.title} meta={`${c.id} · ${c.flatNo} · ${c.priority} priority`}>
                  <Link to="/admin/complaints" className="inline-flex h-8 items-center rounded-xl border border-line px-3 text-[13px] font-medium hover:border-ink">
                    Assign
                  </Link>
                </Row>
              ))}
            </ul>
          )}
        </Panel>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel title={`${monthLabel(month)} maintenance`} actions={<Link to="/admin/payments" className="text-[13px] font-medium underline underline-offset-4">Open payments</Link>}>
            <div className="h-3 overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of this month's dues collected">
              <div className="h-full rounded-full bg-amber" style={{ width: `${pct}%` }} />
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
              <div>
                <dt className="text-ink-soft">Paid</dt>
                <dd className="text-[18px] font-semibold tabular-nums">{thisMonth.filter((p) => p.status === "paid").length}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Pending</dt>
                <dd className="text-[18px] font-semibold tabular-nums">{thisMonth.filter((p) => p.status === "pending").length}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Overdue</dt>
                <dd className="text-[18px] font-semibold tabular-nums">{payments.filter((p) => p.status === "overdue").length}</dd>
              </div>
            </dl>
            {unpaidPrev > 0 && <p className="mt-3 text-[13px] text-ink-soft">{unpaidPrev} flats still owe dues from earlier months.</p>}
          </Panel>

          {pinned && (
            <Panel title="Pinned notice">
              <Badge tone="neutral" className="mb-2">
                {pinned.category}
              </Badge>
              <p className="font-display text-[17px] font-semibold">{pinned.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{pinned.body}</p>
            </Panel>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Recent activity" description="Every change made by the office or the gate.">
          <ul className="space-y-3">
            {activity.slice(0, 7).map((a) => (
              <li key={a.id} className="flex items-start gap-3 text-[14px]">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ink" aria-hidden />
                <span className="min-w-0 flex-1">{a.text}</span>
                <span className="shrink-0 text-[12.5px] text-ink-soft">{ago(a.at)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Coming up" actions={<Link to="/admin/events" className="text-[13px] font-medium underline underline-offset-4">All events</Link>}>
          {nextEvents.length === 0 ? (
            <EmptyState title="Nothing planned" text="Create an event and residents can RSVP." />
          ) : (
            <ul className="divide-y divide-line/70">
              {nextEvents.map((e) => (
                <li key={e.id} className="flex items-center gap-4 py-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-paper-2 text-center leading-none">
                    <span>
                      <span className="block text-[11px] text-ink-soft uppercase">{new Date(e.date).toLocaleDateString("en-IN", { month: "short" })}</span>
                      <span className="block font-display text-[18px] font-semibold">{new Date(e.date).getDate()}</span>
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-medium">{e.title}</p>
                    <p className="truncate text-[13px] text-ink-soft">
                      {e.venue} · {clock(e.date)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] text-ink-soft">{e.going} going</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
