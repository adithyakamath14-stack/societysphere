import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { complaintsApi, complaintsStore } from "@/api/operations";
import { staffStore } from "@/api/people";
import { useStore } from "@/api/store";
import { ComplaintCard } from "@/components/admin/ComplaintCard";
import { CATEGORIES, COLUMNS, STATUS_LABEL, priorityRank, staffFor } from "@/components/admin/complaintHelpers";
import { LogComplaintModal } from "@/components/admin/LogComplaintModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FilterSelect, SearchInput } from "@/components/ui/Fields";
import { Drawer } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { clock, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ComplaintStatus } from "@/types/domain";

export default function Complaints() {
  const { toast } = useToast();
  const complaints = useStore(complaintsStore);
  const staff = useStore(staffStore);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<ComplaintStatus | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter(
      (c) =>
        (category === "all" || c.category === category) &&
        (priority === "all" || c.priority === priority) &&
        (assignee === "all" || (assignee === "none" ? !c.assigneeId : c.assigneeId === assignee)) &&
        (!q || c.title.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.flatNo.toLowerCase().includes(q)),
    );
  }, [complaints, query, category, priority, assignee]);

  const move = (id: string, status: ComplaintStatus) => {
    const c = complaints.find((x) => x.id === id);
    if (!c || c.status === status) return;
    complaintsApi.setStatus(id, status).then(() => toast(`${id} moved to ${STATUS_LABEL[status].toLowerCase()}`));
  };

  const assign = (id: string, staffId: string) => {
    const name = staff.find((s) => s.id === staffId)?.name;
    complaintsApi.assign(id, staffId || undefined, name).then(() => toast(staffId ? `${id} assigned to ${name}` : `${id} unassigned`));
  };

  const open = complaints.find((c) => c.id === selected) ?? null;

  return (
    <>
      <PageHeader
        title="Complaints"
        description="Drag a card to change its status, or use the dropdown on the card. Assign it to the right person on the same card."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setLogging(true)}>
            Log a complaint
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Search title, ID or flat" label="Search complaints" className="flex-1 basis-56" />
        <FilterSelect label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="all">Any priority</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </FilterSelect>
        <FilterSelect label="Assigned to" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="all">Anyone</option>
          <option value="none">Unassigned</option>
          {staff
            .filter((s) => s.role !== "Gardener")
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </FilterSelect>
      </div>

      {/* On phones the columns scroll sideways inside this box; on wide screens they sit in a row. */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {COLUMNS.map((col) => {
          const items = shown.filter((c) => c.status === col.id).sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || b.createdAt.localeCompare(a.createdAt));
          const over = overCol === col.id && dragId !== null;
          return (
            <section
              key={col.id}
              aria-label={`${col.label}, ${items.length} complaints`}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setOverCol(col.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || dragId;
                setOverCol(null);
                setDragId(null);
                if (id) move(id, col.id);
              }}
              className={cn(
                "flex min-h-72 w-[84vw] max-w-sm shrink-0 snap-center flex-col rounded-2xl border bg-paper-2/60 p-3 transition-colors sm:w-80 lg:w-auto lg:max-w-none",
                over ? "border-ink bg-amber/25" : "border-line",
              )}
            >
              <header className="mb-3 flex items-center justify-between gap-2 px-1">
                <div>
                  <h2 className="text-[15px] font-semibold">{col.label}</h2>
                  <p className="text-[12px] text-ink-soft">{col.hint}</p>
                </div>
                <Badge tone="neutral" className="tabular-nums">
                  {items.length}
                </Badge>
              </header>
              <ul className="flex flex-1 flex-col gap-2.5">
                {items.map((c) => (
                  <ComplaintCard
                    key={c.id}
                    complaint={c}
                    staff={staff}
                    dragging={dragId === c.id}
                    onOpen={() => setSelected(c.id)}
                    onStatus={(s) => move(c.id, s)}
                    onAssign={(id) => assign(c.id, id)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", c.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(c.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                  />
                ))}
                {items.length === 0 && <li className="grid flex-1 place-items-center rounded-xl border border-dashed border-line p-4 text-center text-[13px] text-ink-soft">Drop a card here</li>}
              </ul>
            </section>
          );
        })}
      </div>

      <Drawer open={Boolean(open)} onClose={() => setSelected(null)} title={open ? `${open.id}: ${open.title}` : ""}>
        {open && (
          <div className="space-y-6 text-[14px]">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={open.priority === "high" ? "amber" : open.priority === "medium" ? "outline" : "neutral"}>{open.priority} priority</Badge>
              <Badge tone="neutral">{open.category}</Badge>
              <Badge tone="ink">{STATUS_LABEL[open.status]}</Badge>
            </div>
            <p className="leading-relaxed text-ink-soft">{open.description}</p>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[12.5px] text-ink-soft">Reported by</dt>
                <dd className="font-medium">{open.resident}</dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-ink-soft">Flat</dt>
                <dd className="font-medium">{open.flatNo}</dd>
              </div>
            </dl>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                Status
                <select value={open.status} onChange={(e) => move(open.id, e.target.value as ComplaintStatus)} className="h-10 cursor-pointer rounded-xl border border-line bg-paper px-3 text-[14px] font-normal focus:border-ink focus:outline-none">
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                Assigned to
                <select value={open.assigneeId ?? ""} onChange={(e) => assign(open.id, e.target.value)} className="h-10 cursor-pointer rounded-xl border border-line bg-paper px-3 text-[14px] font-normal focus:border-ink focus:outline-none">
                  <option value="">Nobody</option>
                  {staffFor(open.category, staff).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div>
              <h3 className="mb-3 text-[15px] font-semibold">History</h3>
              <ol className="space-y-3 border-l border-line pl-4">
                {open.timeline.map((t, i) => (
                  <li key={i} className="relative">
                    <span className="absolute top-[7px] -left-[21px] size-2 rounded-full bg-ink" aria-hidden />
                    <p>{t.text}</p>
                    <p className="text-[12.5px] text-ink-soft">
                      {shortDate(t.at)}, {clock(t.at)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Drawer>

      <LogComplaintModal open={logging} onClose={() => setLogging(false)} />
    </>
  );
}
