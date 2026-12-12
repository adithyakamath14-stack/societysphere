import type { Complaint, ComplaintCategory, ComplaintStatus, ParkingSlot, Priority, VehicleKind, VehicleRecord, Visitor, VisitorPurpose } from "@/types/domain";
import { logActivity } from "./activity";
import { sleep } from "./client";
import { CATEGORY_OUT, PURPOSE_OUT, changeThen, realComplaintId, splitFlat } from "./live";
import { isLive, sessionStore } from "./session";
import { complaintsStore, flatsStore, parkingStore, residentsStore, vehiclesStore, visitorsStore } from "./stores";
import { request } from "./client";
import { newId } from "./store";

export { complaintsStore, parkingStore, visitorsStore, vehiclesStore };

const STATUS_TEXT: Record<ComplaintStatus, string> = {
  open: "Reopened",
  assigned: "Assigned to staff",
  in_progress: "Work started",
  resolved: "Marked resolved",
};

const me = () => sessionStore.get();
const now = () => new Date().toISOString();
const hex8 = () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join("");

/* ---------------- visitors ---------------- */
const ARRIVALS: { name: string; purpose: Visitor["purpose"] }[] = [
  { name: "Sunil (Flipkart)", purpose: "Delivery" },
  { name: "Rina Kapoor", purpose: "Guest" },
  { name: "Uber cab", purpose: "Cab" },
  { name: "Plumber from outside", purpose: "Service" },
  { name: "Dr. Anand", purpose: "Guest" },
];

export type WalkIn = { name: string; phone: string; flatNo: string; purpose: VisitorPurpose; vehicle?: string };
export type Invite = { name: string; phone: string; purpose: VisitorPurpose; /** ISO time they should arrive */ arrival: string; /** ISO time they leave, optional */ leave?: string };

const setVisitor = (id: string, patch: Partial<Visitor>) => visitorsStore.set((all) => all.map((x) => (x.id === id ? { ...x, ...patch } : x)));
const findVisitor = (id: string) => visitorsStore.get().find((x) => x.id === id);

function checkCode(v: Visitor, code?: string) {
  if (v.needsCode && v.code && (code ?? "").trim().toLowerCase() !== v.code) {
    throw new Error(code ? "That pass code does not match this visitor." : "Ask the visitor for their pass code or QR code.");
  }
}

