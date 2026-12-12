import { Bike, Car, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { vehiclesApi } from "@/api/operations";
import { parkingStore } from "@/api/stores";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { useMyVehicles } from "@/hooks/useMine";
import type { VehicleKind, VehicleRecord } from "@/types/domain";

const KINDS: { value: VehicleKind; label: string }[] = [
  { value: "car", label: "Car" },
  { value: "bike", label: "Motorbike" },
  { value: "scooter", label: "Scooter" },
  { value: "bicycle", label: "Bicycle" },
  { value: "other", label: "Other" },
];

export default function Vehicles() {
  const { toast } = useToast();
  const vehicles = useMyVehicles();
  const slots = useStore(parkingStore);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<VehicleRecord | null>(null);
  const slotOf = (v: VehicleRecord) => slots.find((s) => s.vehicle?.replace(/\s/g, "") === v.number.replace(/\s/g, ""))?.id;

  return (
    <>
      <PageHeader
        title="My vehicles"
        description="Register your vehicles so the guard recognises them at the gate."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add a vehicle
          </Button>
        }
      />

      <Panel flush>
        {vehicles.length === 0 ? (
          <EmptyState title="No vehicles registered" text="Add your car or bike and the gate will let it in without a call." />
        ) : (
          <ul className="divide-y divide-line/70">
            {vehicles.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                    {v.kind === "car" ? <Car className="size-5" aria-hidden /> : <Bike className="size-5" aria-hidden />}
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[15.5px] font-medium tracking-wide">{v.number}</p>
                    <p className="text-[13px] text-ink-soft capitalize">{[v.kind, v.label].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {slotOf(v) && <Badge tone="neutral">Slot {slotOf(v)}</Badge>}
                  <Badge tone={v.inside ? "ink" : "outline"}>{v.inside ? "Inside the society" : "Outside"}</Badge>
                  <Button size="sm" icon={Trash2} aria-label={`Remove ${v.number}`} onClick={() => setRemoving(v)}>
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AddVehicle open={adding} onClose={() => setAdding(false)} />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove this vehicle?"
        body={`${removing?.number ?? ""} will no longer be recognised at the gate.`}
        confirmLabel="Remove vehicle"
        onConfirm={() => removing && vehiclesApi.remove(removing.id).then(() => toast("Vehicle removed"))}
      />
    </>
  );
}

function AddVehicle({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ number: "", kind: "car" as VehicleKind, brand: "" });
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (form.number.trim().length < 4) return setError("Enter the number plate, like KA 05 MH 1234.");
    setBusy(true);
    try {
      await vehiclesApi.add(form);
      toast(`${form.number.trim().toUpperCase()} added`);
      setForm({ number: "", kind: "car", brand: "" });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the vehicle.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a vehicle"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Adding..." : "Add vehicle"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Number plate" value={form.number} error={error} onChange={(e) => { setForm({ ...form, number: e.target.value }); setError(undefined); }} placeholder="KA 05 MH 1234" autoComplete="off" />
        <SelectField label="Type" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as VehicleKind })}>
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </SelectField>
        <TextField label="Make (optional)" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Honda" autoComplete="off" />
      </div>
    </Modal>
  );
}
