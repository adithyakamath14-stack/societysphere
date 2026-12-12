import { MessageSquarePlus, Play, Check } from "lucide-react";
import { useState } from "react";
import { complaintsApi } from "@/api/operations";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { complaintsStore } from "@/api/stores";
import { ComplaintBadge } from "@/components/common/StatusBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { ago, clock, shortDate } from "@/lib/format";
import type { Complaint } from "@/types/domain";

const RANK = { high: 0, medium: 1, low: 2 } as const;

export default function Jobs() {
  const me = useSession()!;
  const all = useStore(complaintsStore);
  const [dialog, setDialog] = useState<{ job: Complaint; kind: "done" | "note" } | null>(null);
  const mine = all.filter((c) => c.assigneeId === me.id);
  const todo = mine.filter((c) => c.status === "assigned" || c.status === "open").sort((a, b) => RANK[a.priority] - RANK[b.priority]);
  const doing = mine.filter((c) => c.status === "in_progress").sort((a, b) => RANK[a.priority] - RANK[b.priority]);
  const done = mine.filter((c) => c.status === "resolved").sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const rated = done.filter((c) => c.rating);
  const avg = rated.length ? rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length : 0;

  return (
    <>
      <PageHeader title="My jobs" description={`Complaints assigned to you, most urgent first. Start a job when you reach the flat, then mark it done with a note.`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="To do" value={todo.length} accent={todo.length > 0} />
        <StatTile label="In progress" value={doing.length} />
        <StatTile label="Finished" value={done.length} />
        <StatTile label="Resident rating" value={avg ? `${avg.toFixed(1)} / 5` : "-"} hint={rated.length ? `${rated.length} rated` : "No ratings yet"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Column title="To do" description="Not started yet" jobs={todo} empty="Nothing waiting. Good work." onAction={setDialog} />
        <Column title="In progress" description="You are on it" jobs={doing} empty="No job in progress." onAction={setDialog} />
      </div>

      <Panel className="mt-6" title="Finished" description="Your last jobs" flush>
        {done.length === 0 ? (
          <EmptyState title="No finished jobs yet" />
        ) : (
          <ul className="divide-y divide-line/70">
            {done.slice(0, 8).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-medium">{c.title}</p>
                  <p className="text-[13px] text-ink-soft">{c.id} · {c.flatNo} · {shortDate(c.createdAt)}</p>
                </div>
                <Badge tone={c.rating ? "amber" : "neutral"}>{c.rating ? `Rated ${c.rating} / 5` : "Not rated"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <JobDialog dialog={dialog} onClose={() => setDialog(null)} />
    </>
  );
}

function Column({ title, description, jobs, empty, onAction }: { title: string; description: string; jobs: Complaint[]; empty: string; onAction: (d: { job: Complaint; kind: "done" | "note" }) => void }) {
  const { toast } = useToast();
  return (
    <Panel title={title} description={description}>
      {jobs.length === 0 ? (
        <p className="py-3 text-ink-soft">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {jobs.map((c) => (
            <li key={c.id} className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={c.priority === "high" ? "amber" : "neutral"} className="capitalize">{c.priority}</Badge>
                <ComplaintBadge status={c.status} />
                <span className="ml-auto text-[12.5px] text-ink-soft">{ago(c.createdAt)}</span>
              </div>
              <p className="mt-2 text-[16px] font-semibold">{c.title}</p>
              <p className="text-[13.5px] text-ink-soft">{c.id} · {c.category} · Flat {c.flatNo} ({c.resident})</p>
              <p className="mt-2 text-[14px] leading-relaxed">{c.description}</p>
              {c.timeline.length > 1 && <p className="mt-2 text-[12.5px] text-ink-soft">Latest: {c.timeline[c.timeline.length - 1].text} ({clock(c.timeline[c.timeline.length - 1].at)})</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {c.status !== "in_progress" ? (
                  <Button size="sm" variant="primary" icon={Play} onClick={() => complaintsApi.setStatus(c.id, "in_progress").then(() => toast("Job started"))}>
                    Start job
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" icon={Check} onClick={() => onAction({ job: c, kind: "done" })}>
                    Mark done
                  </Button>
                )}
                <Button size="sm" icon={MessageSquarePlus} onClick={() => onAction({ job: c, kind: "note" })}>
                  Add a note
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function JobDialog({ dialog, onClose }: { dialog: { job: Complaint; kind: "done" | "note" } | null; onClose: () => void }) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const done = dialog?.kind === "done";

  const submit = async () => {
    if (!dialog) return;
    if (!text.trim()) return setError(done ? "Say what you did, so the resident knows." : "Write the note first.");
    setBusy(true);
    try {
      if (done) await complaintsApi.setStatus(dialog.job.id, "resolved", text.trim());
      else await complaintsApi.note(dialog.job.id, text.trim());
      toast(done ? "Marked done. The resident can rate it now." : "Note added");
      setText("");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(dialog)}
      onClose={() => {
        setError(undefined);
        onClose();
      }}
      title={done ? "Mark this job done" : "Add a note"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Saving..." : done ? "Mark done" : "Add note"}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-[14px] text-ink-soft">{dialog?.job.title} · Flat {dialog?.job.flatNo}</p>
      <TextArea label={done ? "What did you do?" : "Note for the resident and the committee"} value={text} error={error} onChange={(e) => { setText(e.target.value); setError(undefined); }} />
    </Modal>
  );
}
