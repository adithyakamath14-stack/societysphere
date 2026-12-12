/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  Booking,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  ContactKind,
  DailyHelper,
  Delivery,
  DeliveryStatus,
  EmergencyAlert,
  EmergencyContact,
  EmergencyKind,
  Facility,
  Flat,
  HelpKind,
  HelperMonth,
  Notice,
  NoticeCategory,
  Payment,
  PaymentMethod,
  Poll,
  Priority,
  RecordCategory,
  Resident,
  RoutineTask,
  SocietyEvent,
  SocietyRecord,
  Staff,
  StaffRole,
  Tower,
  VehicleKind,
  VehicleRecord,
  Visitor,
  VisitorPurpose,
} from "@/types/domain";
import { activityStore } from "./activity";
import { request } from "./client";
import { withQuiet } from "./log";
import { setSession, sessionStore, type Me } from "./session";
import * as S from "./stores";

/**
 * Everything that knows what the Express backend returns lives in this file.
 * The rest of the app only sees the types in `@/types/domain`. A backend document comes in,
 * an adapter turns it into one of those types, and the result goes into a store.
 */
type Raw = Record<string, any>;

/* ------------------------------ small helpers ------------------------------ */
const TZ = "Asia/Kolkata";

/**
 * Block names come in many shapes: "A Block", "Tower 1", "Wing C". The short code is the part that tells them apart
 * ("A", "1", "C"). Flats are then written "A-501". We remember which block name each code came from, so a flat
 * typed as "1-101" can be sent back to the backend as "Tower 1".
 */
const blockNames = new Map<string, string>();
export const blockCode = (block?: string): string => {
  const name = (block ?? "").trim();
  if (!name) return "";
  const m = name.match(/^(.+?)\s+(?:block|tower|wing)$/i) ?? name.match(/^(?:block|tower|wing)\s+(.+)$/i);
  const code = (m ? m[1] : name.length <= 3 ? name : name[0]).toUpperCase();
  blockNames.set(code, name);
  return code;
};
/** "1-101" becomes { flatNo: "101", block: "Tower 1" }. A plain "101" has no block. */
export function splitFlat(label: string): { flatNo: string; block?: string } {
  const m = label.trim().toUpperCase().match(/^([A-Z0-9]{1,3})-(.+)$/);
  if (!m) return { flatNo: label.trim() };
  return { flatNo: m[2], block: blockNames.get(m[1]) ?? `${m[1]} Block` };
}
/** "B Block" + "501" becomes "B-501", the way the rest of the UI writes a flat. */
export const flatLabel = (flatNo?: string, block?: string) => (flatNo ? (block ? `${blockCode(block)}-${flatNo}` : flatNo) : "");
const towerOf = (block?: string): Tower => {
  const t = blockCode(block);
  return t === "B" || t === "2" ? "B" : t === "C" || t === "3" ? "C" : "A";
};
const ymd = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });

/** Minutes since midnight, in the society's time zone. */
const minutesOf = (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(iso));
  return Number(parts.find((p) => p.type === "hour")!.value) % 24 * 60 + Number(parts.find((p) => p.type === "minute")!.value);
};
const clock12 = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};
const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
const toMins = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

/** "6 pm to 7:30 pm" back into "18:00" and "19:30". */
export function parseSlot(label: string): { start: string; end: string } | null {
  const m = label.match(/^(\d{1,2})(?::(\d{2}))? (am|pm) to (\d{1,2})(?::(\d{2}))? (am|pm)$/);
  if (!m) return null;
  const conv = (h: string, min: string | undefined, ap: string) => hhmm(((Number(h) % 12) + (ap === "pm" ? 12 : 0)) * 60 + Number(min ?? 0));
  return { start: conv(m[1], m[2], m[3]), end: conv(m[4], m[5], m[6]) };
}

/** Complaint ids are long database ids. Show "C-4F2A1" instead and remember which real id it stands for. */
const complaintIds = new Map<string, string>();
const complaintCode = (real: string) => {
  const code = `C-${real.slice(-5).toUpperCase()}`;
  complaintIds.set(code, real);
  return code;
};
export const realComplaintId = (id: string) => complaintIds.get(id) ?? id;

