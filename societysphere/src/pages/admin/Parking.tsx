import { Ban, Car, Bike } from "lucide-react";
import { useMemo, useState } from "react";
import { parkingApi, parkingStore } from "@/api/operations";
import { residentsStore } from "@/api/people";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SearchInput, SelectField, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Drawer } from "@/components/ui/Overlay";
import { PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import type { ParkingSlot, ParkingZone } from "@/types/domain";

const ZONES: { zone: ParkingZone; hint: string }[] = [
  { zone: "Basement A", hint: "Under Tower A" },
  { zone: "Basement B", hint: "Under Tower B" },
  { zone: "Visitor", hint: "Short stays" },
  { zone: "Open", hint: "Two-wheelers and extra cars" },
];

export default function Parking() {
  const { toast } = useToast();
  const slots = useStore(parkingStore);
  const residents = useStore(residentsStore);

  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [releasing, setReleasing] = useState<ParkingSlot | null>(null);

  const selected = slots.find((s) => s.id === selectedId) ?? null;
  const count = (st: ParkingSlot["status"]) => slots.filter((s) => s.status === st).length;
  const q = query.trim().toLowerCase();
  const matches = (s: ParkingSlot) => !q || [s.id, s.flatNo, s.vehicle, s.resident, s.note].some((v) => v?.toLowerCase().includes(q));
  const matchCount = q ? slots.filter(matches).length : null;

  return (
    <>
      <PageHeader title="Parking" description="Click any slot. Assign a free one to a flat, or release and block one." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Free" value={count("free")} hint={`of ${slots.length} slots`} icon={Car} accent />
        <StatTile label="Assigned" value={count("assigned")} hint="To flats" />
        <StatTile label="Visitor bays used" value={`${count("visitor")} of ${slots.filter((s) => s.zone === "Visitor").length}`} />
        <StatTile label="Blocked" value={count("blocked")} hint="Closed for repair" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Find a flat, vehicle or slot" label="Find parking" className="w-full max-w-xs" />
        {matchCount !== null && (
          <p className="text-[14px] text-ink-soft" aria-live="polite">
            {matchCount} {matchCount === 1 ? "slot matches" : "slots match"}
          </p>
        )}
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-soft" aria-label="Legend">
          <li className="flex items-center gap-2"><span className="size-4 rounded border border-dashed border-ink-soft" aria-hidden />Free</li>
          <li className="flex items-center gap-2"><span className="size-4 rounded bg-ink" aria-hidden />Assigned</li>
          <li className="flex items-center gap-2"><span className="size-4 rounded bg-amber" aria-hidden />Visitor</li>
          <li className="flex items-center gap-2"><span className="size-4 rounded border border-ink-soft bg-paper-3" aria-hidden />Blocked</li>
        </ul>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {ZONES.map(({ zone, hint }) => {
          const zoneSlots = slots.filter((s) => s.zone === zone);
          const free = zoneSlots.filter((s) => s.status === "free").length;
          return (
            <Panel key={zone} title={zone} description={`${hint} · ${free} free of ${zoneSlots.length}`}>
              <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {zoneSlots.map((s) => {
                  const hit = matches(s);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(s.id)}
                        aria-label={`Slot ${s.id}, ${s.status}${s.flatNo ? `, ${s.flatNo}` : ""}`}
                        className={cn(
                          "flex h-[3.25rem] w-full cursor-pointer flex-col items-center justify-center rounded-lg text-[12px] leading-tight font-medium transition-[opacity,transform] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
                          s.status === "free" && "border border-dashed border-ink-soft text-ink-soft",
                          s.status === "assigned" && "bg-ink text-paper",
                          s.status === "visitor" && "bg-amber text-ink",
                          s.status === "blocked" && "border border-ink-soft bg-paper-3 text-ink-soft line-through",
                          !hit && "opacity-20",
                          hit && q && "ring-2 ring-amber ring-offset-2 ring-offset-paper",
                        )}
                      >
                        <span className="tabular-nums">{s.id}</span>
                        {s.flatNo && <span className="text-[11px] font-normal opacity-80 tabular-nums">{s.flatNo}</span>}
                        {s.status === "visitor" && <span className="text-[11px] font-normal">Visitor</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          );
        })}
      </div>

      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected ? `Slot ${selected.id}` : ""}>
        {selected && (
          <SlotPanel
            key={selected.id + selected.status}
            slot={selected}
            onAssigned={() => toast(`Slot ${selected.id} assigned`)}
            onRelease={() => setReleasing(selected)}
            onBlock={(note) => parkingApi.block(selected.id, note).then(() => { toast(`Slot ${selected.id} blocked`); setSelectedId(null); })}
            onUnblock={() => parkingApi.release(selected.id).then(() => { toast(`Slot ${selected.id} is free`); setSelectedId(null); })}
            activeResidents={residents.filter((r) => r.status === "active").sort((a, b) => a.flatNo.localeCompare(b.flatNo, undefined, { numeric: true }))}
          />
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(releasing)}
        onClose={() => setReleasing(null)}
        title={`Release slot ${releasing?.id ?? ""}?`}
        body={`${releasing?.vehicle ?? "The vehicle"} will no longer be linked to this slot, and it shows as free straight away.`}
        confirmLabel="Release slot"
        onConfirm={() => {
          if (!releasing) return;
          parkingApi.release(releasing.id).then(() => toast(`Slot ${releasing.id} is free`));
          setSelectedId(null);
        }}
      />
    </>
  );
}

function SlotPanel({
  slot,
  activeResidents,
  onAssigned,
  onRelease,
  onBlock,
  onUnblock,
}: {
  slot: ParkingSlot;
  activeResidents: { id: string; name: string; flatNo: string; vehicles: string[] }[];
  onAssigned: () => void;
  onRelease: () => void;
  onBlock: (note: string) => void;
  onUnblock: () => void;
}) {
  const [flatNo, setFlatNo] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [type, setType] = useState<"Car" | "Bike">(slot.zone === "Open" ? "Bike" : "Car");
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ flat?: string; vehicle?: string }>({});

  const resident = useMemo(() => activeResidents.find((r) => r.flatNo === flatNo), [activeResidents, flatNo]);

  const assign = async () => {
    const next: typeof error = {};
    if (!flatNo) next.flat = "Choose the flat this slot is for.";
    if (vehicle.trim().length < 4) next.vehicle = "Enter the vehicle number, like KA 05 MH 1234.";
    if (next.flat || next.vehicle) return setError(next);
    try {
      await parkingApi.assign(slot.id, { flatNo, vehicle, vehicleType: type });
      onAssigned();
    } catch (e) {
      setError({ flat: e instanceof Error ? e.message : "Could not assign the slot." });
    }
  };

  const Detail = ({ label, value }: { label: string; value: string }) => (
    <div>
      <dt className="text-[12.5px] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );

  if (slot.status === "assigned" || slot.status === "visitor") {
    return (
      <div className="space-y-5 text-[14px]">
        <Badge tone={slot.status === "visitor" ? "amber" : "ink"} icon={slot.vehicleType === "Bike" ? Bike : Car}>
          {slot.status === "visitor" ? "Visitor bay in use" : "Assigned"}
        </Badge>
        <dl className="grid grid-cols-2 gap-4">
          <Detail label="Zone" value={slot.zone} />
          <Detail label="Vehicle" value={slot.vehicle ?? "Not recorded"} />
          {slot.flatNo ? <Detail label="Flat" value={slot.flatNo} /> : <Detail label="For" value={slot.note ?? "Visitor"} />}
          {slot.resident && <Detail label="Resident" value={slot.resident} />}
        </dl>
        <Button variant="primary" onClick={slot.status === "visitor" ? onUnblock : onRelease}>
          {slot.status === "visitor" ? "Visitor has left" : "Release this slot"}
        </Button>
      </div>
    );
  }

  if (slot.status === "blocked") {
    return (
      <div className="space-y-5 text-[14px]">
        <Badge tone="neutral" icon={Ban}>
          Blocked
        </Badge>
        <p className="text-ink-soft">{slot.note ?? "Closed by the office."}</p>
        <Button variant="primary" onClick={onUnblock}>
          Open this slot again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-[15px] font-semibold">Assign to a flat</h3>
        <div className="space-y-4">
          <SelectField
            label="Flat"
            value={flatNo}
            error={error.flat}
            onChange={(e) => {
              const r = activeResidents.find((x) => x.flatNo === e.target.value);
              setFlatNo(e.target.value);
              if (r?.vehicles[0] && !vehicle) setVehicle(r.vehicles[0]);
              setError({ ...error, flat: undefined });
            }}
          >
            <option value="">Choose a flat</option>
            {activeResidents.map((r) => (
              <option key={r.id} value={r.flatNo}>
                {r.flatNo} · {r.name}
              </option>
            ))}
          </SelectField>
          <TextField label="Vehicle number" value={vehicle} error={error.vehicle} onChange={(e) => { setVehicle(e.target.value); setError({ ...error, vehicle: undefined }); }} placeholder="KA 05 MH 1234" hint={resident?.vehicles.length ? `Registered: ${resident.vehicles.join(", ")}` : undefined} autoComplete="off" />
          <SelectField label="Vehicle type" value={type} onChange={(e) => setType(e.target.value as "Car" | "Bike")}>
            <option>Car</option>
            <option>Bike</option>
          </SelectField>
          <Button variant="primary" onClick={assign}>
            Assign slot {slot.id}
          </Button>
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <h3 className="mb-3 text-[15px] font-semibold">Or close it</h3>
        <TextField label="Reason" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Repainting, repair..." />
        <Button className="mt-3" icon={Ban} onClick={() => onBlock(note.trim())}>
          Block this slot
        </Button>
      </div>
    </div>
  );
}
