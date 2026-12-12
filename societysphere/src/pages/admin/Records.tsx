import { Download, FileText, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { activityStore } from "@/api/activity";
import { recordsApi, recordsStore } from "@/api/community";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput, SelectField, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { ago, clock, downloadCsv, shortDate } from "@/lib/format";
import type { Activity, RecordCategory, SocietyRecord } from "@/types/domain";

const CATEGORIES: RecordCategory[] = ["Minutes", "Bills", "Agreements", "Audit", "Legal"];

export default function Records() {
  const { toast } = useToast();
  const records = useStore(recordsStore);
  const activity = useStore(activityStore);

  const [tab, setTab] = useState<"documents" | "log">("documents");
  const [category, setCategory] = useState<"all" | RecordCategory>("all");
  const [query, setQuery] = useState("");
  const [logQuery, setLogQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<SocietyRecord | null>(null);

  const docs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => (category === "all" || r.category === category) && (!q || r.title.toLowerCase().includes(q)));
  }, [records, category, query]);

  const log = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    return activity.filter((a) => !q || a.text.toLowerCase().includes(q) || a.kind.includes(q));
  }, [activity, logQuery]);

  const docColumns: Column<SocietyRecord>[] = [
    {
      id: "title",
      header: "Document",
      sortValue: (r) => r.title,
      cell: (r) => (
        <span className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-paper-2">
            <FileText className="size-4" aria-hidden />
          </span>
          <span className="font-medium">{r.title}</span>
        </span>
      ),
    },
    { id: "cat", header: "Type", sortValue: (r) => r.category, cell: (r) => <Badge tone="neutral">{r.category}</Badge> },
    { id: "date", header: "Added", sortValue: (r) => r.date, cell: (r) => <span className="text-ink-soft">{shortDate(r.date)}</span> },
    { id: "size", header: "Size", cell: (r) => <span className="text-ink-soft">{r.size}</span> },
    { id: "by", header: "By", cell: (r) => <span className="text-ink-soft">{r.uploadedBy}</span> },
    {
      id: "act",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" icon={Download} onClick={() => toast("Sample document: nothing to download yet")}>
            Open
          </Button>
          <Button size="sm" icon={Trash2} aria-label={`Delete ${r.title}`} onClick={() => setDeleting(r)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const logColumns: Column<Activity>[] = [
    { id: "when", header: "When", sortValue: (a) => a.at, cell: (a) => <span className="whitespace-nowrap text-ink-soft">{ago(a.at)}, {clock(new Date(a.at).toISOString())}</span> },
    { id: "kind", header: "Area", sortValue: (a) => a.kind, cell: (a) => <Badge tone="neutral" className="capitalize">{a.kind}</Badge> },
    { id: "text", header: "What happened", cell: (a) => a.text },
  ];

  return (
    <>
      <PageHeader
        title="Records"
        description="The society's paperwork, and a record of every change made in this dashboard."
        actions={
          tab === "documents" ? (
            <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
              Add a document
            </Button>
          ) : (
            <Button
              icon={Download}
              onClick={() => {
                downloadCsv("activity-log.csv", [["When", "Area", "What happened"], ...log.map((a) => [new Date(a.at).toISOString(), a.kind, a.text])]);
                toast(`Exported ${log.length} entries`);
              }}
            >
              Export CSV
            </Button>
          )
        }
      />

      <div className="mb-4">
        <Segmented
          label="Records"
          value={tab}
          onChange={setTab}
          options={[
            { value: "documents", label: "Documents", count: records.length },
            { value: "log", label: "Activity log", count: activity.length },
          ]}
        />
      </div>

      {tab === "documents" ? (
        <Panel flush>
          <div className="flex flex-wrap items-center gap-3 p-4">
            <SearchInput value={query} onChange={setQuery} placeholder="Search documents" label="Search documents" className="w-full max-w-xs" />
            <Segmented label="Type" value={category} onChange={setCategory} options={[{ value: "all", label: "All" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
          </div>
          <DataTable caption="Society documents" columns={docColumns} rows={docs} rowKey={(r) => r.id} empty={<EmptyState title="No documents" text="Add minutes, bills and agreements so the committee can find them later." />} />
        </Panel>
      ) : (
        <Panel flush>
          <div className="p-4">
            <SearchInput value={logQuery} onChange={setLogQuery} placeholder="Search the log" label="Search the activity log" className="w-full max-w-xs" />
          </div>
          <DataTable caption="Activity log" columns={logColumns} rows={log} rowKey={(a) => a.id} pageSize={12} empty={<EmptyState title="Nothing logged" text="Changes you make appear here." />} />
        </Panel>
      )}

      <AddRecordModal open={adding} onClose={() => setAdding(false)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this document?"
        body={`"${deleting?.title ?? ""}" is removed from the archive for everyone on the committee.`}
        confirmLabel="Delete document"
        onConfirm={() => deleting && recordsApi.remove(deleting.id).then(() => toast("Document deleted"))}
      />
    </>
  );
}

function AddRecordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<RecordCategory>("Minutes");
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (!title.trim()) return setError("Give the document a name.");
    await recordsApi.add({ title: title.trim(), category });
    toast("Document added");
    setTitle("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a document"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Add document
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextField label="Name" value={title} error={error} onChange={(e) => { setTitle(e.target.value); setError(undefined); }} autoComplete="off" />
        <SelectField label="Type" value={category} onChange={(e) => setCategory(e.target.value as RecordCategory)}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
        <p className="text-[13px] text-ink-soft">File upload comes with the backend. For now this adds the entry to the archive.</p>
      </div>
    </Modal>
  );
}
