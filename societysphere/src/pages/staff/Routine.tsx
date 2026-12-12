import { Phone } from "lucide-react";
import { useState } from "react";
import { tasksApi } from "@/api/community";
import { useStore } from "@/api/store";
import { tasksStore } from "@/api/stores";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { longDate } from "@/lib/format";
import type { RoutineTask } from "@/types/domain";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const RANK = { overdue: 0, due_soon: 1, ok: 2 } as const;

export default function Routine() {
  const tasks = useStore(tasksStore);
  const [finishing, setFinishing] = useState<RoutineTask | null>(null);
  const sorted = [...tasks].sort((a, b) => RANK[a.status] - RANK[b.status] || a.daysLeft - b.daysLeft);

  return (
    <>
      <PageHeader title="Routine tasks" description="Jobs that repeat: tank cleaning, fire checks, lift servicing. Mark one done after it is finished and the next date is set for you." />
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Overdue" value={tasks.filter((t) => t.status === "overdue").length} accent={tasks.some((t) => t.status === "overdue")} />
        <StatTile label="Due this week" value={tasks.filter((t) => t.status === "due_soon").length} />
        <StatTile label="On schedule" value={tasks.filter((t) => t.status === "ok").length} />
      </div>

      <Panel className="mt-6" flush>
        {sorted.length === 0 ? (
          <EmptyState title="No routine tasks" text="The committee has not set up any yet." />
        ) : (
          <ul className="divide-y divide-line/70">
            {sorted.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{t.name}</p>
                    <Badge tone={t.status === "overdue" ? "amber" : t.status === "due_soon" ? "outline" : "neutral"}>
                      {t.status === "overdue" ? `${Math.abs(t.daysLeft)} days late` : t.status === "due_soon" ? `Due in ${t.daysLeft} days` : "On schedule"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[13px] text-ink-soft">
                    {t.location} · every {t.intervalDays} days · next {longDate(t.nextDue)}
                    {t.lastDone ? ` · last done ${longDate(t.lastDone)}` : ""}
                  </p>
                  {t.contractor && (
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-soft">
                      <Phone className="size-3.5" aria-hidden /> {t.contractor}
                      {t.contractorPhone && (
                        <>
                          {" "}
                          <a className="underline underline-offset-4" href={`tel:${t.contractorPhone}`}>
                            {t.contractorPhone}
                          </a>
                        </>
                      )}
                    </p>
                  )}
                </div>
                {t.lastDone && t.lastDone.slice(0, 10) >= today() ? (
                  <Badge tone="neutral">Done today</Badge>
                ) : (
                  <Button size="sm" variant={t.status === "ok" ? "secondary" : "primary"} onClick={() => setFinishing(t)}>
                    Mark done
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <FinishDialog task={finishing} onClose={() => setFinishing(null)} />
    </>
  );
}

function FinishDialog({ task, onClose }: { task: RoutineTask | null; onClose: () => void }) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!task) return;
    setBusy(true);
    try {
      await tasksApi.complete(task.id, note.trim() || undefined);
      toast(`${task.name} marked done`);
      setNote("");
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title={`Mark done: ${task?.name ?? ""}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Saving..." : "Mark done"}
          </Button>
        </>
      }
    >
      <TextField label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cleaned both tanks, no leaks" autoComplete="off" />
    </Modal>
  );
}
