/** The shapes the Express backend will return. Pages and sample data both use these. */

export type Tower = "A" | "B" | "C";

export type Flat = {
  id: string;
  tower: Tower;
  floor: number;
  /** "A-402" is tower A, floor 4, unit 02. */
  number: string;
  bhk: 2 | 3;
  occupied: boolean;
};

export type Resident = {
  id: string;
  name: string;
  flatNo: string;
  kind: "owner" | "tenant";
  phone: string;
  email: string;
  members: number;
  status: "active" | "pending" | "moved-out";
  since: string;
  vehicles: string[];
};

export type VisitorStatus = "expected" | "waiting" | "inside" | "left" | "rejected";
export type VisitorPurpose = "Guest" | "Delivery" | "Cab" | "Service" | "Other";

export type Visitor = {
  id: string;
  name: string;
  purpose: VisitorPurpose;
  flatNo: string;
  resident: string;
  phone: string;
  status: VisitorStatus;
  /** ISO time they reached the gate (or are expected). */
  at: string;
  leftAt?: string;
  vehicle?: string;
  /** How the visitor arrived: invited by a resident (shows a pass code) or logged by the guard at the gate. */
  source?: "invited" | "walk_in";
  /** The pass code an invited visitor shows at the gate. Only the resident who invited them can see it. */
  code?: string;
  /** True when the guard must enter the pass code to let this visitor in and out. */
  needsCode?: boolean;
  /** When the invitation stops working. */
  expiresAt?: string;
  /** An invitation whose time has run out. It can no longer be used to enter. */
  expired?: boolean;
};

export type ComplaintStatus = "open" | "assigned" | "in_progress" | "resolved";
export type Priority = "low" | "medium" | "high";
export type ComplaintCategory = "Plumbing" | "Electrical" | "Lift" | "Parking" | "Noise" | "Cleaning" | "Security" | "Maintenance" | "Amenities" | "Billing" | "Other";

export type Complaint = {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: Priority;
  status: ComplaintStatus;
  flatNo: string;
  resident: string;
  createdAt: string;
  assigneeId?: string;
  rating?: number;
  timeline: { at: string; text: string }[];
};

export type PaymentStatus = "paid" | "pending" | "overdue";
export type PaymentMethod = "UPI" | "Cash" | "Cheque" | "Card";

export type Payment = {
  id: string;
  flatNo: string;
  resident: string;
  /** "2026-12" */
  month: string;
  amount: number;
  status: PaymentStatus;
  dueDate: string;
  paidOn?: string;
  method?: PaymentMethod;
  /** What the charge is for, when it is not plain maintenance ("Fine", "Amenity booking"). */
  note?: string;
};

export type NoticeCategory = "general" | "maintenance" | "security" | "emergency";
export type Notice = {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  audience: "all" | "tower-a" | "tower-b" | "owners";
  pinned: boolean;
  createdAt: string;
  author: string;
};

export type PollOption = { id: string; label: string; votes: number };
export type Poll = {
  id: string;
  question: string;
  options: PollOption[];
  status: "open" | "closed";
  closesOn: string;
  eligibleFlats: number;
  createdAt: string;
  /** The option id the signed-in resident voted for. */
  myVote?: string;
};

export type SocietyEvent = {
  id: string;
  title: string;
  description: string;
  /** ISO date-time */
  date: string;
  venue: string;
  going: number;
  maybe: number;
  status: "upcoming" | "cancelled" | "done";
  /** The signed-in resident's answer. */
  mine?: "going" | "maybe" | "no";
};

/** "clubhouse", "gym"... in the sample data; a database id when the backend is connected. */
export type FacilityId = string;
export type Facility = { id: FacilityId; label: string; slots: string[]; rate: string; needsApproval?: boolean };

export type BookingStatus = "pending" | "approved" | "rejected" | "blocked" | "cancelled";
export type Booking = {
  id: string;
  facilityId: FacilityId;
  /** "2026-12-14" */
  date: string;
  slot: string;
  flatNo: string;
  resident: string;
  status: BookingStatus;
};