/* -------------------------------- adapters --------------------------------- */
const PURPOSE_IN: Record<string, VisitorPurpose> = { personal: "Guest", business: "Other", delivery: "Delivery", service: "Service", other: "Other" };
export const PURPOSE_OUT: Record<VisitorPurpose, string> = { Guest: "personal", Delivery: "delivery", Cab: "other", Service: "service", Other: "other" };

export function toVisitor(v: Raw): Visitor {
  const status = ({ pending: "waiting", approved: "expected", checked_in: "inside", checked_out: "left", rejected: "rejected" } as const)[v.status as string] ?? "waiting";
  let code: string | undefined;
  try {
    code = String(JSON.parse(v.qrCode).visitorId).slice(0, 8) || undefined;
  } catch {
    /* only the resident who invited them receives the code */
  }
  return {
    id: v._id,
    name: v.name,
    purpose: PURPOSE_IN[v.purpose] ?? "Other",
    flatNo: flatLabel(v.flatNo, v.block),
    resident: v.residentId?.name ?? "Resident",
    phone: v.phone,
    status,
    at: v.entryTime ?? (status === "expected" && v.expectedArrival ? v.expectedArrival : v.createdAt),
    leftAt: v.exitTime,
    vehicle: v.vehicleNumber || undefined,
    source: v.source === "walk_in" ? "walk_in" : "invited",
    code,
    needsCode: !!v.requiresCode,
    expiresAt: v.expiresAt,
    expired: !!v.expired,
  };
}

const CATEGORY_IN: Record<string, ComplaintCategory> = {
  maintenance: "Maintenance",
  security: "Security",
  cleaning: "Cleaning",
  amenities: "Amenities",
  billing: "Billing",
  noise: "Noise",
  parking: "Parking",
  other: "Other",
};
export const CATEGORY_OUT: Record<ComplaintCategory, string> = {
  Plumbing: "maintenance",
  Electrical: "maintenance",
  Lift: "maintenance",
  Maintenance: "maintenance",
  Parking: "parking",
  Noise: "noise",
  Cleaning: "cleaning",
  Security: "security",
  Amenities: "amenities",
  Billing: "billing",
  Other: "other",
};
export const PRIORITY_OUT: Record<Priority, string> = { low: "low", medium: "medium", high: "high" };

export function toComplaint(c: Raw): Complaint {
  const assignee: string | undefined = c.assignedTo?._id;
  const status: ComplaintStatus =
    c.status === "in_progress" ? "in_progress" : ["resolved", "closed", "rejected"].includes(c.status) ? "resolved" : assignee ? "assigned" : "open";
  const timeline = [
    { at: c.createdAt, text: "Reported by resident" },
    ...(c.assignedAt ? [{ at: c.assignedAt, text: `Assigned to ${c.assignedTo?.name ?? "staff"}` }] : []),
    ...(c.updates ?? []).map((u: Raw) => ({ at: u.updatedAt ?? c.createdAt, text: u.message })),
    ...(c.resolvedAt ? [{ at: c.resolvedAt, text: c.resolution ? `Resolved: ${c.resolution}` : "Marked resolved" }] : []),
  ].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  return {
    id: complaintCode(c._id),
    title: c.title,
    description: c.description,
    category: CATEGORY_IN[c.category] ?? "Other",
    priority: c.priority === "urgent" ? "high" : (c.priority ?? "medium"),
    status,
    flatNo: flatLabel(c.flatNo, c.block),
    resident: c.residentId?.name ?? "Resident",
    createdAt: c.createdAt,
    assigneeId: assignee,
    rating: c.rating || undefined,
    timeline,
  };
}

const METHOD_IN: Record<string, PaymentMethod> = { online: "UPI", upi: "UPI", cash: "Cash", cheque: "Cheque", card: "Card" };
const PAY_NOTE: Record<string, string> = { fine: "Fine", amenity_booking: "Facility booking", other: "Other charge" };

