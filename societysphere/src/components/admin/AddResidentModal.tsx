import { useState } from "react";
import { residentsApi } from "@/api/people";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";

type Errors = Partial<Record<"name" | "flatNo" | "phone" | "email", string>>;

/** Add a resident. Checks run when you press the button; an error clears as soon as you edit that field. */
export function AddResidentModal({ open, onClose, initialFlat = "" }: { open: boolean; onClose: () => void; initialFlat?: string }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", flatNo: initialFlat, kind: "owner" as "owner" | "tenant", phone: "", email: "", members: "2" });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = async () => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = "Enter the resident's name.";
    if (!/^[AB]-[1-8]0[1-4]$/i.test(form.flatNo.trim())) next.flatNo = "Use a flat like A-402. Towers are A and B, floors 1 to 8, units 01 to 04.";
    if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Enter a 10-digit mobile number.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter an email address like name@example.com.";
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    try {
      await residentsApi.add({ name: form.name.trim(), flatNo: form.flatNo, kind: form.kind, phone: form.phone.trim(), email: form.email.trim(), members: Number(form.members) || 1 });
      toast(`${form.name.trim()} added to ${form.flatNo.toUpperCase()}`);
      setForm({ name: "", flatNo: "", kind: "owner", phone: "", email: "", members: "2" });
      onClose();
    } catch (e) {
      setErrors({ flatNo: e instanceof Error ? e.message : "Could not add the resident." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a resident"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            Add resident
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <TextField className="sm:col-span-2" label="Full name" value={form.name} onChange={set("name")} error={errors.name} autoComplete="off" />
        <TextField label="Flat number" value={form.flatNo} onChange={set("flatNo")} error={errors.flatNo} placeholder="A-402" autoComplete="off" />
        <SelectField label="Lives here as" value={form.kind} onChange={set("kind")}>
          <option value="owner">Owner</option>
          <option value="tenant">Tenant</option>
        </SelectField>
        <TextField label="Mobile number" value={form.phone} onChange={set("phone")} error={errors.phone} inputMode="numeric" placeholder="9876543210" />
        <TextField label="Family members" type="number" min={1} max={10} value={form.members} onChange={set("members")} />
        <TextField className="sm:col-span-2" label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
        <button type="submit" className="sr-only" tabIndex={-1}>
          Add resident
        </button>
      </form>
    </Modal>
  );
}
