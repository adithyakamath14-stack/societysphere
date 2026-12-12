import { Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { noticesApi, noticesStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SearchInput, SelectField, TextArea, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { ago } from "@/lib/format";
import type { Notice, NoticeCategory } from "@/types/domain";

const AUDIENCE: Record<Notice["audience"], string> = { all: "Everyone", "tower-a": "Tower A", "tower-b": "Tower B", owners: "Owners only" };
const CATEGORIES: NoticeCategory[] = ["general", "maintenance", "security", "emergency"];

export default function Notices() {
  const { toast } = useToast();
  const notices = useStore(noticesStore);
  const [category, setCategory] = useState<"all" | NoticeCategory>("all");
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [deleting, setDeleting] = useState<Notice | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notices
      .filter((n) => (category === "all" || n.category === category) && (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
  }, [notices, category, query]);

  return (
    <>
      <PageHeader
        title="Notices"
        description="Post once and every resident in the audience sees it. Pin the important ones to the top."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setComposing(true)}>
            Post a notice
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search notices" label="Search notices" className="w-full max-w-xs" />
        <Segmented
          label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "all", label: "All", count: notices.length }, ...CATEGORIES.map((c) => ({ value: c, label: c[0].toUpperCase() + c.slice(1), count: notices.filter((n) => n.category === c).length }))]}
        />
      </div>

      {rows.length === 0 ? (
        <Panel>
          <EmptyState title="No notices here" text="Post a notice and it shows up for residents straight away." action={<Button variant="primary" onClick={() => setComposing(true)}>Post a notice</Button>} />
        </Panel>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((n) => (
            <li key={n.id} className="flex min-w-0 flex-col rounded-2xl border border-line bg-paper p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone={n.category === "emergency" ? "amber" : n.category === "general" ? "neutral" : "outline"}>{n.category}</Badge>
                <Badge tone="neutral">{AUDIENCE[n.audience]}</Badge>
                {n.pinned && (
                  <Badge tone="ink" icon={Pin}>
                    Pinned
                  </Badge>
                )}
              </div>
              <h2 className="font-display text-[19px] leading-snug font-semibold">{n.title}</h2>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-soft">{n.body}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-[12.5px] text-ink-soft">
                  {n.author}, {ago(n.createdAt)}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" icon={n.pinned ? PinOff : Pin} onClick={() => noticesApi.togglePin(n.id).then(() => toast(n.pinned ? "Unpinned" : "Pinned to the top"))}>
                    {n.pinned ? "Unpin" : "Pin"}
                  </Button>
                  <Button size="sm" icon={Trash2} onClick={() => setDeleting(n)}>
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ComposeModal open={composing} onClose={() => setComposing(false)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this notice?"
        body={`"${deleting?.title ?? ""}" disappears for every resident. This cannot be undone.`}
        confirmLabel="Delete notice"
        onConfirm={() => deleting && noticesApi.remove(deleting.id).then(() => toast("Notice deleted"))}
      />
    </>
  );
}

function ComposeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", body: "", category: "general" as NoticeCategory, audience: "all" as Notice["audience"], pinned: false });
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({});

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = "Give the notice a short title.";
    if (form.body.trim().length < 10) next.body = "Write at least a sentence so residents know what to do.";
    if (next.title || next.body) return setErrors(next);
    await noticesApi.create({ ...form, title: form.title.trim(), body: form.body.trim() });
    toast("Notice posted");
    setForm({ title: "", body: "", category: "general", audience: "all", pinned: false });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Post a notice"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Post notice
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Title" value={form.title} error={errors.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrors({ ...errors, title: undefined }); }} autoComplete="off" />
        <SelectField label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NoticeCategory })}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c[0].toUpperCase() + c.slice(1)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Who should see it" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as Notice["audience"] })}>
          {Object.entries(AUDIENCE).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </SelectField>
        <TextArea className="sm:col-span-2" label="Message" value={form.body} error={errors.body} onChange={(e) => { setForm({ ...form, body: e.target.value }); setErrors({ ...errors, body: undefined }); }} />
        <label className="flex cursor-pointer items-center gap-2.5 text-[14px] sm:col-span-2">
          <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} className="size-4 cursor-pointer accent-ink" />
          Pin to the top of the notice board
        </label>
      </div>
    </Modal>
  );
}