export function toPayment(p: Raw): Payment {
  const due = p.dueDate ? new Date(p.dueDate) : null;
  const paid = p.status === "completed" || p.status === "refunded";
  return {
    id: p._id,
    flatNo: flatLabel(p.flatNo ?? p.residentId?.flatNo, p.block),
    resident: p.residentId?.name ?? "Resident",
    month: p.month ?? ymd(p.dueDate ?? p.createdAt).slice(0, 7),
    amount: p.amount,
    status: paid ? "paid" : due && due.getTime() < Date.now() ? "overdue" : "pending",
    dueDate: p.dueDate ?? p.createdAt,
    paidOn: p.paidAt ? ymd(p.paidAt) : undefined,
    method: paid ? (METHOD_IN[p.paymentMethod] ?? "UPI") : undefined,
    note: PAY_NOTE[p.type],
  };
}

function noticeCategory(n: Raw): NoticeCategory {
  if (n.priority === "urgent") return "emergency";
  if (n.type === "maintenance" || n.category === "maintenance") return "maintenance";
  if (n.category === "security") return "security";
  return "general";
}

export function toNotice(n: Raw): Notice {
  const block = String(n.targetBlocks?.[0] ?? "")[0]?.toUpperCase();
  const audience: Notice["audience"] =
    n.targetAudience === "owners" ? "owners" : n.targetAudience === "specific_blocks" && block === "A" ? "tower-a" : n.targetAudience === "specific_blocks" && block === "B" ? "tower-b" : "all";
  return {
    id: n._id,
    title: n.title,
    body: n.content,
    category: noticeCategory(n),
    audience,
    pinned: n.priority === "high" || n.priority === "urgent",
    createdAt: n.publishedAt ?? n.createdAt,
    author: n.createdBy?.name ?? "Committee",
  };
}

export function toPoll(n: Raw, me: Me | null, eligible: number): Poll {
  const options = (n.pollOptions ?? []).map((o: Raw, i: number) => ({ id: String(i), label: o.option, votes: (o.votes ?? []).length }));
  const mine = (n.pollOptions ?? []).findIndex((o: Raw) => (o.votes ?? []).some((v: any) => String(v?._id ?? v) === me?.id));
  const total = options.reduce((s: number, o: { votes: number }) => s + o.votes, 0);
  const ended = n.pollEndDate && new Date(n.pollEndDate).getTime() < Date.now();
  return {
    id: n._id,
    question: n.title,
    options,
    status: n.isActive === false || ended ? "closed" : "open",
    closesOn: n.pollEndDate ?? n.createdAt,
    eligibleFlats: Math.max(eligible, total),
    createdAt: n.createdAt,
    myVote: mine >= 0 ? String(mine) : undefined,
  };
}

export function toEvent(n: Raw): SocietyEvent {
  const date = n.eventDate ?? n.createdAt;
  return {
    id: n._id,
    title: n.title,
    description: n.content,
    date,
    venue: n.eventLocation ?? "Society premises",
    going: n.rsvp?.going ?? 0,
    maybe: n.rsvp?.maybe ?? 0,
    status: n.isActive === false ? "cancelled" : new Date(date).getTime() < Date.now() ? "done" : "upcoming",
    mine: n.rsvp?.mine?.status ?? n.rsvp?.mine ?? undefined,
  };
}

export function toFacility(a: Raw): Facility {
  const step = a.slotMinutes || 60;
  const slots: string[] = [];
  for (let m = toMins(a.openTime ?? "06:00"); m + step <= toMins(a.closeTime ?? "22:00"); m += step) slots.push(`${clock12(m)} to ${clock12(m + step)}`);
  return { id: a._id, label: a.name, slots, rate: a.hourlyRate > 0 ? `₹${a.hourlyRate} an hour` : "Free", needsApproval: !!a.requiresApproval };
}