export type ParkingZone = "Basement A" | "Basement B" | "Visitor" | "Open";
export type ParkingSlot = {
  id: string;
  zone: ParkingZone;
  status: "free" | "assigned" | "visitor" | "blocked";
  flatNo?: string;
  resident?: string;
  vehicle?: string;
  vehicleType?: "Car" | "Bike";
  note?: string;
};

export type StaffRole = "Guard" | "Plumber" | "Electrician" | "Housekeeping" | "Gardener" | "Lift technician" | "Maintenance" | "Vendor";
export type Staff = {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  shift: "Day" | "Night" | "General";
  onDuty: boolean;
  joined: string;
  rating: number;
  jobsDone: number;
  daysPresent: number;
};

export type RecordCategory = "Minutes" | "Bills" | "Agreements" | "Audit" | "Legal";
export type SocietyRecord = {
  id: string;
  title: string;
  category: RecordCategory;
  date: string;
  size: string;
  uploadedBy: string;
};

export type Activity = {
  id: string;
  at: number;
  text: string;
  kind: "visitor" | "complaint" | "payment" | "notice" | "poll" | "event" | "booking" | "parking" | "staff" | "record" | "resident";
};

export type VehicleKind = "car" | "bike" | "scooter" | "bicycle" | "other";
export type VehicleRecord = {
  id: string;
  number: string;
  kind: VehicleKind;
  label?: string;
  flatNo: string;
  resident: string;
  inside: boolean;
};

export type TaskStatus = "overdue" | "due_soon" | "ok";
/** A routine job for the maintenance team: tank cleaning, fire extinguisher check and so on. */
export type RoutineTask = {
  id: string;
  name: string;
  location: string;
  nextDue: string;
  lastDone?: string;
  intervalDays: number;
  status: TaskStatus;
  daysLeft: number;
  contractor?: string;
  contractorPhone?: string;
};

export type ShiftSummary = { scheduled: number; present: number; late: number; missed: number; hoursWorked: number; attendancePct: number };

/* ---------------- emergency ---------------- */
export type EmergencyKind = "medical" | "fire" | "security" | "other";
export type AlertStatus = "active" | "acknowledged" | "resolved";
/** An alarm a resident raised. The gate and the office answer it. */
export type EmergencyAlert = {
  id: string;
  kind: EmergencyKind;
  note: string;
  status: AlertStatus;
  flatNo: string;
  resident: string;
  phone?: string;
  at: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionNote?: string;
};

export type ContactKind = "police" | "fire" | "ambulance" | "hospital" | "security" | "management" | "utility" | "other";
export type EmergencyContact = { id: string; name: string; phone: string; kind: ContactKind; note?: string; /** the guard on duty right now, not a saved entry */ dynamic?: boolean };

/* ---------------- deliveries ---------------- */
/** expected: the resident said it is coming. arrived: the courier is at the gate. */
export type DeliveryStatus = "expected" | "arrived" | "delivered" | "rejected" | "returned";
export type Delivery = {
  id: string;
  courier: string;
  phone: string;
  company?: string;
  items: string;
  trackingNumber?: string;
  flatNo: string;
  resident: string;
  status: DeliveryStatus;
  notes?: string;
  expectedAt?: string;
  arrivedAt?: string;
  deliveredAt?: string;
  reason?: string;
  at: string;
};

/* ---------------- daily help ---------------- */
export type HelpKind = "maid" | "cook" | "driver" | "nanny" | "gardener" | "cleaner" | "tutor" | "other";
export type HelperToday = "not_arrived" | "inside" | "left";
export type DailyHelper = {
  id: string;
  name: string;
  phone: string;
  kind: HelpKind;
  email?: string;
  /** Every flat the helper works for. */
  flats: string[];
  /** Today's six-digit gate code. Only the households they work for can read it. */
  code?: string;
  today: HelperToday;
  checkIn?: string;
  checkOut?: string;
  minutes?: number;
};
export type HelperVisit = { date: string; checkIn: string; checkOut?: string; inside: boolean; forgotten: boolean; minutes: number };
export type HelperMonth = { month: string; daysPresent: number; totalMinutes: number; visits: HelperVisit[] };
