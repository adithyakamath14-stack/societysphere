import type { DailyHelper, Delivery, EmergencyAlert, EmergencyContact, RoutineTask, ShiftSummary, VehicleRecord } from "@/types/domain";
import { at, dayKey } from "./helpers";
import { sampleFlats, sampleResidents } from "./people";

/** One vehicle record for every plate in the sample residents. The first few are inside the gate. */
export const sampleVehicles: VehicleRecord[] = sampleResidents
  .filter((r) => r.status === "active")
  .flatMap((r) =>
    r.vehicles.map((plate, i) => ({
      id: `veh-${r.flatNo}-${i}`,
      number: plate,
      kind: i === 0 && plate.charCodeAt(plate.length - 1) % 3 === 0 ? ("bike" as const) : ("car" as const),
      flatNo: r.flatNo,
      resident: r.name,
      inside: false,
    })),
  )
  .map((v, i) => ({ ...v, inside: i % 4 !== 0 }));

const task = (id: string, name: string, location: string, intervalDays: number, nextInDays: number, lastDoneDaysAgo: number, contractor?: string, phone?: string): RoutineTask => ({
  id,
  name,
  location,
  intervalDays,
  nextDue: dayKey(nextInDays),
  lastDone: dayKey(-lastDoneDaysAgo),
  status: nextInDays < 0 ? "overdue" : nextInDays <= 7 ? "due_soon" : "ok",
  daysLeft: nextInDays,
  contractor,
  contractorPhone: phone,
});

export const sampleTasks: RoutineTask[] = [
  task("t-1", "Overhead water tank cleaning", "Terrace, both towers", 90, -3, 93, "Aqua Clean", "9000011111"),
  task("t-2", "Fire extinguisher check", "All floors", 180, 4, 176, "SafeGuard Services", "9000022222"),
  task("t-3", "Lift servicing", "Tower A and Tower B", 30, 11, 19, "Otis service desk", "9000033333"),
  task("t-4", "Generator test run", "Basement A", 14, 9, 5),
  task("t-5", "Garden pruning and watering line", "Central garden", 21, 16, 5),
];

export const sampleShift: ShiftSummary = { scheduled: 22, present: 20, late: 2, missed: 0, hoursWorked: 168, attendancePct: 91 };

/** Used by the demo staff dashboard: the last week of shifts. */
export const sampleShifts = Array.from({ length: 7 }, (_, i) => ({
  date: dayKey(-(6 - i)),
  label: i === 6 ? "Today" : at(-(6 - i)).slice(0, 10),
  start: "09:00",
  end: "17:00",
  state: i === 6 ? ("today" as const) : i === 2 ? ("late" as const) : ("present" as const),
}));

/* ---------------- emergency, deliveries, daily help ---------------- */
// The demo resident lives in the flat in sampleVehicles' first occupied row; these use the same flat labels as the other samples.
const demoFlat = sampleFlats.filter((f) => f.occupied).map((f) => f.number)[3];
const mine = sampleResidents.find((r) => r.flatNo === demoFlat)!;
const others = sampleResidents.filter((r) => r.status === "active" && r.flatNo !== demoFlat);
const other = (i: number) => others[i % others.length];

export const sampleContacts: EmergencyContact[] = [
  { id: "ec-1", name: "Police", phone: "100", kind: "police" },
  { id: "ec-2", name: "Ambulance", phone: "108", kind: "ambulance" },
  { id: "ec-3", name: "Fire brigade", phone: "101", kind: "fire" },
  { id: "ec-4", name: "Sunrise Hospital", phone: "9000044444", kind: "hospital", note: "2 km from the main gate" },
  { id: "ec-5", name: "Society office", phone: "9000055555", kind: "management", note: "Open 9 am to 6 pm" },
  { id: "ec-6", name: "Security desk: Ramesh Yadav", phone: "9000066666", kind: "security", dynamic: true, note: "On duty now. This number changes with the guard on duty." },
];

export const sampleAlerts: EmergencyAlert[] = [
  {
    id: "al-1",
    kind: "medical",
    note: "My father has chest pain. Please send someone.",
    status: "active",
    flatNo: other(5).flatNo,
    resident: other(5).name,
    phone: other(5).phone,
    at: new Date(Date.now() - 4 * 60_000).toISOString(),
  },
  {
    id: "al-2",
    kind: "fire",
    note: "Smoke from the kitchen, now under control.",
    status: "resolved",
    flatNo: mine.flatNo,
    resident: mine.name,
    phone: mine.phone,
    at: at(-6, "19:40"),
    acknowledgedBy: "Ramesh Yadav",
    acknowledgedAt: at(-6, "19:42"),
    resolvedAt: at(-6, "20:05"),
    resolutionNote: "Gas switched off, no damage.",
  },
];

export const sampleDeliveries: Delivery[] = [
  { id: "dl-1", courier: "Sunil Kumar", phone: "9876500011", company: "Flipkart", items: "Phone case, 1 parcel", flatNo: mine.flatNo, resident: mine.name, status: "arrived", expectedAt: at(0, "11:00"), arrivedAt: new Date(Date.now() - 6 * 60_000).toISOString(), at: at(0, "08:30") },
  { id: "dl-2", courier: "Mohan Das", phone: "9876500022", company: "Amazon", items: "Kitchen mixer", trackingNumber: "AMZ4471920", flatNo: mine.flatNo, resident: mine.name, status: "expected", expectedAt: at(0, "17:30"), at: at(0, "09:10") },
  { id: "dl-3", courier: "Ravi Teja", phone: "9876500033", company: "Swiggy Instamart", items: "Groceries", flatNo: other(7).flatNo, resident: other(7).name, status: "expected", expectedAt: at(0, "18:00"), at: at(0, "17:40") },
  { id: "dl-4", courier: "Imran Sheikh", phone: "9876500044", company: "BlueDart", items: "Documents", flatNo: other(1).flatNo, resident: other(1).name, status: "delivered", arrivedAt: at(-1, "12:10"), deliveredAt: at(-1, "12:18"), at: at(-1, "09:00") },
  { id: "dl-5", courier: "Kiran", phone: "9876500055", company: "Myntra", items: "Clothes", flatNo: mine.flatNo, resident: mine.name, status: "rejected", reason: "Order was cancelled", at: at(-3, "10:00") },
];

const helper = (id: string, name: string, kind: DailyHelper["kind"], phone: string, flats: string[], code: string, today: DailyHelper["today"], inAt?: string, outAt?: string): DailyHelper => ({
  id,
  name,
  kind,
  phone,
  flats,
  code,
  today,
  checkIn: inAt ? at(0, inAt) : undefined,
  checkOut: outAt ? at(0, outAt) : undefined,
  minutes: inAt ? (outAt ? 90 : 40) : undefined,
});

export const sampleHelpers: DailyHelper[] = [
  helper("dh-1", "Lakshmi Devi", "maid", "9876501001", [mine.flatNo, other(6).flatNo], "482913", "inside", "08:20"),
  helper("dh-2", "Savitha Bai", "cook", "9876501002", [mine.flatNo], "130774", "left", "07:00", "08:30"),
  helper("dh-3", "Ramu", "driver", "9876501003", [mine.flatNo], "905221", "not_arrived"),
  helper("dh-4", "Kamala", "maid", "9876501004", [other(1).flatNo], "774108", "not_arrived"),
  helper("dh-5", "Gopal", "gardener", "9876501005", [other(2).flatNo, other(4).flatNo, other(8).flatNo], "256340", "inside", "09:05"),
];
