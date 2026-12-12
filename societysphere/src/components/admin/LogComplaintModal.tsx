import { useState } from "react";
import { complaintsApi } from "@/api/operations";
import { Button } from "@/components/ui/Button";
import { SelectField, TextArea, TextField } from "@/components/ui/Fields";
import { Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";
import type { ComplaintCategory, Priority } from "@/types/domain";
import { CATEGORIES, PRIORITIES } from "./complaintHelpers";

/** The office logs a complaint on behalf of a resident who phoned or walked in. */
export function LogComplaintModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", flatNo: "", category: "Plumbing" as ComplaintCategory, priority: "medium" as Priority, description: "" });
  const [errors, setErrors] = useState<Partial<Record<"title" | "flatNo", string>>>({});

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = "Say what the problem is in a few words.";
    if (!form.flatNo.trim()) next.flatNo = "Enter the flat, like A-402.";
    if (Object.keys(next).length) return setErrors(next);
    try {
      const c = await complaintsApi.add({ ...form, title: form.title.trim(), flatNo: form.flatNo.trim().toUpperCase() });
      toast(`${c.id} logged`);
      setForm({ title: "", flatNo: "", category: "Plumbing", priority: "medium", description: "" });
      onClose();
    } catch (e) {
      setErrors({ flatNo: e instanceof Error ? e.message : "Could not log the complaint." });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log a complaint"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Log complaint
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
        <TextField className="sm:col-span-2" label="What is wrong?" value={form.title} onChange={set("title")} error={errors.title} autoComplete="off" />
        <TextField label="Flat number" value={form.flatNo} onChange={set("flatNo")} error={errors.flatNo} placeholder="A-402" autoComplete="off" />
        <SelectField label="Category" value={form.category} onChange={set("category")}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
        <SelectField className="sm:col-span-2" label="Priority" value={form.priority} onChange={set("priority")}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p[0].toUpperCase() + p.slice(1)}
            </option>
          ))}
        </SelectField>
        <TextArea className="sm:col-span-2" label="Details" hint="Optional. Where exactly, since when." value={form.description} onChange={set("description")} />
        <button type="submit" className="sr-only" tabIndex={-1}>
          Log complaint
        </button>
      </form>
    </Modal>
  );
}
