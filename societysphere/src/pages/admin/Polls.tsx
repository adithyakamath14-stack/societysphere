import { Plus, Trash2, Vote } from "lucide-react";
import { useState } from "react";
import { pollsApi, pollsStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/data/sample/helpers";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Poll } from "@/types/domain";

export default function Polls() {
  const { toast } = useToast();
  const polls = useStore(pollsStore);
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState<Poll | null>(null);

  const open = polls.filter((p) => p.status === "open");
  const closed = polls.filter((p) => p.status === "closed");

  return (
    <>
      <PageHeader
        title="Polls"
        description="Ask the society a question and see the count as votes come in. One vote per flat."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            Start a poll
          </Button>
        }
      />

      <h2 className="mb-3 text-[17px] font-semibold">Open ({open.length})</h2>
      {open.length === 0 ? (
        <Panel>
          <EmptyState title="No open polls" text="Start one to hear from residents before a decision." />
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {open.map((p) => (
            <PollCard key={p.id} poll={p} onClose={() => setClosing(p)} onVotes={() => pollsApi.simulateVotes(p.id).then(() => toast("A few residents voted"))} />
          ))}
        </div>
      )}

      {closed.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-[17px] font-semibold">Closed ({closed.length})</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {closed.map((p) => (
              <PollCard key={p.id} poll={p} />
            ))}
          </div>
        </>
      )}

      <CreateModal open={creating} onClose={() => setCreating(false)} />

      <ConfirmDialog
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title="Close this poll?"
        body={`Residents can no longer vote on "${closing?.question ?? ""}". The result is kept.`}
        confirmLabel="Close poll"
        onConfirm={() => closing && pollsApi.close(closing.id).then(() => toast("Poll closed"))}
      />
    </>
  );
}

function PollCard({ poll, onClose, onVotes }: { poll: Poll; onClose?: () => void; onVotes?: () => void }) {
  const total = poll.options.reduce((s, o) => s + o.votes, 0);
  const top = Math.max(...poll.options.map((o) => o.votes));
  const turnout = Math.round((total / poll.eligibleFlats) * 100);
  const daysLeft = Math.ceil((new Date(poll.closesOn).getTime() - new Date(dayKey(0)).getTime()) / 86_400_000);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-line bg-paper p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={poll.status === "open" ? "amber" : "neutral"}>{poll.status === "open" ? "Open" : "Closed"}</Badge>
        <span className="text-[12.5px] text-ink-soft">{poll.status === "open" ? (daysLeft > 0 ? `Closes in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}` : "Closes today") : `Closed ${shortDate(poll.closesOn)}`}</span>
      </div>
      <h3 className="font-display text-[18px] leading-snug font-semibold">{poll.question}</h3>

      <ul className="mt-4 space-y-3">
        {poll.options.map((o) => {
          const share = total ? Math.round((o.votes / total) * 100) : 0;
          const leading = total > 0 && o.votes === top;
          return (
            <li key={o.id}>
              <div className="mb-1 flex justify-between gap-3 text-[14px]">
                <span className={cn(leading && "font-semibold")}>{o.label}</span>
                <span className="tabular-nums text-ink-soft">
                  {o.votes} · {share}%
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-paper-3" aria-hidden>
                <div className={cn("h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none", leading ? "bg-amber" : "bg-ink")} style={{ width: `${share}%` }} />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-[13px] text-ink-soft">
          {total} of {poll.eligibleFlats} flats voted ({turnout}%)
        </span>
        {poll.status === "open" && (
          <div className="flex gap-2">
            <Button size="sm" icon={Vote} onClick={onVotes}>
              Add test votes
            </Button>
            <Button size="sm" onClick={onClose}>
              Close poll
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

function CreateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [closesOn, setClosesOn] = useState(dayKey(7));
  const [errors, setErrors] = useState<{ question?: string; options?: string }>({});

  const submit = async () => {
    const filled = options.map((o) => o.trim()).filter(Boolean);
    const next: typeof errors = {};
    if (question.trim().length < 8) next.question = "Write the question in full, so residents understand it.";
    if (filled.length < 2) next.options = "Give at least two options to choose from.";
    if (next.question || next.options) return setErrors(next);
    await pollsApi.create({ question: question.trim(), options: filled, closesOn });
    toast("Poll started");
    setQuestion("");
    setOptions(["", ""]);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start a poll"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Start poll
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextField label="Question" value={question} error={errors.question} onChange={(e) => { setQuestion(e.target.value); setErrors({ ...errors, question: undefined }); }} autoComplete="off" />
        <fieldset className="space-y-2.5">
          <legend className="mb-1.5 text-[13px] font-medium">Options</legend>
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                aria-label={`Option ${i + 1}`}
                value={o}
                onChange={(e) => { setOptions(options.map((x, j) => (j === i ? e.target.value : x))); setErrors({ ...errors, options: undefined }); }}
                className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-[14px] focus:border-ink focus:outline-none"
              />
              {options.length > 2 && (
                <button type="button" aria-label={`Remove option ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-paper-2">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </div>
          ))}
          {errors.options && <p className="text-[12.5px] font-medium">{errors.options}</p>}
          {options.length < 5 && (
            <Button size="sm" icon={Plus} onClick={() => setOptions([...options, ""])}>
              Add an option
            </Button>
          )}
        </fieldset>
        <TextField label="Voting closes on" type="date" min={dayKey(1)} value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
      </div>
    </Modal>
  );
}
