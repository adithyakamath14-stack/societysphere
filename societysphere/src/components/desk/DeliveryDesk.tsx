import { Package, Phone } from "lucide-react";
import { useMemo, useState } from "react";
import { deliveriesApi } from "@/api/deliveries";
import { useStore } from "@/api/store";
import { deliveriesStore } from "@/api/stores";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/Fields";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { ago, clock, shortDate } from "@/lib/format";
import type { Delivery } from "@/types/domain";
import { DeliveryBadge } from "./DeliveryBadge";

type Filter = "now" | "past" | "all";
const isOpen = (d: Delivery) => d.status === "expected" || d.status === "arrived";

/** Couriers the residents are expecting. The guard logs them in and hands the parcel over. */
export function DeliveryDesk({ title = "Deliveries" }: { title?: string }) {
  const { toast } = useToast();
  const all = useStore(deliveriesStore);
  const [filter, setFilter] = useState<Filter>("now");
  const [query, setQuery] = useState("");
  const [turning, setTurning] = useState<Delivery | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((d) => (filter === "all" ? true : filter === "now" ? isOpen(d) : !isOpen(d)))
      .filter((d) => !q || [d.courier, d.company, d.flatNo, d.resident, d.trackingNumber, d.items].some((x) => x?.toLowerCase().includes(q)))
      .sort((a, b) => (a.status === "arrived" ? -1 : 0) - (b.status === "arrived" ? -1 : 0) || +new Date(b.at) - +new Date(a.at));
  }, [all, filter, query]);

  const todayKey = new Date().toDateString();
  return (
    <>
      <PageHeader title={title} description="Parcels and couriers that residents are expecting. Log the courier when they reach the gate, and mark the parcel handed over." />
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="On their way" value={all.filter((d) => d.status === "expected").length} />
        <StatTile label="At the gate now" value={all.filter((d) => d.status === "arrived").length} accent />
        <StatTile label="Delivered today" value={all.filter((d) => d.status === "delivered" && d.deliveredAt && new Date(d.deliveredAt).toDateString() === todayKey).length} />
      </div>

      <div className="mt-6 mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Courier, company, flat or tracking number" label="Search deliveries" className="w-full max-w-sm" />
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "now", label: "Open", count: all.filter(isOpen).length },
            { value: "past", label: "Finished", count: all.filter((d) => !isOpen(d)).length },
            { value: "all", label: "All", count: all.length },
          ]}
        />
      </div>

      <Panel flush>
        {rows.length === 0 ? (
          <EmptyState title="No deliveries here" text={filter === "now" ? "When a resident says a parcel is coming, it shows up here." : "Nothing matches that search."} />
        ) : (
          <ul className="divide-y divide-line/70">
            {rows.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                    <Package className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{d.company ? `${d.company} · ${d.courier}` : d.courier}</p>
                      <DeliveryBadge status={d.status} />
                    </div>
                    <p className="mt-0.5 text-[13.5px] text-ink-soft">
                      For {d.flatNo} ({d.resident}) · {d.items}
                      {d.trackingNumber ? ` · ${d.trackingNumber}` : ""}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">
                      {d.status === "arrived" && d.arrivedAt
                        ? `Reached the gate ${ago(d.arrivedAt)}`
                        : d.status === "delivered" && d.deliveredAt
                          ? `Handed over ${shortDate(d.deliveredAt)}, ${clock(d.deliveredAt)}`
                          : d.status === "rejected"
                            ? d.reason ?? "Turned away"
                            : d.expectedAt
                              ? `Expected ${shortDate(d.expectedAt)}, ${clock(d.expectedAt)}`
                              : `Added ${ago(d.at)}`}
                      {d.notes ? ` · ${d.notes}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={`tel:${d.phone}`} aria-label={`Call ${d.courier}`} className="inline-flex h-8 items-center gap-2 rounded-xl border border-line px-3 text-[13px] hover:border-ink">
                    <Phone className="size-3.5" aria-hidden /> {d.phone}
                  </a>
                  {d.status === "expected" && (
                    <>
                      <Button size="sm" onClick={() => setTurning(d)}>Turn away</Button>
                      <Button size="sm" variant="primary" onClick={() => deliveriesApi.checkIn(d.id).then(() => toast(`${d.courier} logged at the gate`))}>
                        Log arrival
                      </Button>
                    </>
                  )}
                  {d.status === "arrived" && (
                    <Button size="sm" variant="primary" onClick={() => deliveriesApi.deliver(d.id).then(() => toast("Marked as handed over"))}>
                      Handed over
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(turning)}
        onClose={() => setTurning(null)}
        title="Turn this courier away?"
        body={`${turning?.courier ?? ""} will not be let in, and ${turning?.resident ?? "the resident"} is told.`}
        confirmLabel="Turn courier away"
        onConfirm={() => turning && deliveriesApi.reject(turning.id, "Turned away at the gate").then(() => toast("Courier turned away"))}
      />
    </>
  );
}
