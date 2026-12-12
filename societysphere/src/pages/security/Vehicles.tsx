import { Bike, Car } from "lucide-react";
import { useMemo, useState } from "react";
import { vehiclesApi } from "@/api/operations";
import { useStore } from "@/api/store";
import { vehiclesStore } from "@/api/stores";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/Fields";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";

export default function Vehicles() {
  const { toast } = useToast();
  const vehicles = useStore(vehiclesStore);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"all" | "inside" | "outside">("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s/g, "");
    return vehicles
      .filter((v) => show === "all" || (show === "inside" ? v.inside : !v.inside))
      .filter((v) => !q || v.number.toLowerCase().replace(/\s/g, "").includes(q) || v.flatNo.toLowerCase().includes(q) || v.resident.toLowerCase().includes(q))
      .sort((a, b) => a.number.localeCompare(b.number));
  }, [vehicles, query, show]);

  const mark = (id: string, number: string, inside: boolean) => vehiclesApi.setInside(id, inside).then(() => toast(`${number} ${inside ? "entered" : "left"}`));

  return (
    <>
      <PageHeader title="Vehicles" description="Registered vehicles. Search a plate when one arrives, and log it in and out." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Registered" value={vehicles.length} />
        <StatTile label="Inside now" value={vehicles.filter((v) => v.inside).length} accent />
        <StatTile label="Outside" value={vehicles.filter((v) => !v.inside).length} />
      </div>

      <Panel className="mt-6" flush>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Number plate, flat or owner" label="Find a vehicle" className="w-full max-w-xs" />
          <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "inside", label: "Inside" }, { value: "outside", label: "Outside" }]} />
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No vehicle found" text="It may not be registered. Log the driver as a visitor instead." />
        ) : (
          <ul className="divide-y divide-line/70 border-t border-line">
            {rows.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">{v.kind === "car" ? <Car className="size-[18px]" aria-hidden /> : <Bike className="size-[18px]" aria-hidden />}</span>
                  <div className="min-w-0">
                    <p className="font-mono text-[15px] font-medium tracking-wide">{v.number}</p>
                    <p className="text-[13px] text-ink-soft">{v.flatNo} · {v.resident}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={v.inside ? "ink" : "outline"}>{v.inside ? "Inside" : "Outside"}</Badge>
                  {v.inside ? (
                    <Button size="sm" onClick={() => mark(v.id, v.number, false)}>Log exit</Button>
                  ) : (
                    <Button size="sm" variant="primary" onClick={() => mark(v.id, v.number, true)}>Log entry</Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
