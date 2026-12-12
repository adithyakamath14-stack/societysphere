import { Phone, Plus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { paymentsStore } from "@/api/money";
import { flatsStore, residentsApi, residentsStore } from "@/api/people";
import { useStore } from "@/api/store";
import { AddResidentModal } from "@/components/admin/AddResidentModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterSelect, SearchInput } from "@/components/ui/Fields";
import { ConfirmDialog, Drawer } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { monthKey, monthLabel } from "@/data/sample/helpers";
import { inr, longDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Flat, Resident } from "@/types/domain";

type View = "residents" | "flats";

export default function Residents() {
  const { toast } = useToast();
  const residents = useStore(residentsStore);
  const flats = useStore(flatsStore);
  const payments = useStore(paymentsStore);

  const [view, setView] = useState<View>("residents");
  const [query, setQuery] = useState("");
  const [tower, setTower] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedFlat, setSelectedFlat] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [confirmOut, setConfirmOut] = useState<Resident | null>(null);

  const month = monthKey(0);
  const dueFor = (flatNo: string) => payments.filter((p) => p.flatNo === flatNo && p.status !== "paid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return residents.filter(
      (r) =>
        (tower === "all" || r.flatNo.startsWith(tower)) &&
        (kind === "all" || r.kind === kind) &&
        (status === "all" || r.status === status) &&
        (!q || r.name.toLowerCase().includes(q) || r.flatNo.toLowerCase().includes(q) || r.phone.includes(q)),
    );
  }, [residents, query, tower, kind, status]);

  const pending = residents.filter((r) => r.status === "pending");
  const resident = residents.find((r) => r.id === selected) ?? null;
  const flatResident = (flatNo: string) => residents.find((r) => r.flatNo === flatNo && r.status !== "moved-out");

  const columns: Column<Resident>[] = [
    {
      id: "name",
      header: "Resident",
      sortValue: (r) => r.name,
      cell: (r) => (
        <div className="min-w-0">
          <p className="font-medium">{r.name}</p>
          <p className="text-[12.5px] text-ink-soft">{r.email}</p>
        </div>
      ),
    },
    { id: "flat", header: "Flat", sortValue: (r) => r.flatNo, cell: (r) => <span className="font-medium tabular-nums">{r.flatNo}</span> },
    { id: "kind", header: "Lives as", sortValue: (r) => r.kind, cell: (r) => <Badge tone={r.kind === "owner" ? "neutral" : "outline"}>{r.kind === "owner" ? "Owner" : "Tenant"}</Badge> },
    { id: "members", header: "Members", align: "right", sortValue: (r) => r.members, cell: (r) => <span className="tabular-nums">{r.members}</span> },
    {
      id: "dues",
      header: `${monthLabel(month, "short")} dues`,
      cell: (r) => {
        if (r.status !== "active") return <span className="text-ink-soft">-</span>;
        const due = dueFor(r.flatNo);
        return due.length ? <Badge tone={due.some((d) => d.status === "overdue") ? "amber" : "neutral"}>{inr(due.reduce((s, d) => s + d.amount, 0))} due</Badge> : <span className="text-ink-soft">Paid</span>;
      },
    },
    {
      id: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (r) => (r.status === "pending" ? <Badge tone="amber">Awaiting approval</Badge> : r.status === "moved-out" ? <Badge tone="outline">Moved out</Badge> : <Badge tone="neutral">Active</Badge>),
    },
  ];

  return (
    <>
      <PageHeader
        title="Residents and flats"
        description="Everyone who lives in the society, and the state of every flat."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setAdding("")}>
            Add resident
          </Button>
        }
      />

      {pending.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-ink bg-amber px-4 py-3">
          <Users className="size-5 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1 basis-56 text-[14.5px] font-medium">
            {pending.length} {pending.length === 1 ? "person is" : "people are"} waiting for approval: {pending.map((p) => p.name).join(", ")}.
          </p>
          <Button size="sm" onClick={() => { setView("residents"); setStatus("pending"); }}>
            Show them
          </Button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "residents", label: "Residents", count: residents.filter((r) => r.status !== "moved-out").length },
            { value: "flats", label: "Flats", count: flats.length },
          ]}
        />
      </div>

      {view === "residents" ? (
        <Panel flush>
          <div className="flex flex-wrap gap-2 p-4">
            <SearchInput value={query} onChange={setQuery} placeholder="Search name, flat or phone" label="Search residents" className="flex-1 basis-56" />
            <FilterSelect label="Tower" value={tower} onChange={(e) => setTower(e.target.value)}>
              <option value="all">Both towers</option>
              <option value="A">Tower A</option>
              <option value="B">Tower B</option>
            </FilterSelect>
            <FilterSelect label="Lives as" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">Owners and tenants</option>
              <option value="owner">Owners</option>
              <option value="tenant">Tenants</option>
            </FilterSelect>
            <FilterSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">Any status</option>
              <option value="active">Active</option>
              <option value="pending">Awaiting approval</option>
              <option value="moved-out">Moved out</option>
            </FilterSelect>
          </div>
          <DataTable
            caption="Residents"
            columns={columns}
            rows={filtered}
            rowKey={(r) => r.id}
            onRowClick={(r) => setSelected(r.id)}
            empty={<EmptyState title="No residents match" text="Try a different name or clear the filters." action={<Button onClick={() => { setQuery(""); setTower("all"); setKind("all"); setStatus("all"); }}>Clear filters</Button>} />}
          />
        </Panel>
      ) : (
        <FlatMap flats={flats} residents={residents} dueFor={dueFor} onPick={setSelectedFlat} />
      )}

      {/* resident drawer */}
      <Drawer
        open={Boolean(resident)}
        onClose={() => setSelected(null)}
        title={resident?.name ?? ""}
        footer={
          resident?.status === "pending" ? (
            <>
              <Button onClick={() => { residentsApi.reject(resident.id).then(() => toast("Sign-up declined")); setSelected(null); }}>Decline</Button>
              <Button variant="primary" onClick={() => residentsApi.approve(resident.id).then(() => toast(`${resident.name} approved`))}>
                Approve
              </Button>
            </>
          ) : resident?.status === "active" ? (
            <Button onClick={() => setConfirmOut(resident)}>Mark as moved out</Button>
          ) : undefined
        }
      >
        {resident && (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[14px]">
              <Info label="Flat" value={resident.flatNo} />
              <Info label="Lives as" value={resident.kind === "owner" ? "Owner" : "Tenant"} />
              <Info label="Family members" value={String(resident.members)} />
              <Info label="Living here since" value={longDate(resident.since)} />
              <div className="col-span-2">
                <Info label="Phone" value={<a className="inline-flex items-center gap-1.5 underline underline-offset-4" href={`tel:${resident.phone}`}><Phone className="size-3.5" aria-hidden />{resident.phone}</a>} />
              </div>
              <div className="col-span-2">
                <Info label="Email" value={resident.email} />
              </div>
              <div className="col-span-2">
                <Info label="Vehicles" value={resident.vehicles.length ? resident.vehicles.join(", ") : "None registered"} />
              </div>
            </dl>
            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Recent dues</h3>
              <ul className="divide-y divide-line/70 rounded-xl border border-line">
                {payments
                  .filter((p) => p.flatNo === resident.flatNo)
                  .sort((a, b) => b.month.localeCompare(a.month))
                  .slice(0, 3)
                  .map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[14px]">
                      <span>{monthLabel(p.month)}</span>
                      <span className="flex items-center gap-2">
                        {inr(p.amount)}
                        <Badge tone={p.status === "paid" ? "neutral" : p.status === "overdue" ? "amber" : "outline"}>{p.status}</Badge>
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>

      {/* flat drawer */}
      <Drawer open={Boolean(selectedFlat)} onClose={() => setSelectedFlat(null)} title={selectedFlat ? `Flat ${selectedFlat}` : ""}>
        {selectedFlat && (() => {
          const f = flats.find((x) => x.number === selectedFlat)!;
          const r = flatResident(f.number);
          return (
            <div className="space-y-5 text-[14px]">
              <dl className="grid grid-cols-2 gap-4">
                <Info label="Tower" value={`Tower ${f.tower}`} />
                <Info label="Floor" value={String(f.floor)} />
                <Info label="Size" value={`${f.bhk} BHK`} />
                <Info label="Status" value={r?.status === "pending" ? "Awaiting approval" : f.occupied ? "Occupied" : "Vacant"} />
              </dl>
              {r ? (
                <div className="rounded-xl border border-line p-4">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-ink-soft">{r.kind === "owner" ? "Owner" : "Tenant"} · {r.members} members</p>
                  <Button className="mt-3" size="sm" onClick={() => { setSelectedFlat(null); setSelected(r.id); }}>
                    Open resident
                  </Button>
                </div>
              ) : (
                <EmptyState title="Nobody lives here yet" action={<Button variant="primary" onClick={() => { setSelectedFlat(null); setAdding(f.number); }}>Add resident</Button>} />
              )}
            </div>
          );
        })()}
      </Drawer>

      <AddResidentModal key={adding ?? "closed"} open={adding !== null} onClose={() => setAdding(null)} initialFlat={adding ?? ""} />

      <ConfirmDialog
        open={Boolean(confirmOut)}
        onClose={() => setConfirmOut(null)}
        title={`Mark ${confirmOut?.name ?? ""} as moved out?`}
        body={`Flat ${confirmOut?.flatNo ?? ""} will show as vacant and the resident loses access. Their past dues and records stay.`}
        confirmLabel="Mark as moved out"
        onConfirm={() => {
          if (!confirmOut) return;
          residentsApi.moveOut(confirmOut.id).then(() => toast(`${confirmOut.name} moved out`));
          setSelected(null);
        }}
      />
    </>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12.5px] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

/** Every flat, tower by tower, floor by floor. Tap one to see who lives there. */
function FlatMap({ flats, residents, dueFor, onPick }: { flats: Flat[]; residents: Resident[]; dueFor: (n: string) => unknown[]; onPick: (n: string) => void }) {
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-soft" aria-label="Legend">
        <li className="flex items-center gap-2"><span className="size-4 rounded bg-ink" aria-hidden />Occupied</li>
        <li className="flex items-center gap-2"><span className="size-4 rounded border border-dashed border-ink-soft" aria-hidden />Vacant</li>
        <li className="flex items-center gap-2"><span className="size-4 rounded bg-amber" aria-hidden />Awaiting approval</li>
        <li className="flex items-center gap-2"><span className="size-4 rounded bg-ink ring-2 ring-amber ring-offset-1" aria-hidden />Has unpaid dues</li>
      </ul>
      <div className="grid gap-6 md:grid-cols-2">
        {(["A", "B"] as const).map((t) => (
          <Panel key={t} title={`Tower ${t}`}>
            <div className="space-y-2">
              {[8, 7, 6, 5, 4, 3, 2, 1].map((floor) => (
                <div key={floor} className="grid grid-cols-[2rem_repeat(4,minmax(0,1fr))] items-center gap-2">
                  <span className="text-[12px] text-ink-soft tabular-nums">F{floor}</span>
                  {flats
                    .filter((f) => f.tower === t && f.floor === floor)
                    .map((f) => {
                      const pend = residents.some((r) => r.flatNo === f.number && r.status === "pending");
                      const owes = f.occupied && dueFor(f.number).length > 0;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onPick(f.number)}
                          aria-label={`Flat ${f.number}, ${pend ? "awaiting approval" : f.occupied ? "occupied" : "vacant"}${owes ? ", unpaid dues" : ""}`}
                          className={cn(
                            "h-10 cursor-pointer rounded-lg text-[12.5px] font-medium tabular-nums transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
                            pend ? "bg-amber text-ink" : f.occupied ? "bg-ink text-paper" : "border border-dashed border-ink-soft text-ink-soft",
                            owes && "ring-2 ring-amber ring-offset-2 ring-offset-paper",
                          )}
                        >
                          {f.number}
                        </button>
                      );
                    })}
                </div>
              ))}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