export function toBooking(b: Raw): Booking {
  const status = b.status === "completed" ? "approved" : (b.status as Booking["status"]);
  return {
    id: b._id,
    facilityId: String(b.amenityId ?? b.amenity),
    date: b.dateStr ?? ymd(b.startTime),
    slot: `${clock12(minutesOf(b.startTime))} to ${clock12(minutesOf(b.endTime))}`,
    flatNo: flatLabel(b.flatNo ?? b.residentId?.flatNo, b.block ?? b.residentId?.block),
    resident: b.residentId?.name ?? "Resident",
    status,
  };
}

export function toVehicle(v: Raw): VehicleRecord {
  return {
    id: v._id,
    number: v.vehicleNumber,
    kind: (v.vehicleType as VehicleKind) ?? "other",
    label: [v.brand, v.color].filter(Boolean).join(", ") || undefined,
    flatNo: flatLabel(v.flatNo, v.block),
    resident: v.residentId?.name ?? "Resident",
    inside: !!v.isInside,
  };
}

const DOC_CATEGORY: Record<string, RecordCategory> = { bylaws: "Legal", circular: "Minutes", financial: "Bills", insurance: "Agreements", minutes: "Minutes", audit: "Audit" };
export function toRecord(d: Raw): SocietyRecord {
  return { id: d._id, title: d.title, category: DOC_CATEGORY[d.category] ?? "Legal", date: d.createdAt, size: d.fileName ?? "1 file", uploadedBy: "Committee" };
}

export function toTask(t: Raw): RoutineTask {
  return {
    id: t._id,
    name: t.name,
    location: t.location ?? "",
    nextDue: t.nextDue,
    lastDone: t.lastDone,
    intervalDays: t.intervalDays,
    status: t.status === "overdue" ? "overdue" : t.status === "due_soon" ? "due_soon" : "ok",
    daysLeft: t.daysLeft ?? 0,
    contractor: t.contractor || undefined,
    contractorPhone: t.contractorPhone || undefined,
  };
}

/* ---- emergency, deliveries, daily help ---- */
/** The backend writes a flat as "B Block-501" or "Tower 1-101". Turn it into "B-501" or "1-101". */
const flatFromText = (text?: string) => {
  const t = (text ?? "").trim();
  const i = t.lastIndexOf("-");
  return i > 0 ? flatLabel(t.slice(i + 1), t.slice(0, i)) : t;
};

export function toAlert(a: Raw): EmergencyAlert {
  return {
    id: a._id,
    kind: (a.type as EmergencyKind) ?? "other",
    note: a.note ?? "",
    status: a.status,
    flatNo: flatFromText(a.flat),
    resident: a.resident?.name ?? "Resident",
    phone: a.resident?.phone || undefined,
    at: a.createdAt,
    acknowledgedBy: a.acknowledgedBy,
    acknowledgedAt: a.acknowledgedAt,
    resolvedAt: a.resolvedAt,
    resolutionNote: a.resolutionNote || undefined,
  };
}

export const toContact = (c: Raw): EmergencyContact => ({ id: c._id, name: c.name, phone: c.phone, kind: (c.kind as ContactKind) ?? "other", note: c.note || undefined, dynamic: c.dynamic || undefined });

const DELIVERY_STATUS: Record<string, DeliveryStatus> = { pending: "expected", approved: "expected", in_transit: "arrived", delivered: "delivered", rejected: "rejected", returned: "returned" };
export function toDelivery(d: Raw): Delivery {
  const who = typeof d.residentId === "object" ? d.residentId : undefined;
  return {
    id: d._id,
    courier: d.deliveryPersonName,
    phone: d.deliveryPersonPhone,
    company: d.company || undefined,
    items: Array.isArray(d.items) ? d.items.map((i: Raw) => (i.quantity > 1 ? `${i.description} x${i.quantity}` : i.description)).join(", ") : "",
    trackingNumber: d.trackingNumber || undefined,
    flatNo: flatLabel(d.flatNo, d.block),
    resident: who?.name ?? "Resident",
    status: DELIVERY_STATUS[d.status] ?? "expected",
    notes: d.notes || undefined,
    expectedAt: d.expectedArrival || undefined,
    arrivedAt: d.entryTime || undefined,
    deliveredAt: d.receivedAt || undefined,
    reason: d.rejectedReason || undefined,
    at: d.createdAt,
  };
}

