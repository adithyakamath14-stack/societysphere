import { BellRing, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { paymentsApi, paymentsStore } from "@/api/money";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterSelect, SearchInput, SelectField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { monthKey, monthLabel } from "@/data/sample/helpers";
import { downloadCsv, inr, shortDate } from "@/lib/format";
import type { Payment, PaymentMethod, PaymentStatus } from "@/types/domain";

const METHODS: PaymentMethod[] = ["UPI", "Cash", "Cheque", "Card"];

export default function Payments() {
  const { toast } = useToast();
  const payments = useStore(paymentsStore);

  const [month, setMonth] = useState(monthKey(0));
  const [status, setStatus] = useState<"all" | PaymentStatus>("all");
  const [tower, setTower] = useState("all");
  const [query, setQuery] = useState("");
  const [recording, setRecording] = useState<Payment | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("UPI");

  const forMonth = payments.filter((p) => p.month === month);
  const sum = (list: Payment[]) => list.reduce((s, p) => s + p.amount, 0);
  const by = (s: PaymentStatus) => forMonth.filter((p) => p.status === s);
  const billed = sum(forMonth);
  const collected = sum(by("paid"));
  const pct = billed ? Math.round((collected / billed) * 100) : 0;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return forMonth.filter((p) => (status === "all" || p.status === status) && (tower === "all" || p.flatNo.startsWith(tower)) && (!q || p.flatNo.toLowerCase().includes(q) || p.resident.toLowerCase().includes(q)));
  }, [forMonth, status, tower, query]);

  const columns: Column<Payment>[] = [
    { id: "flat", header: "Flat", sortValue: (p) => p.flatNo, cell: (p) => <span className="font-medium tabular-nums">{p.flatNo}</span> },
    { id: "resident", header: "Resident", sortValue: (p) => p.resident, cell: (p) => p.resident },
    { id: "amount", header: "Amount", align: "right", sortValue: (p) => p.amount, cell: (p) => <span className="tabular-nums">{inr(p.amount)}</span> },
    { id: "due", header: "Due date", sortValue: (p) => p.dueDate, cell: (p) => <span className="text-ink-soft">{shortDate(p.dueDate)}</span> },
    {
      id: "status",
      header: "Status",
      sortValue: (p) => p.status,
      cell: (p) =>
        p.status === "paid" ? (
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Paid</Badge>
            <span className="text-[12.5px] text-ink-soft">
              {p.method}, {p.paidOn && shortDate(p.paidOn)}
            </span>
          </span>
        ) : (
          <Badge tone={p.status === "overdue" ? "amber" : "outline"}>{p.status === "overdue" ? "Overdue" : "Pending"}</Badge>
        ),
    },
    {
      id: "act",
      header: "",
      align: "right",
      cell: (p) =>
        p.status !== "paid" ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => paymentsApi.remind(p.id).then(() => toast(`Reminder sent to ${p.resident}`))}>
              Remind
            </Button>
            <Button size="sm" variant="primary" onClick={() => { setMethod("UPI"); setRecording(p); }}>
              Record payment
            </Button>
          </div>
        ) : null,
    },
  ];

  const monthOptions = [0, -1, -2].map((o) => monthKey(o));

  return (
    <>
      <PageHeader
        title="Payments"
        description="Maintenance dues, flat by flat. Record cash, cheque and UPI payments as they arrive."
        actions={
          <>
            <Button
              icon={BellRing}
              disabled={by("overdue").length === 0}
              onClick={() => paymentsApi.remindOverdue(month).then((n) => toast(`Reminders sent to ${n} flats`))}
            >
              Remind all overdue
            </Button>
            <Button
              icon={Download}
              onClick={() => {
                downloadCsv(`dues-${month}.csv`, [
                  ["Flat", "Resident", "Month", "Amount", "Status", "Due date", "Paid on", "Method"],
                  ...rows.map((p) => [p.flatNo, p.resident, p.month, p.amount, p.status, p.dueDate, p.paidOn, p.method]),
                ]);
                toast(`Exported ${rows.length} rows`);
              }}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <div className="mb-5">
        <Segmented label="Month" value={month} onChange={setMonth} options={monthOptions.map((m) => ({ value: m, label: monthLabel(m) }))} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Billed" value={inr(billed)} hint={`${forMonth.length} flats`} />
        <StatTile label="Collected" value={inr(collected)} hint={`${pct}% of billed`} accent />
        <StatTile label="Pending" value={inr(sum(by("pending")))} hint={`${by("pending").length} flats, not yet due`} />
        <StatTile label="Overdue" value={inr(sum(by("overdue")))} hint={`${by("overdue").length} flats`} />
      </div>

      <Panel className="mt-6" flush>
        <div className="flex flex-wrap items-center gap-2 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search flat or resident" label="Search payments" className="flex-1 basis-56" />
          <FilterSelect label="Tower" value={tower} onChange={(e) => setTower(e.target.value)}>
            <option value="all">Both towers</option>
            <option value="A">Tower A</option>
            <option value="B">Tower B</option>
          </FilterSelect>
        </div>
        <div className="px-4 pb-4">
          <Segmented
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All", count: forMonth.length },
              { value: "paid", label: "Paid", count: by("paid").length },
              { value: "pending", label: "Pending", count: by("pending").length },
              { value: "overdue", label: "Overdue", count: by("overdue").length },
            ]}
          />
        </div>
        <DataTable caption={`Maintenance dues for ${monthLabel(month)}`} columns={columns} rows={rows} rowKey={(p) => p.id} empty={<EmptyState title="No dues match" text="Change the month, status or search." />} />
      </Panel>

      <Modal
        open={Boolean(recording)}
        onClose={() => setRecording(null)}
        title="Record a payment"
        footer={
          <>
            <Button onClick={() => setRecording(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!recording) return;
                paymentsApi.markPaid(recording.id, method).then(() => toast(`${inr(recording.amount)} recorded for ${recording.flatNo}`));
                setRecording(null);
              }}
            >
              Record {recording ? inr(recording.amount) : ""}
            </Button>
          </>
        }
      >
        {recording && (
          <div className="space-y-4">
            <p className="text-[14.5px] text-ink-soft">
              {recording.resident}, {recording.flatNo}, {monthLabel(recording.month)}
            </p>
            <SelectField label="Paid by" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </SelectField>
          </div>
        )}
      </Modal>
    </>
  );
}
