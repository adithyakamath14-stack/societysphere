import { CalendarDays, CircleCheck, Megaphone, Package, Plus, Siren, UserPlus, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { eventsApi, noticesStore, eventsStore } from "@/api/community";
import { visitorsApi } from "@/api/operations";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button, LinkButton } from "@/components/ui/Button";
import { PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { deliveriesApi } from "@/api/deliveries";
import { useMyBookings, useMyComplaints, useMyDeliveries, useMyPayments, useMyVisitors } from "@/hooks/useMine";
import { ago, inr, longDate, shortDate } from "@/lib/format";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home() {
  const me = useSession()!;
  const { toast } = useToast();
  const visitors = useMyVisitors();
  const complaints = useMyComplaints();
  const payments = useMyPayments();
  const bookings = useMyBookings();
  const notices = useStore(noticesStore);
  const events = useStore(eventsStore);

  const waiting = visitors.filter((v) => v.status === "waiting");
  const inside = visitors.filter((v) => v.status === "inside");
  const openComplaints = complaints.filter((c) => c.status !== "resolved");
  const unrated = complaints.filter((c) => c.status === "resolved" && !c.rating);
  const due = payments.filter((p) => p.status !== "paid");
  const dueTotal = due.reduce((s, p) => s + p.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const nextBooking = bookings.filter((b) => (b.status === "approved" || b.status === "pending") && b.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const pinned = [...notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || +new Date(b.createdAt) - +new Date(a.createdAt))[0];
  const nextEvent = events.filter((e) => e.status === "upcoming").sort((a, b) => +new Date(a.date) - +new Date(b.date))[0];

  const parcels = useMyDeliveries();
  const atGate = parcels.filter((d) => d.status === "arrived");
  const coming = parcels.filter((d) => d.status === "expected");
  const needs = atGate.length + waiting.length + unrated.length + due.filter((p) => p.status === "overdue").length;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${me.name.split(" ")[0]}`}
        description={me.flatNo ? `Flat ${me.flatNo} at ${me.place}.` : me.place}
        actions={
          <>
            <LinkButton to="/resident/emergency" icon={Siren}>
              Emergency
            </LinkButton>
            <LinkButton to="/resident/visitors?invite=1" icon={UserPlus}>
              Invite a visitor
            </LinkButton>
            <LinkButton to="/resident/complaints?raise=1" variant="primary" icon={Plus}>
              Raise a complaint
            </LinkButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="At the gate" value={waiting.length} hint={waiting.length ? "Waiting for you" : `${inside.length} visitor${inside.length === 1 ? "" : "s"} inside`} accent={waiting.length > 0} />
        <StatTile label="Open complaints" value={openComplaints.length} hint={openComplaints.length ? "Being looked at" : "All clear"} />
        <StatTile label="Dues" value={due.length ? inr(dueTotal) : "Paid up"} hint={due.length ? `${due.length} unpaid` : "Nothing to pay"} icon={Wallet} />
        <StatTile label="Deliveries" value={atGate.length ? `${atGate.length} at the gate` : coming.length ? `${coming.length} coming` : "None"} hint={atGate.length ? "Waiting for you" : coming.length ? "On their way" : "Nothing expected"} icon={Package} accent={atGate.length > 0} />
        <StatTile label="Next booking" value={nextBooking ? shortDate(nextBooking.date) : "None"} hint={nextBooking ? nextBooking.slot : "Book the gym or clubhouse"} icon={CalendarDays} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Needs you" description={needs ? "Decide here, or open the page for more." : undefined}>
          {needs === 0 ? (
            <p className="flex items-center gap-2.5 py-2 text-[15px] text-ink-soft">
              <CircleCheck className="size-5 text-ink" aria-hidden /> Nothing needs you right now.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {atGate.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="font-medium">{d.company ? `${d.company} delivery` : "A delivery"} is at the gate</p>
                    <p className="text-[13px] text-ink-soft">
                      {d.courier} · {d.items}
                    </p>
                  </div>
                  <Button variant="primary" size="sm" onClick={() => deliveriesApi.deliver(d.id).then(() => toast("Marked as received"))}>
                    I got it
                  </Button>
                </li>
              ))}
              {waiting.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {v.name} is at the gate
                    </p>
                    <p className="text-[13px] text-ink-soft">
                      {v.purpose} · {ago(v.at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" onClick={() => visitorsApi.approve(v.id, "resident").then(() => toast(`${v.name} approved`))}>
                      Let in
                    </Button>
                    <Button size="sm" onClick={() => visitorsApi.reject(v.id).then(() => toast(`${v.name} turned away`))}>
                      Turn away
                    </Button>
                  </div>
                </li>
              ))}
              {unrated.slice(0, 2).map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{c.title} was fixed</p>
                    <p className="text-[13px] text-ink-soft">How did it go?</p>
                  </div>
                  <LinkButton to="/resident/complaints" size="sm">
                    Rate the fix
                  </LinkButton>
                </li>
              ))}
              {due
                .filter((p) => p.status === "overdue")
                .slice(0, 2)
                .map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {inr(p.amount)} is overdue
                      </p>
                      <p className="text-[13px] text-ink-soft">{p.note ?? "Maintenance"} · due {shortDate(p.dueDate)}</p>
                    </div>
                    <LinkButton to="/resident/payments" size="sm" variant="primary">
                      Pay now
                    </LinkButton>
                  </li>
                ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          {pinned && (
            <Panel title="Latest notice" actions={<Link to="/resident/community" className="text-[13px] underline underline-offset-4">All notices</Link>}>
              <Badge tone="neutral" icon={Megaphone} className="capitalize">
                {pinned.category}
              </Badge>
              <p className="mt-2 text-[16px] font-semibold">{pinned.title}</p>
              <p className="mt-1 line-clamp-3 text-[14px] text-ink-soft">{pinned.body}</p>
            </Panel>
          )}
          {nextEvent && (
            <Panel title="Coming up">
              <p className="text-[16px] font-semibold">{nextEvent.title}</p>
              <p className="mt-0.5 text-[13.5px] text-ink-soft">
                {longDate(nextEvent.date)} · {nextEvent.venue}
              </p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant={nextEvent.mine === "going" ? "primary" : "secondary"} onClick={() => eventsApi.rsvp(nextEvent.id, "going").then(() => toast("See you there"))}>
                  I am going
                </Button>
                <Button size="sm" variant={nextEvent.mine === "maybe" ? "primary" : "secondary"} onClick={() => eventsApi.rsvp(nextEvent.id, "maybe").then(() => toast("Marked as maybe"))}>
                  Maybe
                </Button>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
