import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { paymentsStore } from "@/api/money";
import { complaintsStore } from "@/api/operations";
import { flatsStore } from "@/api/people";
import { useStore } from "@/api/store";
import { BarChart, HBars, LineChart } from "@/components/ui/Charts";
import { Button } from "@/components/ui/Button";
import { PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { monthKey, monthLabel } from "@/data/sample/helpers";
import { buildHistory, complaintsByCategory, facilityUsage, visitorsPerDay } from "@/data/sample/money";
import { downloadCsv, inr } from "@/lib/format";

const compact = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`);

export default function Reports() {
  const { toast } = useToast();
  const payments = useStore(paymentsStore);
  const complaints = useStore(complaintsStore);
  const flats = useStore(flatsStore);
  const [range, setRange] = useState<"6" | "12">("6");

  // Past months are sample history. This month comes from the live payment records.
  const history = useMemo(() => {
    const h = buildHistory();
    const thisMonth = payments.filter((p) => p.month === monthKey(0));
    const last = h[h.length - 1];
    last.billed = thisMonth.reduce((s, p) => s + p.amount, 0);
    last.collected = thisMonth.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
    return h;
  }, [payments]);
  const visitors = useMemo(() => visitorsPerDay(), []);

  const months = history.slice(-Number(range));
  const closed = months.slice(0, -1);
  const rate = closed.length ? closed.reduce((s, m) => s + m.collected / m.billed, 0) / closed.length : 0;
  const avgRes = months.reduce((s, m) => s + m.avgResolutionDays, 0) / months.length;
  const occupancy = Math.round((flats.filter((f) => f.occupied).length / flats.length) * 100);
  const open = complaints.filter((c) => c.status !== "resolved").length;
  const weekday = visitors.slice(0, 14).filter((_, i) => i % 7 < 5);
  const avgVisitors = Math.round(visitors.reduce((s, v) => s + v.value, 0) / visitors.length);

  return (
    <>
      <PageHeader
        title="Reports"
        description="How the society is doing: money collected, how fast problems get fixed, and how busy the gate is."
        actions={<Segmented label="Time range" value={range} onChange={setRange} options={[{ value: "6", label: "6 months" }, { value: "12", label: "12 months" }]} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Average collection" value={`${Math.round(rate * 100)}%`} hint={`Closed months, last ${closed.length}`} accent />
        <StatTile label="Avg time to resolve" value={`${avgRes.toFixed(1)} days`} hint="Complaints, per month average" />
        <StatTile label="Open complaints" value={open} hint="Right now" />
        <StatTile label="Flats occupied" value={`${occupancy}%`} hint={`${flats.filter((f) => f.occupied).length} of ${flats.length}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Maintenance collected"
          description="Dark bar is collected, pale bar is billed. The amber bar is this month, still coming in."
          actions={
            <Button
              size="sm"
              icon={Download}
              onClick={() => {
                downloadCsv("collection.csv", [["Month", "Billed", "Collected", "Collected %"], ...months.map((m) => [m.month, m.billed, m.collected, Math.round((m.collected / m.billed) * 100)])]);
                toast("Exported collection report");
              }}
            >
              Export CSV
            </Button>
          }
          className="lg:col-span-2"
        >
          <BarChart
            label="Maintenance billed and collected by month"
            height={200}
            format={inr}
            data={months.map((m, i) => ({ label: monthLabel(m.month, "short").slice(0, 3), value: m.collected, target: m.billed, highlight: i === months.length - 1 }))}
          />
          <p className="mt-3 text-[13px] text-ink-soft">Billed per month is about {compact(months[0].billed)}. {monthLabel(months[months.length - 1].month)} has {inr(months[months.length - 1].collected)} so far.</p>
        </Panel>

        <Panel
          title="Complaints by type"
          description="Last 12 months."
          actions={
            <Button
              size="sm"
              icon={Download}
              onClick={() => {
                downloadCsv("complaints-by-type.csv", [["Category", "Complaints"], ...complaintsByCategory.map((c) => [c.label, c.value])]);
                toast("Exported complaints report");
              }}
            >
              Export CSV
            </Button>
          }
        >
          <HBars label="Complaints by category" data={complaintsByCategory} />
        </Panel>

        <Panel title="Days to resolve a complaint" description="Average per month. Lower is better.">
          <LineChart label="Average days to resolve complaints, by month" data={months.map((m) => ({ label: monthLabel(m.month, "short").slice(0, 3), value: m.avgResolutionDays }))} format={(n) => `${n} days`} />
        </Panel>

        <Panel title="Visitors per day" description={`Last 14 days. About ${avgVisitors} a day, busier at weekends.`}>
          <LineChart label="Visitors per day, last 14 days" data={visitors} />
          <p className="mt-3 text-[13px] text-ink-soft">Weekdays average {Math.round(weekday.reduce((s, v) => s + v.value, 0) / Math.max(1, weekday.length))} visitors.</p>
        </Panel>

        <Panel title="Facility use" description="Bookings last month.">
          <HBars label="Bookings by facility" data={facilityUsage} />
        </Panel>
      </div>
    </>
  );
}
