import { Plus, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { complaintsStore } from "@/api/operations";
import { staffApi, staffStore } from "@/api/people";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput, SelectField, TextField } from "@/components/ui/Fields";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { longDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Staff as StaffMember, StaffRole } from "@/types/domain";

const ROLES: StaffRole[] = ["Guard", "Plumber", "Electrician", "Housekeeping", "Gardener", "Lift technician", "Maintenance", "Vendor"];

function DutySwitch({ member, onToggle }: { member: StaffMember; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={member.onDuty}
      aria-label={`${member.name} on duty`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn("relative h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors", member.onDuty ? "border-ink bg-amber" : "border-line bg-paper-3")}
    >
      <span className={cn("absolute top-0.5 left-0.5 size-[18px] rounded-full bg-ink transition-transform motion-reduce:transition-none", member.onDuty && "translate-x-5")} />
    </button>
  );
}

export default function Staff() {
  const { toast } = useToast();
  const staff = useStore(staffStore);
  const complaints = useStore(complaintsStore);
  const [role, setRole] = useState<"all" | StaffRole>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const today = new Date().getDate();
  const rated = staff.filter((s) => s.rating > 0);
  const avg = rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff.filter((s) => (role === "all" || s.role === role) && (!q || s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q)));
  }, [staff, role, query]);

  const selected = staff.find((s) => s.id === selectedId) ?? null;
  const jobsFor = (id: string) => complaints.filter((c) => c.assigneeId === id);

  const toggle = (m: StaffMember) => staffApi.toggleDuty(m.id).then(() => toast(`${m.name} is now ${m.onDuty ? "off duty" : "on duty"}`));

  const columns: Column<StaffMember>[] = [
    {
      id: "name",
      header: "Name",
      sortValue: (s) => s.name,
      cell: (s) => (
        <div>
          <p className="font-medium">{s.name}</p>
          <p className="text-[12.5px] text-ink-soft">{s.role}</p>
        </div>
      ),
    },
    { id: "shift", header: "Shift", sortValue: (s) => s.shift, cell: (s) => s.shift },
    {
      id: "att",
      header: "Present this month",
      sortValue: (s) => s.daysPresent,
      cell: (s) => {
        const days = Math.min(s.daysPresent, today);
        return (
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-20 overflow-hidden rounded-full bg-paper-3" aria-hidden>
              <span className="block h-full rounded-full bg-ink" style={{ width: `${(days / today) * 100}%` }} />
            </span>
            <span className="text-[13px] text-ink-soft tabular-nums">
              {days} of {today} days
            </span>
          </div>
        );
      },
    },
    {
      id: "rating",
      header: "Rating",
      sortValue: (s) => s.rating,
      cell: (s) =>
        s.rating ? (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star className="size-3.5 fill-amber stroke-ink" aria-hidden />
            {s.rating.toFixed(1)}
          </span>
        ) : (
          <span className="text-ink-soft">New</span>
        ),
    },
    { id: "jobs", header: "Jobs done", align: "right", sortValue: (s) => s.jobsDone, cell: (s) => <span className="tabular-nums">{s.jobsDone || "-"}</span> },
    { id: "duty", header: "On duty", cell: (s) => <DutySwitch member={s} onToggle={() => toggle(s)} /> },
  ];

  return (
    <>
      <PageHeader
        title="Staff"
        description="Guards, technicians and housekeeping. Switch someone on duty when they start; open a person to see their jobs."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
            Add staff
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Staff" value={staff.length} />
        <StatTile label="On duty now" value={staff.filter((s) => s.onDuty).length} accent />
        <StatTile label="Guards on duty" value={`${staff.filter((s) => s.role === "Guard" && s.onDuty).length} of ${staff.filter((s) => s.role === "Guard").length}`} />
        <StatTile label="Average rating" value={avg ? avg.toFixed(1) : "-"} hint="Out of 5, from residents" />
      </div>

      <Panel className="mt-6" flush>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or role" label="Search staff" className="w-full max-w-xs" />
          <Segmented label="Role" value={role} onChange={setRole} options={[{ value: "all", label: "All" }, ...ROLES.map((r) => ({ value: r, label: r === "Lift technician" ? "Lift" : r }))]} />
        </div>
        <DataTable caption="Staff" columns={columns} rows={rows} rowKey={(s) => s.id} onRowClick={(s) => setSelectedId(s.id)} empty={<EmptyState title="No staff match" text="Change the role or the search." />} />
      </Panel>

      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected?.name ?? ""}>
        {selected && (
          <div className="space-y-6 text-[14px]">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="neutral">{selected.role}</Badge>
              <Badge tone="outline">{selected.shift} shift</Badge>
              <Badge tone={selected.onDuty ? "amber" : "neutral"}>{selected.onDuty ? "On duty" : "Off duty"}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[12.5px] text-ink-soft">Phone</dt>
                <dd className="font-medium"><a className="underline underline-offset-4" href={`tel:${selected.phone}`}>{selected.phone}</a></dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-ink-soft">Joined</dt>
                <dd className="font-medium">{longDate(selected.joined)}</dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-ink-soft">Rating</dt>
                <dd className="font-medium">{selected.rating ? `${selected.rating.toFixed(1)} out of 5` : "Not rated yet"}</dd>
              </div>
              <div>
                <dt className="text-[12.5px] text-ink-soft">Jobs completed</dt>
                <dd className="font-medium">{selected.jobsDone || "None"}</dd>
              </div>
            </dl>
            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Complaints assigned</h3>
              {jobsFor(selected.id).length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-4 text-center text-ink-soft">Nothing assigned right now.</p>
              ) : (
                <ul className="divide-y divide-line/70 rounded-xl border border-line">
                  {jobsFor(selected.id).map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{c.title}</span>
                        <span className="text-[12.5px] text-ink-soft">{c.id} · {c.flatNo}</span>
                      </span>
                      <Badge tone={c.status === "resolved" ? "neutral" : c.status === "in_progress" ? "amber" : "outline"}>{c.status.replace("_", " ")}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Button onClick={() => toggle(selected)}>{selected.onDuty ? "Mark off duty" : "Mark on duty"}</Button>
          </div>
        )}
      </Drawer>

      <AddStaffModal open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function AddStaffModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const live = useSession()?.mode === "live";
  const [form, setForm] = useState({ name: "", role: "Guard" as StaffRole, phone: "", email: "", shift: "Day" as StaffMember["shift"] });
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({});

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Enter the person's name.";
    if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Enter a 10-digit mobile number.";
    if (live && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter their email. They get a link to set their password.";
    if (next.name || next.phone || next.email) return setErrors(next);
    await staffApi.add({ ...form, name: form.name.trim(), phone: form.phone.trim() });
    toast(`${form.name.trim()} added`);
    setForm({ name: "", role: "Guard", phone: "", email: "", shift: "Day" });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a staff member"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit}>
            Add staff
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Full name" value={form.name} error={errors.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: undefined }); }} autoComplete="off" />
        <SelectField label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </SelectField>
        <SelectField label="Shift" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value as StaffMember["shift"] })}>
          <option>Day</option>
          <option>Night</option>
          <option>General</option>
        </SelectField>
        {live && <TextField className="sm:col-span-2" label="Email" type="email" value={form.email} error={errors.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: undefined }); }} autoComplete="off" />}
        <TextField className="sm:col-span-2" label="Mobile number" value={form.phone} error={errors.phone} inputMode="numeric" onChange={(e) => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: undefined }); }} />
      </div>
    </Modal>
  );
}