export const visitorsApi = {
  /**
   * The office lets a waiting visitor in (`by: "office"`), or the resident approves them (`by: "resident"`).
   * The real backend only lets the resident approve.
   */
  async approve(id: string, by: "office" | "resident" = "office") {
    if (isLive()) {
      if (by === "office") throw new Error("Only the resident can approve a visitor. Ask them to approve it in their app, or turn the visitor away.");
      await changeThen(["visitors"], () => request(`/visitors/${id}/approve`, { method: "PUT" }));
      return;
    }
    await sleep(50);
    const v = findVisitor(id);
    if (!v) return;
    setVisitor(id, by === "office" ? { status: "inside", at: now() } : { status: "expected" });
    logActivity("visitor", by === "office" ? `Let in ${v.name} for ${v.flatNo}` : `${v.resident} approved ${v.name}`);
  },
  async reject(id: string, reason?: string) {
    if (isLive()) return changeThen(["visitors"], () => request(`/visitors/${id}/reject`, { method: "PUT", body: { reason } }));
    await sleep(50);
    const v = findVisitor(id);
    setVisitor(id, { status: "rejected" });
    if (v) logActivity("visitor", `Turned away ${v.name} (${v.flatNo})`);
  },
  /** The guard lets an approved visitor in. Invited visitors must show their pass code. */
  async checkIn(id: string, opts: { code?: string; stayMinutes?: number } = {}) {
    if (isLive()) return changeThen(["visitors"], () => request(`/visitors/${id}/check-in`, { method: "PUT", body: { code: opts.code || undefined, stayMinutes: opts.stayMinutes ?? 60 } }));
    await sleep(50);
    const v = findVisitor(id);
    if (!v) return;
    checkCode(v, opts.code);
    setVisitor(id, { status: "inside", at: now() });
    logActivity("visitor", `Let in ${v.name} for ${v.flatNo}`);
  },
  async checkOut(id: string, code?: string) {
    if (isLive()) return changeThen(["visitors"], () => request(`/visitors/${id}/check-out`, { method: "PUT", body: { code: code || undefined } }));
    await sleep(50);
    const v = findVisitor(id);
    if (!v) return;
    checkCode(v, code);
    setVisitor(id, { status: "left", leftAt: now() });
    logActivity("visitor", `${v.name} checked out`);
  },
  /** The guard logs someone who turned up without an invitation. The resident then approves or declines. */
  async walkIn(input: WalkIn): Promise<void> {
    if (isLive()) {
      const { flatNo, block } = splitFlat(input.flatNo);
      return changeThen(["visitors"], () =>
        request("/visitors/walk-in", { method: "POST", body: { name: input.name.trim(), phone: input.phone.trim(), flatNo, block, purpose: PURPOSE_OUT[input.purpose], numberOfVisitors: 1, vehicleNumber: input.vehicle?.trim() || undefined } }),
      );
    }
    await sleep(50);
    const flat = input.flatNo.trim().toUpperCase();
    const resident = residentsStore.get().find((r) => r.flatNo === flat && r.status === "active");
    if (!resident) throw new Error(`There is no resident in ${input.flatNo.trim() || "that flat"}. Check the flat number.`);
    const visitor: Visitor = { id: newId("v"), name: input.name.trim(), purpose: input.purpose, flatNo: flat, resident: resident.name, phone: input.phone.trim(), status: "waiting", at: now(), vehicle: input.vehicle?.trim() || undefined, source: "walk_in" };
    visitorsStore.set((all) => [visitor, ...all]);
    logActivity("visitor", `${visitor.name} is at the gate for ${visitor.flatNo}`);
  },
  /** A resident invites a guest ahead of time and gets a pass code to share. */
  async invite(input: Invite): Promise<void> {
    if (isLive()) {
      return changeThen(["visitors"], () =>
        request("/visitors/invite", { method: "POST", body: { name: input.name.trim(), phone: input.phone.trim(), purpose: PURPOSE_OUT[input.purpose], expectedArrival: input.arrival, plannedExit: input.leave || undefined } }),
      );
    }
    await sleep(50);
    const user = me()!;
    const visitor: Visitor = { id: newId("v"), name: input.name.trim(), purpose: input.purpose, flatNo: user.flatNo ?? "", resident: user.name, phone: input.phone.trim(), status: "expected", at: input.arrival, source: "invited", code: hex8(), needsCode: true, expiresAt: input.leave };
    visitorsStore.set((all) => [visitor, ...all]);
    logActivity("visitor", `${user.name} invited ${visitor.name}`);
  },
  /** Demo only: a new person reaches the gate and waits for approval. */
  async simulateArrival(): Promise<Visitor> {
    await sleep(50);
    const flats = flatsStore.get().filter((f) => f.occupied);
    const flat = flats[Math.floor(Math.random() * flats.length)];
    const resident = residentsStore.get().find((r) => r.flatNo === flat.number)?.name ?? "Resident";
    const pick = ARRIVALS[Math.floor(Math.random() * ARRIVALS.length)];
    const visitor: Visitor = { id: newId("v"), ...pick, flatNo: flat.number, resident, phone: `97${Math.floor(10000000 + Math.random() * 89999999)}`, status: "waiting", at: now(), source: "walk_in" };
    visitorsStore.set((all) => [visitor, ...all]);
    logActivity("visitor", `${visitor.name} is at the gate for ${visitor.flatNo}`);
    return visitor;
  },
};

/* ---------------- complaints ---------------- */
export type NewComplaint = Pick<Complaint, "title" | "description" | "category" | "priority" | "flatNo">;
export type RaisedComplaint = { title: string; description: string; category: ComplaintCategory; priority: Priority };

const pushTimeline = (id: string, text: string) =>
  complaintsStore.set((all) => all.map((x) => (x.id === id ? { ...x, timeline: [...x.timeline, { at: now(), text }] } : x)));

