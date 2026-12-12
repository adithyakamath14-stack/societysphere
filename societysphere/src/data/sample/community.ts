import type { Booking, Facility, Notice, ParkingSlot, Poll, SocietyEvent, SocietyRecord } from "@/types/domain";
import { at, dayKey } from "./helpers";
import { residentOf, sampleFlats, sampleResidents } from "./people";

const occupied = sampleFlats.filter((f) => f.occupied).map((f) => f.number);
const F = (i: number) => occupied[i % occupied.length];
const totalFlats = occupied.length;

export const sampleNotices: Notice[] = [
  {
    id: "n-1",
    title: "Water tank cleaning on Saturday",
    body: "Water supply will be off from 9 am to 1 pm while both overhead tanks are cleaned. Please store water in advance.",
    category: "maintenance",
    audience: "all",
    pinned: true,
    createdAt: at(-1, "18:00"),
    author: "Committee",
  },
  {
    id: "n-2",
    title: "Fire drill in Tower B",
    body: "A fire drill will take place on Sunday at 11 am. Please follow the guards' instructions and use the stairs.",
    category: "security",
    audience: "tower-b",
    pinned: false,
    createdAt: at(-3, "12:30"),
    author: "Committee",
  },
  {
    id: "n-3",
    title: "Maintenance dues are open",
    body: "This month's maintenance is due by the 20th. You can pay by UPI, cash or cheque at the office.",
    category: "general",
    audience: "all",
    pinned: false,
    createdAt: at(-9, "09:00"),
    author: "Treasurer",
  },
  {
    id: "n-4",
    title: "Lift 2 out of service",
    body: "Lift 2 in Tower B is being repaired. Please use lift 1 until further notice.",
    category: "emergency",
    audience: "tower-b",
    pinned: false,
    createdAt: at(0, "08:10"),
    author: "Committee",
  },
];

export const samplePolls: Poll[] = [
  {
    id: "p-1",
    question: "Should we install solar panels on the Tower A terrace?",
    options: [
      { id: "o1", label: "Yes, go ahead", votes: 28 },
      { id: "o2", label: "Yes, but get more quotes", votes: 11 },
      { id: "o3", label: "No", votes: 6 },
    ],
    status: "open",
    closesOn: dayKey(5),
    eligibleFlats: totalFlats,
    createdAt: at(-4),
  },
  {
    id: "p-2",
    question: "Preferred day for the annual general meeting?",
    options: [
      { id: "o1", label: "Saturday evening", votes: 19 },
      { id: "o2", label: "Sunday morning", votes: 24 },
    ],
    status: "open",
    closesOn: dayKey(2),
    eligibleFlats: totalFlats,
    createdAt: at(-6),
  },
  {
    id: "p-3",
    question: "Change gym timings to start at 5:30 am?",
    options: [
      { id: "o1", label: "Yes", votes: 22 },
      { id: "o2", label: "No", votes: 17 },
    ],
    status: "closed",
    closesOn: dayKey(-10),
    eligibleFlats: totalFlats,
    createdAt: at(-20),
  },
];

export const sampleEvents: SocietyEvent[] = [
  { id: "e-1", title: "Annual general meeting", description: "Budget, audit report and committee elections.", date: at(6, "11:00"), venue: "Clubhouse", going: 34, maybe: 9, status: "upcoming" },
  { id: "e-2", title: "Winter food festival", description: "Stalls run by residents. Entry is free.", date: at(13, "17:00"), venue: "Central lawn", going: 58, maybe: 21, status: "upcoming" },
  { id: "e-3", title: "Kids' art workshop", description: "Painting and clay, for ages 5 to 12.", date: at(3, "16:00"), venue: "Clubhouse", going: 17, maybe: 4, status: "upcoming" },
  { id: "e-4", title: "Blood donation camp", description: "Run with a local hospital.", date: at(-12, "09:00"), venue: "Tower A lobby", going: 26, maybe: 3, status: "done" },
];

export const facilities: Facility[] = [
  { id: "clubhouse", label: "Clubhouse", slots: ["10 am to 1 pm", "2 pm to 5 pm", "6 pm to 9 pm"], rate: "₹1,500 per slot" },
  { id: "gym", label: "Gym", slots: ["6 to 7 am", "7 to 8 am", "6 to 7 pm", "7 to 8 pm", "8 to 9 pm"], rate: "Free" },
  { id: "garden", label: "Garden", slots: ["4 to 8 pm"], rate: "₹500 per slot" },
  { id: "pool", label: "Pool", slots: ["6 to 8 am", "8 to 10 am", "4 to 6 pm", "6 to 8 pm"], rate: "Free" },
];

const bk = (n: number, facilityId: Booking["facilityId"], day: number, slot: string, flat: number, status: Booking["status"]): Booking => ({
  id: `b-${n}`,
  facilityId,
  date: dayKey(day),
  slot,
  flatNo: F(flat),
  resident: residentOf(F(flat)),
  status,
});

