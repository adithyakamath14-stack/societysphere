import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { complaintsApi } from "@/api/operations";
import { ComplaintBadge } from "@/components/common/StatusBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField, TextArea, TextField } from "@/components/ui/Fields";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { StarRating } from "@/components/ui/StarRating";
import { useToast } from "@/components/ui/Toast";
import { useMyComplaints } from "@/hooks/useMine";
import { ago, clock, shortDate } from "@/lib/format";
import type { Complaint, ComplaintCategory, Priority } from "@/types/domain";

const CATEGORIES: ComplaintCategory[] = ["Plumbing", "Electrical", "Lift", "Cleaning", "Parking", "Noise", "Security", "Other"];
const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "Low, can wait" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High, urgent" },
];

export default function Complaints() {
  const { toast } = useToast();
  const complaints = useMyComplaints();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const raising = params.get("raise") === "1";

  const rows = complaints.filter((c) => (tab === "open" ? c.status !== "resolved" : c.status === "resolved")).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const selected = complaints.find((c) => c.id === selectedId) ?? null;
  const close = () => setParams({}, { replace: true });

  return (
    <>
      <PageHeader
        title="Complaints"
        description="Tell the committee about a problem. You can follow it here until it is fixed, then rate the fix."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setParams({ raise: "1" }, { replace: true })}>
            Raise a complaint
          </Button>
        }
      />

      <div className="mb-4">
        <Segmented
          label="Show"
          value={tab}
          onChange={setTab}
          options={[
            { value: "open", label: "Open", count: complaints.filter((c) => c.status !== "resolved").length },
            { value: "resolved", label: "Resolved", count: complaints.filter((c) => c.status === "resolved").length },
          ]}
        />
      </div>

      <Panel flush>
        {rows.length === 0 ? (
          <EmptyState title={tab === "open" ? "No open complaints" : "Nothing resolved yet"} text={tab === "open" ? "Something broken or noisy? Raise a complaint and the committee will take it from there." : undefined} />
        ) : (
          <ul className="divide-y divide-line/70">
            {rows.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setSelectedId(c.id)} className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-paper-2/60">
                  <span className="min-w-0">
                    <span className="block font-medium">{c.title}</span>
                    <span className="text-[13px] text-ink-soft">
                      {c.id} · {c.category} · raised {ago(c.createdAt)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {c.status === "resolved" && !c.rating && <Badge tone="amber">Rate the fix</Badge>}
                    <ComplaintBadge status={c.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Detail complaint={selected} onClose={() => setSelectedId(null)} />
      <RaiseModal
        open={raising}
        onClose={close}
        onDone={() => {
          toast("Complaint sent to the committee");
          close();
          setTab("open");
        }}
      />
    </>
  );
}

function Detail({ complaint: c, onClose }: { complaint: Complaint | null; onClose: () => void }) {
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");

  return (
    <Drawer open={Boolean(c)} onClose={onClose} title={c?.title ?? ""}>
      {c && (
        <div className="space-y-6 text-[14px]">
          <div className="flex flex-wrap gap-1.5">
            <ComplaintBadge status={c.status} />
            <Badge tone="neutral">{c.category}</Badge>
            <Badge tone="outline" className="capitalize">
              {c.priority} priority
            </Badge>
          </div>
          <p className="leading-relaxed text-ink-soft">{c.description}</p>

          <div>
            <h3 className="mb-3 text-[15px] font-semibold">What has happened</h3>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {c.timeline.map((t, i) => (
                <li key={i} className="relative">
                  <span aria-hidden className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border border-ink bg-amber" />
                  <p>{t.text}</p>
                  <p className="text-[12.5px] text-ink-soft">
                    {shortDate(t.at)}, {clock(t.at)}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {c.status === "resolved" &&
            (c.rating ? (
              <p className="rounded-xl border border-line bg-paper-2 px-4 py-3">You rated this fix {c.rating} out of 5. Thank you.</p>
            ) : (
              <div className="rounded-xl border border-line p-4">
                <h3 className="text-[15px] font-semibold">How was the fix?</h3>
                <div className="mt-2">
                  <StarRating label="Rate the fix" value={rating} onChange={setRating} />
                </div>
                <TextArea className="mt-3" label="Anything to add? (optional)" rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                <Button
                  className="mt-3"
                  variant="primary"
                  disabled={!rating}
                  onClick={() =>
                    complaintsApi.rate(c.id, rating, feedback).then(() => {
                      toast("Thanks for rating");
                      setRating(0);
                      setFeedback("");
                    })
                  }
                >
                  Send rating
                </Button>
              </div>
            ))}
        </div>
      )}
    </Drawer>
  );
}

function RaiseModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", category: "Plumbing" as ComplaintCategory, priority: "medium" as Priority });
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: typeof errors = {};
    if (form.title.trim().length < 4) next.title = "Give it a short title, like 'Tap leaking in kitchen'.";
    if (form.description.trim().length < 10) next.description = "Describe the problem in a sentence or two.";
    if (next.title || next.description) return setErrors(next);
    setBusy(true);
    try {
      await complaintsApi.raise(form);
      setForm({ title: "", description: "", category: "Plumbing", priority: "medium" });
      onDone();
    } catch (e) {
      setErrors({ title: e instanceof Error ? e.message : "Could not send the complaint." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raise a complaint"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Sending..." : "Send complaint"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="What is wrong?" value={form.title} error={errors.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrors({}); }} autoComplete="off" />
        <SelectField label="Type" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ComplaintCategory })}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
        <SelectField label="How urgent?" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </SelectField>
        <TextArea className="sm:col-span-2" label="Details" value={form.description} error={errors.description} onChange={(e) => { setForm({ ...form, description: e.target.value }); setErrors({}); }} />
      </div>
    </Modal>
  );
}