export const complaintsApi = {
  /** Move a complaint to another status. `note` is what the technician writes when they finish. */
  async setStatus(id: string, status: ComplaintStatus, note?: string) {
    const c = complaintsStore.get().find((x) => x.id === id);
    if (!c || c.status === status) return;
    if (isLive()) {
      if (status === "assigned" && !c.assigneeId) throw new Error("Pick someone to assign it to first.");
      const backend = status === "assigned" ? "open" : status;
      await changeThen(["complaints"], () => request(`/complaints/${realComplaintId(id)}/status`, { method: "PUT", body: { status: backend, resolution: status === "resolved" ? note : undefined, message: note } }));
      return;
    }
    await sleep(40);
    complaintsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status, timeline: [...x.timeline, { at: now(), text: note ? `${STATUS_TEXT[status]}: ${note}` : STATUS_TEXT[status] }] } : x)));
    logActivity("complaint", `${c.id} moved to ${status.replace("_", " ")}`);
  },
  async assign(id: string, assigneeId: string | undefined, staffName?: string) {
    const c = complaintsStore.get().find((x) => x.id === id);
    if (!c) return;
    if (isLive()) {
      if (!assigneeId) throw new Error("A complaint cannot be unassigned. Pick someone else to take it.");
      await changeThen(["complaints"], () => request(`/complaints/${realComplaintId(id)}/assign`, { method: "PUT", body: { assignedTo: assigneeId } }));
      logActivity("complaint", `${c.id} assigned to ${staffName ?? "staff"}`);
      return;
    }
    await sleep(40);
    complaintsStore.set((all) =>
      all.map((x) =>
        x.id === id
          ? { ...x, assigneeId, status: assigneeId && x.status === "open" ? "assigned" : x.status, timeline: [...x.timeline, { at: now(), text: assigneeId ? `Assigned to ${staffName ?? "staff"}` : "Unassigned" }] }
          : x,
      ),
    );
    logActivity("complaint", assigneeId ? `${c.id} assigned to ${staffName ?? "staff"}` : `${c.id} unassigned`);
  },
  /** The office logs a complaint on behalf of a resident. */
  async add(input: NewComplaint): Promise<Complaint> {
    if (isLive()) throw new Error("Complaints are raised by residents. Ask the resident to log it in their own dashboard.");
    await sleep(50);
    const resident = residentsStore.get().find((r) => r.flatNo === input.flatNo.trim().toUpperCase());
    if (!resident) throw new Error(`No resident found for flat ${input.flatNo}.`);
    const complaint: Complaint = {
      ...input,
      flatNo: resident.flatNo,
      id: `C-${1000 + complaintsStore.get().length + 20}`,
      status: "open",
      resident: resident.name,
      createdAt: now(),
      timeline: [{ at: now(), text: "Logged by the office" }],
    };
    complaintsStore.set((all) => [complaint, ...all]);
    logActivity("complaint", `${complaint.id} logged for ${complaint.flatNo}: ${complaint.title}`);
    return complaint;
  },
  /** A resident raises a complaint about their own home or the society. */
  async raise(input: RaisedComplaint): Promise<void> {
    if (isLive()) {
      return changeThen(["complaints"], () =>
        request("/complaints", { method: "POST", body: { title: input.title.trim(), description: input.description.trim(), category: CATEGORY_OUT[input.category], priority: input.priority } }),
      );
    }
    await sleep(50);
    const user = me()!;
    const complaint: Complaint = {
      ...input,
      title: input.title.trim(),
      description: input.description.trim(),
      id: `C-${1000 + complaintsStore.get().length + 20}`,
      status: "open",
      flatNo: user.flatNo ?? "",
      resident: user.name,
      createdAt: now(),
      timeline: [{ at: now(), text: "Reported by resident" }],
    };
    complaintsStore.set((all) => [complaint, ...all]);
    logActivity("complaint", `${complaint.id} raised by ${user.name}: ${complaint.title}`);
  },
  /** A resident rates the fix once a complaint is resolved. */
  async rate(id: string, rating: number, feedback?: string) {
    if (isLive()) return changeThen(["complaints"], () => request(`/complaints/${realComplaintId(id)}/feedback`, { method: "PUT", body: { rating, feedback: feedback || undefined } }));
    await sleep(40);
    complaintsStore.set((all) => all.map((x) => (x.id === id ? { ...x, rating } : x)));
    logActivity("complaint", `${id} rated ${rating} out of 5`);
  },
  /** Add a progress note to the complaint's history. */
  async note(id: string, message: string) {
    if (isLive()) return changeThen(["complaints"], () => request(`/complaints/${realComplaintId(id)}/update`, { method: "POST", body: { message } }));
    await sleep(30);
    pushTimeline(id, message);
  },
};