export const sampleBookings: Booking[] = [
  bk(1, "clubhouse", 0, "6 pm to 9 pm", 12, "approved"),
  bk(2, "clubhouse", 1, "2 pm to 5 pm", 27, "pending"),
  bk(3, "clubhouse", 2, "10 am to 1 pm", 5, "pending"),
  bk(4, "gym", 0, "6 to 7 am", 9, "approved"),
  bk(5, "gym", 0, "7 to 8 pm", 20, "approved"),
  bk(6, "gym", 1, "6 to 7 pm", 33, "approved"),
  bk(7, "pool", 0, "4 to 6 pm", 15, "approved"),
  bk(8, "pool", 1, "8 to 10 am", 2, "pending"),
  bk(9, "garden", 3, "4 to 8 pm", 38, "approved"),
  bk(10, "pool", 2, "6 to 8 am", 41, "approved"),
];

/** Parking: some slots assigned to residents with vehicles, a few visitor bays in use, two blocked for repair. */
function buildParking(): ParkingSlot[] {
  const slots: ParkingSlot[] = [];
  const mk = (zone: ParkingSlot["zone"], prefix: string, count: number) => {
    for (let i = 1; i <= count; i++) slots.push({ id: `${prefix}-${String(i).padStart(2, "0")}`, zone, status: "free" });
  };
  mk("Basement A", "A", 24);
  mk("Basement B", "B", 24);
  mk("Visitor", "V", 8);
  mk("Open", "O", 12);

  const owners = sampleResidents.filter((r) => r.status === "active" && r.vehicles.length > 0);
  let next = 0;
  for (const r of owners) {
    for (const plate of r.vehicles) {
      const target = slots.filter((s) => (s.zone === "Basement A" || s.zone === "Basement B") && s.status === "free")[0];
      if (!target || next > 38) break;
      Object.assign(target, { status: "assigned", flatNo: r.flatNo, resident: r.name, vehicle: plate, vehicleType: "Car" });
      next++;
    }
  }
  // two-wheelers in the open area
  sampleResidents
    .filter((r) => r.status === "active")
    .slice(40, 46)
    .forEach((r, i) => {
      const s = slots.find((x) => x.id === `O-${String(i + 1).padStart(2, "0")}`);
      if (s) Object.assign(s, { status: "assigned", flatNo: r.flatNo, resident: r.name, vehicle: `KA 05 JK ${2100 + i * 37}`, vehicleType: "Bike" });
    });

  const block = (id: string, note: string) => {
    const s = slots.find((x) => x.id === id);
    if (s) Object.assign(s, { status: "blocked", flatNo: undefined, resident: undefined, vehicle: undefined, note });
  };
  block("A-12", "Seepage repair");
  block("B-20", "Pillar repainting");

  [
    ["V-01", "Pest control team", "KA 03 TC 4410"],
    ["V-02", "Ola cab", "KA 01 AB 2201"],
    ["V-05", "Guest of " + F(22), "KA 51 MN 7788"],
  ].forEach(([id, note, vehicle]) => {
    const s = slots.find((x) => x.id === id);
    if (s) Object.assign(s, { status: "visitor", note, vehicle, vehicleType: "Car" });
  });
  return slots;
}

export const sampleParking: ParkingSlot[] = buildParking();

export const sampleRecords: SocietyRecord[] = [
  { id: "r-1", title: "AGM minutes 2025", category: "Minutes", date: at(-330), size: "412 KB", uploadedBy: "Secretary" },
  { id: "r-2", title: "Committee meeting, last month", category: "Minutes", date: at(-28), size: "188 KB", uploadedBy: "Secretary" },
  { id: "r-3", title: "Electricity bill, common areas", category: "Bills", date: at(-6), size: "96 KB", uploadedBy: "Treasurer" },
  { id: "r-4", title: "Water tanker invoices", category: "Bills", date: at(-14), size: "140 KB", uploadedBy: "Treasurer" },
  { id: "r-5", title: "Security agency contract", category: "Agreements", date: at(-200), size: "1.1 MB", uploadedBy: "Admin" },
  { id: "r-6", title: "Lift AMC agreement", category: "Agreements", date: at(-150), size: "820 KB", uploadedBy: "Admin" },
  { id: "r-7", title: "Annual audit report", category: "Audit", date: at(-240), size: "2.3 MB", uploadedBy: "Treasurer" },
  { id: "r-8", title: "Fire safety NOC", category: "Legal", date: at(-400), size: "310 KB", uploadedBy: "Admin" },
  { id: "r-9", title: "Society registration certificate", category: "Legal", date: at(-1500), size: "540 KB", uploadedBy: "Admin" },
];
