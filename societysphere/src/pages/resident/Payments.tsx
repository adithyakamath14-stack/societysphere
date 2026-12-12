import { useState } from "react";
import { paymentsApi } from "@/api/money";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { monthLabel } from "@/data/sample/helpers";
import { useMyPayments } from "@/hooks/useMine";
import { inr, shortDate } from "@/lib/format";
import type { Payment } from "@/types/domain";

export default function Payments() {
  const { toast } = useToast();
  const payments = useMyPayments();
  const [paying, setPaying] = useState<string | null>(null);

  const due = payments.filter((p) => p.status !== "paid");
  const overdue = due.filter((p) => p.status === "overdue");
  const paid = payments.filter((p) => p.status === "paid");
  const year = new Date().getFullYear();
  const paidThisYear = paid.filter((p) => (p.paidOn ?? p.dueDate).startsWith(String(year))).reduce((s, p) => s + p.amount, 0);

  const pay = async (p: Payment) => {
    setPaying(p.id);
    try {
      await paymentsApi.payOnline(p.id);
      toast(`${inr(p.amount)} paid. Thank you.`);
    } finally {
      setPaying(null);
    }
  };

  const columns: Column<Payment>[] = [
    {
      id: "what",
      header: "For",
      sortValue: (p) => p.month,
      cell: (p) => (
        <div>
          <p className="font-medium">{p.note ?? "Maintenance"}</p>
          <p className="text-[12.5px] text-ink-soft">{monthLabel(p.month)}</p>
        </div>
      ),
    },
    { id: "amount", header: "Amount", align: "right", sortValue: (p) => p.amount, cell: (p) => <span className="tabular-nums">{inr(p.amount)}</span> },
    { id: "due", header: "Due", sortValue: (p) => p.dueDate, cell: (p) => <span className="text-ink-soft">{shortDate(p.dueDate)}</span> },
    {
      id: "status",
      header: "Status",
      cell: (p) =>
        p.status === "paid" ? (
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Paid</Badge>
            <span className="text-[12.5px] text-ink-soft">{[p.method, p.paidOn && shortDate(p.paidOn)].filter(Boolean).join(", ")}</span>
          </span>
        ) : (
          <Badge tone={p.status === "overdue" ? "amber" : "outline"}>{p.status === "overdue" ? "Overdue" : "Due"}</Badge>
        ),
    },
    {
      id: "act",
      header: "",
      align: "right",
      cell: (p) =>
        p.status !== "paid" && (
          <Button size="sm" variant="primary" disabled={paying === p.id} onClick={() => pay(p)}>
            {paying === p.id ? "Paying..." : "Pay now"}
          </Button>
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Payments" description="Maintenance and other charges for your flat. Pay online, or at the office and the committee will record it." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="To pay" value={inr(due.reduce((s, p) => s + p.amount, 0))} hint={`${due.length} charge${due.length === 1 ? "" : "s"}`} accent={due.length > 0} />
        <StatTile label="Overdue" value={overdue.length} hint={overdue.length ? "Please pay soon" : "Nothing late"} />
        <StatTile label={`Paid in ${year}`} value={inr(paidThisYear)} hint={`${paid.length} payment${paid.length === 1 ? "" : "s"} in total`} />
      </div>

      <Panel className="mt-6" flush>
        <DataTable caption="Your payments" columns={columns} rows={[...payments].sort((a, b) => +new Date(b.dueDate) - +new Date(a.dueDate))} rowKey={(p) => p.id} empty={<EmptyState title="No charges yet" text="When the committee bills your flat it appears here." />} />
      </Panel>
    </>
  );
}