export function toHelper(h: Raw): DailyHelper {
  return {
    id: h._id,
    name: h.name,
    phone: h.phone ?? "",
    kind: (h.kind as HelpKind) ?? "maid",
    email: h.email || undefined,
    flats: (h.flats ?? []).map(flatFromText),
    code: h.code || undefined,
    today: h.today?.status ?? "not_arrived",
    checkIn: h.today?.checkIn,
    checkOut: h.today?.checkOut,
    minutes: h.today?.minutes,
  };
}

export function toHelperMonth(r: Raw): HelperMonth {
  return {
    month: r.month,
    daysPresent: r.daysPresent ?? 0,
    totalMinutes: r.totalMinutes ?? 0,
    visits: (r.records ?? []).map((v: Raw) => ({ date: v.date, checkIn: v.checkIn, checkOut: v.checkOut, inside: !!v.inside, forgotten: !!v.forgotten, minutes: v.minutes ?? 0 })),
  };
}

const STAFF_ROLE: Record<string, StaffRole> = { security: "Guard", guard_admin: "Guard", staff: "Maintenance", vendor: "Vendor" };

function toResident(u: Raw, vehicles: Map<string, string[]>): Resident | null {
  if (u.rejectedAt) return null;
  return {
    id: u._id,
    name: u.name,
    flatNo: flatLabel(u.flatNo, u.block),
    kind: u.relation === "tenant" ? "tenant" : "owner",
    phone: u.phone ?? "",
    email: u.email,
    members: 1,
    status: !u.isApproved ? "pending" : u.isActive === false ? "moved-out" : "active",
    since: u.createdAt,
    vehicles: vehicles.get(u._id) ?? [],
  };
}

const toStaff = (u: Raw, onDuty: Set<string>): Staff => ({
  id: u._id,
  name: u.name,
  role: STAFF_ROLE[u.role] ?? "Maintenance",
  phone: u.phone ?? "",
  shift: "General",
  onDuty: onDuty.has(u._id),
  joined: u.createdAt,
  rating: 0,
  jobsDone: 0,
  daysPresent: 0,
});

/* --------------------------------- loaders --------------------------------- */
const me = () => sessionStore.get();

async function loadVisitors() {
  const r = await request<{ visitors: Raw[] }>("/visitors");
  S.visitorsStore.set(r.visitors.map(toVisitor));
}
async function loadComplaints() {
  const r = await request<{ complaints: Raw[] }>("/complaints");
  S.complaintsStore.set(r.complaints.map(toComplaint));
  countJobs();
}
async function loadPayments() {
  const r = await request<{ payments: Raw[] }>("/payments");
  S.paymentsStore.set(r.payments.map(toPayment));
}
async function loadNotices() {
  const r = await request<{ notices: Raw[] }>("/notices");
  const eligible = S.residentsStore.get().filter((x) => x.status === "active").length;
  S.noticesStore.set(r.notices.filter((n) => n.type !== "poll" && n.type !== "event").map(toNotice));
  S.pollsStore.set(r.notices.filter((n) => n.type === "poll").map((n) => toPoll(n, me(), eligible)));
  S.eventsStore.set(r.notices.filter((n) => n.type === "event").map(toEvent));
}
async function loadFacilities() {
  const r = await request<{ amenities: Raw[] }>("/bookings/amenities");
  S.facilitiesStore.set(r.amenities.filter((a) => a.isActive !== false).map(toFacility));
}
async function loadBookings() {
  const r = await request<{ bookings: Raw[] }>("/bookings");
  S.bookingsStore.set(r.bookings.map(toBooking));
}
async function loadVehicles() {
  const r = await request<{ vehicles: Raw[] }>("/vehicles");
  S.vehiclesStore.set(r.vehicles.map(toVehicle));
}
async function loadRecords() {
  const r = await request<{ documents: Raw[] }>("/documents");
  S.recordsStore.set(r.documents.map(toRecord));
}
async function loadTasks() {
  const r = await request<{ tasks: Raw[] }>("/facility");
  S.tasksStore.set(r.tasks.filter((t) => t.active !== false).map(toTask));
}
async function loadShift() {
  const r = await request<{ summary: Raw }>("/guards/attendance/me");
  const s = r.summary;
  S.shiftStore.set({ scheduled: s.scheduled ?? 0, present: s.present ?? 0, late: s.late ?? 0, missed: s.missed ?? 0, hoursWorked: s.hoursWorked ?? 0, attendancePct: s.attendancePct ?? 0 });
}

