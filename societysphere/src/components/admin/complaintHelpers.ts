import { isLive } from "@/api/session";
import type { ComplaintCategory, ComplaintStatus, Priority, Staff, StaffRole } from "@/types/domain";

export const COLUMNS: { id: ComplaintStatus; label: string; hint: string }[] = [
  { id: "open", label: "Open", hint: "Just reported" },
  { id: "assigned", label: "Assigned", hint: "Someone is on it" },
  { id: "in_progress", label: "In progress", hint: "Work has started" },
  { id: "resolved", label: "Resolved", hint: "Done" },
];

export const STATUS_LABEL: Record<ComplaintStatus, string> = {
  open: "Open",
  assigned: "Assigned",
  in_progress: "In progress",
  resolved: "Resolved",
};

export const CATEGORIES: ComplaintCategory[] = ["Plumbing", "Electrical", "Lift", "Parking", "Noise", "Cleaning", "Security", "Maintenance", "Amenities", "Billing", "Other"];
export const PRIORITIES: Priority[] = ["high", "medium", "low"];

const ROLES_FOR: Partial<Record<ComplaintCategory, StaffRole[]>> = {
  Plumbing: ["Plumber"],
  Electrical: ["Electrician"],
  Lift: ["Lift technician"],
  Cleaning: ["Housekeeping"],
  Security: ["Guard", "Electrician"],
  Maintenance: ["Maintenance", "Plumber", "Electrician"],
  Parking: ["Guard"],
  Noise: ["Guard"],
};

/** Staff who can reasonably take a complaint of this category (everyone if none match). */
export function staffFor(category: ComplaintCategory, all: Staff[]): Staff[] {
  // The Express backend only lets complaints go to "staff" and "vendor" accounts, never guards.
  const staff = isLive() ? all.filter((s) => s.role !== "Guard") : all;
  const roles = ROLES_FOR[category];
  const match = roles ? staff.filter((s) => roles.includes(s.role)) : [];
  return match.length ? match : staff;
}

export const priorityRank = (p: Priority) => (p === "high" ? 0 : p === "medium" ? 1 : 2);
