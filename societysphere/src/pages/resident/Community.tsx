import { CalendarDays, Megaphone, Pin } from "lucide-react";
import { useState } from "react";
import { eventsApi, eventsStore, noticesStore, pollsApi, pollsStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { ago, longDate, clock, shortDate } from "@/lib/format";
import type { Poll, SocietyEvent } from "@/types/domain";

type Tab = "notices" | "polls" | "events";

export default function Community() {
  const notices = useStore(noticesStore);
  const polls = useStore(pollsStore);
  const events = useStore(eventsStore);
  const [tab, setTab] = useState<Tab>("notices");

  const sortedNotices = [...notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || +new Date(b.createdAt) - +new Date(a.createdAt));
  const openPolls = polls.filter((p) => p.status === "open").length;
  const upcoming = events.filter((e) => e.status === "upcoming");

  return (
    <>
      <PageHeader title="Notices and polls" description="What the committee wants you to know, what the society is deciding, and what is coming up." />
      <div className="mb-4">
        <Segmented
          label="Section"
          value={tab}
          onChange={setTab}
          options={[
            { value: "notices", label: "Notices", count: notices.length },
            { value: "polls", label: "Polls", count: openPolls || undefined },
            { value: "events", label: "Events", count: upcoming.length || undefined },
          ]}
        />
      </div>

      {tab === "notices" &&
        (sortedNotices.length === 0 ? (
          <Panel>
            <EmptyState title="No notices" text="Announcements from the committee show up here." />
          </Panel>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {sortedNotices.map((n) => (
              <li key={n.id} className={cn("rounded-2xl border bg-paper p-5", n.category === "emergency" ? "border-ink" : "border-line")}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={n.category === "emergency" ? "amber" : "neutral"} icon={Megaphone} className="capitalize">
                    {n.category}
                  </Badge>
                  {n.pinned && (
                    <Badge tone="outline" icon={Pin}>
                      Pinned
                    </Badge>
                  )}
                  <span className="ml-auto text-[12.5px] text-ink-soft">{ago(n.createdAt)}</span>
                </div>
                <h2 className="mt-3 text-[17px] font-semibold">{n.title}</h2>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">{n.body}</p>
                <p className="mt-3 text-[12.5px] text-ink-soft">From {n.author}</p>
              </li>
            ))}
          </ul>
        ))}

      {tab === "polls" &&
        (polls.length === 0 ? (
          <Panel>
            <EmptyState title="No polls" text="When the committee wants your vote, the poll appears here." />
          </Panel>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {polls.map((p) => (
              <PollCard key={p.id} poll={p} />
            ))}
          </ul>
        ))}

      {tab === "events" &&
        (events.length === 0 ? (
          <Panel>
            <EmptyState title="No events" text="Festivals, meetings and drives are listed here." />
          </Panel>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {[...events].sort((a, b) => +new Date(a.date) - +new Date(b.date)).map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </ul>
        ))}
    </>
  );
}

function PollCard({ poll: p }: { poll: Poll }) {
  const { toast } = useToast();
  const total = p.options.reduce((s, o) => s + o.votes, 0);
  const showResults = Boolean(p.myVote) || p.status === "closed";

  return (
    <li className="rounded-2xl border border-line bg-paper p-5">
      <div className="flex items-center gap-2">
        <Badge tone={p.status === "open" ? "amber" : "neutral"}>{p.status === "open" ? "Open" : "Closed"}</Badge>
        <span className="text-[12.5px] text-ink-soft">{p.status === "open" ? `Closes ${shortDate(p.closesOn)}` : `Closed ${shortDate(p.closesOn)}`}</span>
      </div>
      <h2 className="mt-3 text-[17px] font-semibold">{p.question}</h2>
      <ul className="mt-4 space-y-2.5">
        {p.options.map((o) => {
          const pct = total ? Math.round((o.votes / total) * 100) : 0;
          return (
            <li key={o.id}>
              {showResults ? (
                <div>
                  <div className="flex justify-between gap-3 text-[14px]">
                    <span className={cn(p.myVote === o.id && "font-semibold")}>
                      {o.label}
                      {p.myVote === o.id && " (your vote)"}
                    </span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper-3" aria-hidden>
                    <div className={cn("h-full rounded-full", p.myVote === o.id ? "bg-amber" : "bg-ink")} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ) : (
                <Button className="w-full justify-start" onClick={() => pollsApi.vote(p.id, o.id).then(() => toast("Vote recorded"))}>
                  {o.label}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12.5px] text-ink-soft">
        {total} vote{total === 1 ? "" : "s"} so far{showResults ? "" : ". Pick one to vote. You can vote once."}
      </p>
    </li>
  );
}

function EventCard({ event: e }: { event: SocietyEvent }) {
  const { toast } = useToast();
  const open = e.status === "upcoming";
  const choices = [
    { v: "going", label: "I am going" },
    { v: "maybe", label: "Maybe" },
    { v: "no", label: "Cannot make it" },
  ] as const;

  return (
    <li className="rounded-2xl border border-line bg-paper p-5">
      <div className="flex items-center gap-2">
        <Badge tone={open ? "amber" : "neutral"} icon={CalendarDays}>
          {e.status === "upcoming" ? "Upcoming" : e.status === "done" ? "Done" : "Cancelled"}
        </Badge>
        <span className="ml-auto text-[12.5px] text-ink-soft">
          {e.going} going{e.maybe ? `, ${e.maybe} maybe` : ""}
        </span>
      </div>
      <h2 className="mt-3 text-[17px] font-semibold">{e.title}</h2>
      <p className="mt-0.5 text-[13.5px] text-ink-soft">
        {longDate(e.date)}, {clock(e.date)} · {e.venue}
      </p>
      {e.description && <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{e.description}</p>}
      {open && (
        <div className="mt-4 flex flex-wrap gap-2">
          {choices.map((c) => (
            <Button key={c.v} size="sm" variant={e.mine === c.v ? "primary" : "secondary"} aria-pressed={e.mine === c.v} onClick={() => eventsApi.rsvp(e.id, c.v).then(() => toast(c.v === "going" ? "See you there" : "Answer saved"))}>
              {c.label}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}
