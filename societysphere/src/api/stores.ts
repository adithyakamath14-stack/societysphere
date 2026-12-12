import { facilities as sampleFacilities, sampleBookings, sampleEvents, sampleNotices, sampleParking, samplePolls, sampleRecords } from "@/data/sample/community";
import { sampleAlerts, sampleContacts, sampleDeliveries, sampleHelpers, sampleShift, sampleTasks, sampleVehicles } from "@/data/sample/extra";
import { samplePayments } from "@/data/sample/money";
import { sampleComplaints, sampleVisitors } from "@/data/sample/ops";
import { sampleFlats, sampleResidents, sampleStaff } from "@/data/sample/people";
import type {
  Booking,
  Complaint,
  DailyHelper,
  Delivery,
  EmergencyAlert,
  EmergencyContact,
  Facility,
  Flat,
  Notice,
  ParkingSlot,
  Payment,
  Poll,
  Resident,
  RoutineTask,
  ShiftSummary,
  SocietyEvent,
  SocietyRecord,
  Staff,
  VehicleRecord,
  Visitor,
} from "@/types/domain";
import { createStore } from "./store";

/**
 * Every piece of data the dashboards show lives here, in one place.
 * They start as sample data. When someone signs in to the real backend, `live.ts` replaces
 * their contents with what Express returns, and every page updates by itself.
 */
export const flatsStore = createStore<Flat[]>(sampleFlats);
export const residentsStore = createStore<Resident[]>(sampleResidents);
export const staffStore = createStore<Staff[]>(sampleStaff);
export const visitorsStore = createStore<Visitor[]>(sampleVisitors);
export const complaintsStore = createStore<Complaint[]>(sampleComplaints);
export const parkingStore = createStore<ParkingSlot[]>(sampleParking);
export const paymentsStore = createStore<Payment[]>(samplePayments);
export const noticesStore = createStore<Notice[]>(sampleNotices);
export const pollsStore = createStore<Poll[]>(samplePolls);
export const eventsStore = createStore<SocietyEvent[]>(sampleEvents);
export const bookingsStore = createStore<Booking[]>(sampleBookings);
export const recordsStore = createStore<SocietyRecord[]>(sampleRecords);
export const facilitiesStore = createStore<Facility[]>(sampleFacilities);
export const vehiclesStore = createStore<VehicleRecord[]>(sampleVehicles);
export const tasksStore = createStore<RoutineTask[]>(sampleTasks);
export const shiftStore = createStore<ShiftSummary>(sampleShift);
export const alertsStore = createStore<EmergencyAlert[]>(sampleAlerts);
export const contactsStore = createStore<EmergencyContact[]>(sampleContacts);
export const deliveriesStore = createStore<Delivery[]>(sampleDeliveries);
export const helpersStore = createStore<DailyHelper[]>(sampleHelpers);

/** Put every store back to its sample data (used when signing out of the live backend). */
export function resetToSample() {
  flatsStore.set(sampleFlats);
  residentsStore.set(sampleResidents);
  staffStore.set(sampleStaff);
  visitorsStore.set(sampleVisitors);
  complaintsStore.set(sampleComplaints);
  parkingStore.set(sampleParking);
  paymentsStore.set(samplePayments);
  noticesStore.set(sampleNotices);
  pollsStore.set(samplePolls);
  eventsStore.set(sampleEvents);
  bookingsStore.set(sampleBookings);
  recordsStore.set(sampleRecords);
  facilitiesStore.set(sampleFacilities);
  vehiclesStore.set(sampleVehicles);
  tasksStore.set(sampleTasks);
  shiftStore.set(sampleShift);
  alertsStore.set(sampleAlerts);
  contactsStore.set(sampleContacts);
  deliveriesStore.set(sampleDeliveries);
  helpersStore.set(sampleHelpers);
}