async function loadAlerts() {
  const r = await request<{ alerts: Raw[] }>("/emergency/alerts");
  S.alertsStore.set(r.alerts.map(toAlert));
}
async function loadContacts() {
  const r = await request<{ contacts: Raw[] }>("/emergency/contacts");
  S.contactsStore.set(r.contacts.map(toContact));
}
async function loadDeliveries() {
  const r = await request<{ deliveries: Raw[] }>("/deliveries");
  S.deliveriesStore.set(r.deliveries.map(toDelivery));
}
async function loadHelpers() {
  const r = await request<{ helpers: Raw[] }>("/daily-help");
  S.helpersStore.set(r.helpers.map(toHelper));
}

/** Residents, staff and flats all come from one endpoint, so they load together. */
async function loadPeople() {
  const sid = (await request<{ user: Raw }>("/auth/me")).user.societyId?._id;
  const [people, vehicles, duty] = await Promise.all([
    request<{ residents: Raw[] }>(`/societies/${sid}/residents`),
    request<{ vehicles: Raw[] }>("/vehicles").catch(() => ({ vehicles: [] as Raw[] })),
    request<{ onDuty: Raw[] }>("/guards/on-duty").catch(() => ({ onDuty: [] as Raw[] })),
  ]);
  const plates = new Map<string, string[]>();
  vehicles.vehicles.forEach((v) => {
    const id = v.residentId?._id ?? v.residentId;
    plates.set(id, [...(plates.get(id) ?? []), v.vehicleNumber]);
  });
  const residents = people.residents.filter((u) => u.role === "resident").map((u) => toResident(u, plates)).filter((x): x is Resident => !!x);
  const onDuty = new Set<string>(duty.onDuty.map((d) => d.userId));
  S.residentsStore.set(residents);
  S.staffStore.set(people.residents.filter((u) => ["staff", "security", "guard_admin", "vendor"].includes(u.role) && u.isActive !== false).map((u) => toStaff(u, onDuty)));
  S.vehiclesStore.set(vehicles.vehicles.map(toVehicle));

  // The backend has no flat list, so flats are the homes its residents live in.
  const flats = new Map<string, Flat>();
  people.residents
    .filter((u) => u.role === "resident" && u.flatNo && !u.rejectedAt)
    .forEach((u) => {
      const number = flatLabel(u.flatNo, u.block);
      const floor = Math.max(1, Math.floor(Number(String(u.flatNo).replace(/\D/g, "")) / 100) || 1);
      const prev = flats.get(number);
      flats.set(number, { id: `flat-${number}`, tower: towerOf(u.block), floor, number, bhk: 2, occupied: !!prev?.occupied || (u.isApproved && u.isActive !== false) });
    });
  S.flatsStore.set([...flats.values()].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })));
}

/** Count finished jobs per staff member from the complaints we have. */
function countJobs() {
  const done = new Map<string, number>();
  S.complaintsStore.get().forEach((c) => c.status === "resolved" && c.assigneeId && done.set(c.assigneeId, (done.get(c.assigneeId) ?? 0) + 1));
  S.staffStore.set((all) => all.map((m) => ({ ...m, jobsDone: done.get(m.id) ?? 0 })));
}

