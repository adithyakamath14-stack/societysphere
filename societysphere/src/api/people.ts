import type { Resident, Staff } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen, splitFlat } from "./live";
import { isLive } from "./session";
import { flatsStore, residentsStore, staffStore } from "./stores";
import { newId } from "./store";

export { flatsStore, residentsStore, staffStore };

const setOccupied = (flatNo: string, occupied: boolean) =>
  flatsStore.set((flats) => flats.map((f) => (f.number === flatNo ? { ...f, occupied } : f)));

export type NewResident = Pick<Resident, "name" | "flatNo" | "kind" | "phone" | "email" | "members">;

export const residentsApi = {
  /** Add a resident directly (the admin is creating the account). Throws if the flat is unknown or taken. */
  async add(input: NewResident): Promise<Resident | void> {
    if (isLive()) {
      const { flatNo, block } = splitFlat(input.flatNo);
      // The backend emails the person a link to choose their own password.
      return changeThen(["people"], () => request("/users/create", { method: "POST", body: { name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim(), role: "resident", flatNo, block } }));
    }
    await sleep(50);
    const flat = flatsStore.get().find((f) => f.number === input.flatNo.trim().toUpperCase());
    if (!flat) throw new Error(`There is no flat ${input.flatNo}. Flats run from A-101 to B-804.`);
    if (flat.occupied) throw new Error(`${flat.number} already has a resident. Move them out first.`);
    const resident: Resident = { ...input, flatNo: flat.number, id: newId("res"), status: "active", since: new Date().toISOString(), vehicles: [] };
    residentsStore.set((r) => [resident, ...r]);
    setOccupied(flat.number, true);
    logActivity("resident", `${resident.name} added to ${flat.number}`);
    return resident;
  },
  async approve(id: string) {
    const res = residentsStore.get().find((r) => r.id === id);
    if (!res) return;
    if (isLive()) {
      await changeThen(["people"], () => request(`/users/approve/${id}`, { method: "PUT" }));
      logActivity("resident", `Approved ${res.name} for ${res.flatNo}`);
      return;
    }
    await sleep(50);
    residentsStore.set((all) => all.map((r) => (r.id === id ? { ...r, status: "active" } : r)));
    setOccupied(res.flatNo, true);
    logActivity("resident", `Approved ${res.name} for ${res.flatNo}`);
  },
  async reject(id: string) {
    const res = residentsStore.get().find((r) => r.id === id);
    if (isLive()) {
      await changeThen(["people"], () => request(`/users/reject/${id}`, { method: "PUT", body: {} }));
      if (res) logActivity("resident", `Declined sign-up from ${res.name}`);
      return;
    }
    await sleep(50);
    residentsStore.set((all) => all.filter((r) => r.id !== id));
    if (res) logActivity("resident", `Declined sign-up from ${res.name}`);
  },
  async moveOut(id: string) {
    const res = residentsStore.get().find((r) => r.id === id);
    if (!res) return;
    if (isLive()) {
      await changeThen(["people"], () => request(`/users/${id}/active`, { method: "PUT", body: { active: false } }));
      logActivity("resident", `${res.name} marked as moved out of ${res.flatNo}`);
      return;
    }
    await sleep(50);
    residentsStore.set((all) => all.map((r) => (r.id === id ? { ...r, status: "moved-out" } : r)));
    setOccupied(res.flatNo, false);
    logActivity("resident", `${res.name} marked as moved out of ${res.flatNo}`);
  },
};

export type NewStaff = Pick<Staff, "name" | "role" | "phone" | "shift"> & { email?: string };

export const staffApi = {
  async add(input: NewStaff): Promise<Staff | void> {
    if (isLive()) {
      const role = input.role === "Guard" ? "security" : input.role === "Vendor" ? "vendor" : "staff";
      if (!input.email?.trim()) throw new Error("Enter an email address. The backend sends them a link to set their password.");
      return changeThen(["people"], () => request("/users/create", { method: "POST", body: { name: input.name.trim(), email: input.email!.trim(), phone: input.phone.trim(), role } }));
    }
    await sleep(50);
    const member: Staff = { name: input.name, role: input.role, phone: input.phone, shift: input.shift, id: newId("stf"), onDuty: false, joined: new Date().toISOString(), rating: 0, jobsDone: 0, daysPresent: 0 };
    staffStore.set((s) => [member, ...s]);
    logActivity("staff", `${member.name} added as ${member.role.toLowerCase()}`);
    return member;
  },
  async toggleDuty(id: string) {
    if (isLive()) throw new Error("Duty comes from the guard roster in the backend. Staff check in on their own phones.");
    await sleep(30);
    const member = staffStore.get().find((s) => s.id === id);
    if (!member) return;
    staffStore.set((all) => all.map((s) => (s.id === id ? { ...s, onDuty: !s.onDuty } : s)));
    logActivity("staff", `${member.name} is now ${member.onDuty ? "off duty" : "on duty"}`);
  },
};
