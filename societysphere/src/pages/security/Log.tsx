import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { useStore } from "@/api/store";
import { visitorsStore } from "@/api/stores";
import { VisitorBadge } from "@/components/common/StatusBadges";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/Fields";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { clock, downloadCsv, shortDate } from "@/lib/format";
import type { Visitor } from "@/types/domain";

export default function Log() {
  const { toast } = useToast();
  const visitors = useStore(visitorsStore);
  const [range, setRange] = useState<"today" | "all">("today");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const today = new Date().toDateString();
    return visitors
      .filter((v) => range === "all" || new Date(v.at).toDateString() === today)
      .filter((v) => !q || [v.name, v.phone, v.flatNo, v.resident, v.vehicle].some((x) => x?.toLowerCase().includes(q)))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }, [visitors, range, query]);

  const columns: Column<Visitor>[] = [
    { id: "time", header: "Time", sortValue: (v) => +new Date(v.at), cell: (v) => <span className="whitespace-nowrap">{shortDate(v.at)}, {clock(v.at)}</span> },
    { id: "name", header: "Visitor", sortValue: (v) => v.name, cell: (v) => <div><p className="font-medium">{v.name}</p><p className="text-[12.5px] text-ink-soft">{v.phone}</p></div> },
    { id: "flat", header: "Visiting", sortValue: (v) => v.flatNo, cell: (v) => <div><p>{v.flatNo}</p><p className="text-[12.5px] text-ink-soft">{v.resident}</p></div> },
    { id: "why", header: "Purpose", cell: (v) => v.purpose },
    { id: "out", header: "Left", cell: (v) => (v.leftAt ? clock(v.leftAt) : <span className="text-ink-soft">-</span>) },
    { id: "status", header: "Status", cell: (v) => <VisitorBadge v={v} /> },
  ];

  return (
    <>
      <PageHeader
        title="Visitor log"
        description="Everyone who came to the gate."
        actions={
          <Button
            icon={Download}
            onClick={() => {
              downloadCsv("visitor-log.csv", [["Time", "Visitor", "Phone", "Flat", "Resident", "Purpose", "Left", "Status"], ...rows.map((v) => [new Date(v.at).toISOString(), v.name, v.phone, v.flatNo, v.resident, v.purpose, v.leftAt ?? "", v.status])]);
              toast(`Exported ${rows.length} rows`);
            }}
          >
            Export CSV
          </Button>
        }
      />
      <Panel flush>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, flat or vehicle" label="Search the log" className="w-full max-w-xs" />
          <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "today", label: "Today" }, { value: "all", label: "All time" }]} />
        </div>
        <DataTable caption="Visitor log" columns={columns} rows={rows} rowKey={(v) => v.id} pageSize={12} empty={<EmptyState title="Nothing logged" text="Visitors appear here as they arrive." />} />
      </Panel>
    </>
  );
}