export type Kind = "visitors" | "complaints" | "payments" | "notices" | "facilities" | "bookings" | "vehicles" | "records" | "tasks" | "shift" | "people" | "alerts" | "contacts" | "deliveries" | "helpers";
const LOADERS: Record<Kind, () => Promise<void>> = {
  visitors: loadVisitors,
  complaints: loadComplaints,
  payments: loadPayments,
  notices: loadNotices,
  facilities: loadFacilities,
  bookings: loadBookings,
  vehicles: loadVehicles,
  records: loadRecords,
  tasks: loadTasks,
  shift: loadShift,
  people: loadPeople,
  alerts: loadAlerts,
  contacts: loadContacts,
  deliveries: loadDeliveries,
  helpers: loadHelpers,
};

/** What each role needs on screen. */
const KINDS: Record<Me["role"], Kind[]> = {
  admin: ["people", "visitors", "complaints", "payments", "notices", "facilities", "bookings", "records", "alerts", "contacts", "deliveries", "helpers"],
  resident: ["visitors", "complaints", "payments", "notices", "facilities", "bookings", "vehicles", "alerts", "contacts", "deliveries", "helpers"],
  security: ["visitors", "vehicles", "alerts", "contacts", "deliveries", "helpers"],
  staff: ["complaints", "tasks", "shift"],
};

/**
 * With the real backend several people use it at once: a resident invites a guest, the guard sees them a moment later.
 * Instead of sockets, the few things that change under you are re-read every 12 seconds while the tab is open.
 * (The backend allows 1,500 calls per 15 minutes per address, so this stays well under it.)
 */
const HOT: Record<Me["role"], Kind[]> = {
  admin: ["visitors", "complaints", "alerts"],
  resident: ["visitors", "alerts", "deliveries", "helpers", "complaints"],
  security: ["visitors", "alerts", "deliveries", "helpers"],
  staff: ["complaints"],
};
const POLL_MS = 12_000;
let poller: ReturnType<typeof setInterval> | undefined;
let polling = false;

export function stopPolling() {
  if (poller) clearInterval(poller);
  poller = undefined;
}
export function startPolling(role: Me["role"]) {
  stopPolling();
  poller = setInterval(async () => {
    if (document.hidden || polling || sessionStore.get()?.mode !== "live") return;
    polling = true;
    try {
      await withQuiet(() => Promise.all(HOT[role].map((k) => LOADERS[k]().catch(() => undefined))));
    } finally {
      polling = false;
    }
  }, POLL_MS);
}

/** Reload one or more collections from the backend after a change. */
export async function refresh(...kinds: Kind[]) {
  await Promise.all(kinds.map((k) => LOADERS[k]()));
}

/** Call the backend, then reload what it changed so every page shows the truth. */
export async function changeThen(kinds: Kind[], call: () => Promise<unknown>) {
  await call();
  await refresh(...kinds);
}

/** Sign-in and page-reload entry point: empty the stores, then fill them from the backend. */
export async function hydrate(user: Me): Promise<Me> {
  // Nothing from the sample data should leak into a real session.
  S.visitorsStore.set([]);
  S.complaintsStore.set([]);
  S.paymentsStore.set([]);
  S.noticesStore.set([]);
  S.pollsStore.set([]);
  S.eventsStore.set([]);
  S.bookingsStore.set([]);
  S.recordsStore.set([]);
  S.facilitiesStore.set([]);
  S.vehiclesStore.set([]);
  S.tasksStore.set([]);
  S.residentsStore.set([]);
  S.staffStore.set([]);
  S.flatsStore.set([]);
  S.alertsStore.set([]);
  S.contactsStore.set([]);
  S.deliveriesStore.set([]);
  S.helpersStore.set([]);
  activityStore.set([]);

  const profile = (await request<{ user: Raw }>("/auth/me")).user;
  const next: Me = { ...user, name: profile.name, email: profile.email, flatNo: user.role === "resident" ? flatLabel(profile.flatNo, profile.block) : undefined, place: profile.societyId?.name ?? user.place };
  setSession(next);

  // People first (the poll turnout needs the resident count), then the rest together.
  const kinds = KINDS[user.role];
  if (kinds.includes("people")) await loadPeople().catch(() => undefined);
  await Promise.all(kinds.filter((k) => k !== "people").map((k) => LOADERS[k]().catch(() => undefined)));
  startPolling(user.role);
  return next;
}
