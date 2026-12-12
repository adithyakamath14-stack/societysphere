import { Check, DoorOpen, LogOut, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { visitorsApi, visitorsStore } from "@/api/operations";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterSelect, SearchInput } from "@/components/ui/Fields";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { ago, clock } from "@/lib/format";
import type { Visitor, VisitorStatus } from "@/types/domain";

const STATUS: Record<VisitorStatus, { label: string; tone: "neutral" | "amber" | "ink" | "outline" }> = {
  waiting: { label: "At the gate", tone: "amber" },
  inside: { label: "Inside", tone: "ink" },
  expected: { label: "Expected", tone: "outline" },
  left: { label: "Left", tone: "neutral" },
  rejected: { label: "Turned away", tone: "outline" },
};

export default function Visitors() {
  const { toast } = useToast();
  const visitors = useStore(visitorsStore);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | VisitorStatus>("all");
  const [purpose, setPurpose] = useState("all");

  const waiting = visitors.filter((v) => v.status === "waiting");
  const count = (s: VisitorStatus) => visitors.filter((v) => v.status === s).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors
      .filter((v) => (status === "all" || v.status === status) && (purpose === "all" || v.purpose === purpose) && (!q || v.name.toLowerCase().includes(q) || v.flatNo.toLowerCase().includes(q) || v.resident.toLowerCase().includes(q)))
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [visitors, query, status, purpose]);

  const columns: Column<Visitor>[] = [
    {
      id: "name",
      header: "Visitor",
      sortValue: (v) => v.name,
      cell: (v) => (
        <div>
          <p className="font-medium">{v.name}</p>
          {v.vehicle && <p className="text-[12.5px] text-ink-soft">{v.vehicle}</p>}
        </div>
      ),
    },
    {
      id: "flat",
      header: "Visiting",
      sortValue: (v) => v.flatNo,
      cell: (v) => (
        <div>
          <p className="font-medium tabular-nums">{v.flatNo}</p>
          <p className="text-[12.5px] text-ink-soft">{v.resident}</p>
        </div>
      ),
    },
    { id: "purpose", header: "Purpose", sortValue: (v) => v.purpose, cell: (v) => v.purpose },
    {
      id: "time",
      header: "Time",
      sortValue: (v) => v.at,
      cell: (v) => (
        <span className="text-ink-soft">
          {v.status === "expected" ? `Expected ${clock(v.at)}` : v.status === "left" && v.leftAt ? `${clock(v.at)} to ${clock(v.leftAt)}` : ago(v.at)}
        </span>
      ),
    },
    { id: "status", header: "Status", sortValue: (v) => v.status, cell: (v) => <Badge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</Badge> },
    {
      id: "act",
      header: "",
      align: "right",
      cell: (v) =>
        v.status === "inside" ? (
          <Button size="sm" icon={LogOut} onClick={() => visitorsApi.checkOut(v.id).then(() => toast(`${v.name} checked out`))}>
            Check out
          </Button>
        ) : v.status === "expected" ? (
          <Button size="sm" onClick={() => visitorsApi.approve(v.id).then(() => toast(`${v.name} let in`))}>
            Let in
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Visitors"
        description="Who is at the gate, who is inside, and who is on the way. Guards and residents approve too; you can step in here."
        actions={
          <Button variant="secondary" icon={DoorOpen} onClick={() => visitorsApi.simulateArrival().then((v) => toast(`${v.name} reached the gate`))}>
            Simulate a gate arrival
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Inside now" value={count("inside")} icon={DoorOpen} />
        <StatTile label="At the gate" value={waiting.length} hint={waiting.length ? "Waiting for a decision" : "Nobody waiting"} accent={waiting.length > 0} />
        <StatTile label="Expected today" value={count("expected")} hint="Pre-approved by residents" />
        <StatTile label="Seen today" value={count("left") + count("inside")} hint={`${count("rejected")} turned away`} />
      </div>

      <Panel className="mt-6" title="Waiting at the gate" description="Approve or turn away. The resident is told either way.">
        {waiting.length === 0 ? (
          <EmptyState title="Nobody is waiting" text="New arrivals appear here the moment the guard logs them." />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {waiting.map((v) => (
                <motion.li
                  key={v.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-ink bg-paper-2/60 p-3.5"
                >
                  <div className="min-w-0 flex-1 basis-44">
                    <p className="truncate font-medium">{v.name}</p>
                    <p className="truncate text-[13px] text-ink-soft">
                      {v.purpose} for {v.flatNo} ({v.resident}) · {ago(v.at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" icon={Check} onClick={() => visitorsApi.approve(v.id).then(() => toast(`${v.name} let in`))}>
                      Let in
                    </Button>
                    <Button size="sm" icon={X} onClick={() => visitorsApi.reject(v.id).then(() => toast(`${v.name} turned away`))}>
                      Turn away
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Panel>

      <Panel className="mt-6" title="Visitor log" flush>
        <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search visitor, flat or resident" label="Search visitors" className="flex-1 basis-56" />
          <FilterSelect label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            <option value="all">Any purpose</option>
            {["Guest", "Delivery", "Cab", "Service", "Other"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </FilterSelect>
        </div>
        <div className="px-4 pb-4">
          <Segmented
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All", count: visitors.length },
              { value: "waiting", label: "At the gate", count: count("waiting") },
              { value: "inside", label: "Inside", count: count("inside") },
              { value: "expected", label: "Expected", count: count("expected") },
              { value: "left", label: "Left", count: count("left") },
            ]}
          />
        </div>
        <DataTable
          caption="Visitor log"
          columns={columns}
          rows={rows}
          rowKey={(v) => v.id}
          empty={<EmptyState title="No visitors match" text="Change the search or the status filter." />}
        />
      </Panel>
    </>
  );
}
