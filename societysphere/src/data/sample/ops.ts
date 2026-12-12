import type { Complaint, Visitor } from "@/types/domain";
import { at } from "./helpers";
import { residentOf, sampleFlats } from "./people";

const occupied = sampleFlats.filter((f) => f.occupied).map((f) => f.number);
/** The i-th occupied flat, so sample records always point at a real, lived-in flat. */
const F = (i: number) => occupied[i % occupied.length];
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const visitor = (id: string, name: string, purpose: Visitor["purpose"], flat: number, status: Visitor["status"], at_: string, extra: Partial<Visitor> = {}): Visitor => ({
  id,
  name,
  purpose,
  flatNo: F(flat),
  resident: residentOf(F(flat)),
  phone: `97${String(10000000 + flat * 7311)}`,
  status,
  at: at_,
  ...extra,
});

export const sampleVisitors: Visitor[] = [
  visitor("v-1", "Meera Sharma", "Guest", 3, "waiting", minsAgo(2), { source: "walk_in" }),
  visitor("v-2", "Rajan (Urban Company)", "Service", 10, "waiting", minsAgo(5), { source: "walk_in" }),
  visitor("v-3", "Kishore (Amazon)", "Delivery", 17, "inside", minsAgo(14)),
  visitor("v-4", "Kavita Reddy", "Guest", 22, "inside", minsAgo(48)),
  visitor("v-5", "Pest control team", "Service", 31, "inside", minsAgo(75), { vehicle: "KA 03 TC 4410" }),
  visitor("v-6", "Cab: Ola, KA 01 AB 2201", "Cab", 8, "inside", minsAgo(6), { vehicle: "KA 01 AB 2201" }),
  visitor("v-7", "Parents of the family", "Guest", 5, "expected", at(0, "17:30"), { source: "invited", code: "7f3a91c2", needsCode: true }),
  visitor("v-8", "Birthday guests (6)", "Guest", 26, "expected", at(0, "19:00"), { source: "invited", code: "b82d40e7", needsCode: true }),
  visitor("v-9", "Electrician for geyser", "Service", 13, "expected", at(0, "16:00"), { source: "invited", code: "c19e5a06", needsCode: true }),
  visitor("v-10", "Swiggy delivery", "Delivery", 19, "left", minsAgo(130), { leftAt: minsAgo(122) }),
  visitor("v-11", "Anil Kapoor", "Guest", 28, "left", minsAgo(240), { leftAt: minsAgo(150) }),
  visitor("v-12", "Courier (Blue Dart)", "Delivery", 35, "left", minsAgo(300), { leftAt: minsAgo(296) }),
  visitor("v-13", "Unknown salesperson", "Other", 40, "rejected", minsAgo(180)),
];

const c = (
  n: number,
  title: string,
  description: string,
  category: Complaint["category"],
  priority: Complaint["priority"],
  status: Complaint["status"],
  flat: number,
  daysAgo: number,
  assigneeId?: string,
  rating?: number,
): Complaint => ({
  id: `C-${1000 + n}`,
  title,
  description,
  category,
  priority,
  status,
  flatNo: F(flat),
  resident: residentOf(F(flat)),
  createdAt: at(-daysAgo, "10:15"),
  assigneeId,
  rating,
  timeline: [
    { at: at(-daysAgo, "10:15"), text: "Reported by resident" },
    ...(assigneeId ? [{ at: at(-daysAgo, "11:40"), text: "Assigned to staff" }] : []),
    ...(status === "in_progress" ? [{ at: at(-daysAgo, "14:05"), text: "Work started" }] : []),
    ...(status === "resolved" ? [{ at: at(-Math.max(daysAgo - 1, 0), "16:30"), text: "Marked resolved" }] : []),
  ],
});

export const sampleComplaints: Complaint[] = [
  c(10, "Lift 2 stuck between floors", "Lift 2 in Tower B stops between the 3rd and 4th floor every evening.", "Lift", "high", "open", 24, 0),
  c(11, "Street light out near Tower B gate", "The light by the second gate has been off for three nights.", "Electrical", "medium", "open", 29, 1),
  c(12, "Car parked in my slot", "An unknown car is parked in my basement slot since morning.", "Parking", "medium", "open", 6, 0),
  c(13, "Loud music after 11 pm", "Flat above plays loud music on weekends past midnight.", "Noise", "low", "open", 14, 2),
  c(14, "Tap leaking in kitchen", "The kitchen tap drips constantly and the sink is stained.", "Plumbing", "medium", "assigned", 3, 1, "stf-5"),
  c(15, "Corridor light flickering", "4th floor corridor light flickers all night.", "Electrical", "low", "assigned", 18, 2, "stf-7"),
  c(16, "Stairwell not cleaned", "Tower A stairwell has not been mopped for two days.", "Cleaning", "low", "assigned", 9, 1, "stf-8"),
  c(17, "Water pressure low on 6th floor", "No water on the 6th floor between 7 and 9 am.", "Plumbing", "high", "in_progress", 33, 2, "stf-5"),
  c(18, "Power socket sparking", "Living room socket sparks when a plug is inserted.", "Electrical", "high", "in_progress", 12, 1, "stf-7"),
  c(19, "Lift 1 door sensor faulty", "Door closes on people. Technician visit requested.", "Lift", "high", "in_progress", 4, 3, "stf-11"),
  c(20, "CCTV at gate 2 not working", "Camera feed is blank since Monday.", "Security", "medium", "resolved", 21, 5, "stf-7", 4),
  c(21, "Garbage not collected", "Wet waste skipped on two floors.", "Cleaning", "low", "resolved", 30, 6, "stf-9", 5),
  c(22, "Basement seepage near slot A-12", "Water seeps in after rain.", "Plumbing", "medium", "resolved", 37, 8, "stf-6", 3),
  c(23, "Intercom not working", "Cannot receive calls from the gate.", "Other", "medium", "resolved", 16, 4, "stf-7"),
];