/* ---------------- parking ---------------- */
// The backend has no parking-slot model, so slots are sample data even when signed in to the real backend.
export const parkingApi = {
  async assign(slotId: string, input: { flatNo: string; vehicle: string; vehicleType: "Car" | "Bike" }) {
    await sleep(40);
    const resident = residentsStore.get().find((r) => r.flatNo === input.flatNo && r.status === "active");
    if (!resident) throw new Error(`No active resident in ${input.flatNo}.`);
    parkingStore.set((all) =>
      all.map((s) =>
        s.id === slotId ? { ...s, status: "assigned", flatNo: resident.flatNo, resident: resident.name, vehicle: input.vehicle.trim().toUpperCase(), vehicleType: input.vehicleType, note: undefined } : s,
      ),
    );
    logActivity("parking", `Slot ${slotId} assigned to ${resident.flatNo}`);
  },
  async release(slotId: string) {
    await sleep(40);
    const slot = parkingStore.get().find((s) => s.id === slotId);
    parkingStore.set((all) => all.map((s) => (s.id === slotId ? { ...s, status: "free", flatNo: undefined, resident: undefined, vehicle: undefined, vehicleType: undefined, note: undefined } : s)));
    if (slot) logActivity("parking", `Slot ${slotId} is free again`);
  },
  async block(slotId: string, note: string) {
    await sleep(40);
    parkingStore.set((all) => all.map((s) => (s.id === slotId ? { ...s, status: "blocked", flatNo: undefined, resident: undefined, vehicle: undefined, vehicleType: undefined, note: note || "Blocked" } : s)));
    logActivity("parking", `Slot ${slotId} blocked: ${note || "no reason given"}`);
  },
};

/** Resident's vehicles, and the gate's entry and exit log. */
export const vehiclesApi = {
  async add(input: { number: string; kind: VehicleKind; brand?: string }): Promise<void> {
    if (isLive()) {
      return changeThen(["vehicles"], () => request("/vehicles/register", { method: "POST", body: { vehicleNumber: input.number.trim().toUpperCase(), vehicleType: input.kind, brand: input.brand?.trim() || undefined } }));
    }
    await sleep(40);
    const user = me()!;
    const number = input.number.trim().toUpperCase();
    if (vehiclesStore.get().some((v) => v.number === number)) throw new Error("That vehicle number is already registered.");
    const v: VehicleRecord = { id: newId("veh"), number, kind: input.kind, label: input.brand?.trim() || undefined, flatNo: user.flatNo ?? "", resident: user.name, inside: false };
    vehiclesStore.set((all) => [v, ...all]);
  },
  async remove(id: string) {
    if (isLive()) return changeThen(["vehicles"], () => request(`/vehicles/${id}`, { method: "DELETE" }));
    await sleep(40);
    vehiclesStore.set((all) => all.filter((v) => v.id !== id));
  },
  /** The guard logs a vehicle coming in or going out. */
  async setInside(id: string, inside: boolean) {
    if (isLive()) return changeThen(["vehicles"], () => request(`/vehicles/${id}/${inside ? "entry" : "exit"}`, { method: "POST", body: {} }));
    await sleep(40);
    vehiclesStore.set((all) => all.map((v) => (v.id === id ? { ...v, inside } : v)));
    const v = vehiclesStore.get().find((x) => x.id === id);
    if (v) logActivity("visitor", `${v.number} ${inside ? "entered" : "left"}`);
  },
};
