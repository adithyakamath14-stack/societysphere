import type { AlertStatus, ContactKind, EmergencyAlert, EmergencyContact, EmergencyKind } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen } from "./live";
import { isLive, sessionStore } from "./session";
import { alertsStore, contactsStore, residentsStore } from "./stores";
import { newId } from "./store";

export { alertsStore, contactsStore };

const me = () => sessionStore.get();
const setAlert = (id: string, patch: Partial<EmergencyAlert>) => alertsStore.set((all) => all.map((a) => (a.id === id ? { ...a, ...patch } : a)));

/** The words used everywhere an emergency is named. */
export const KIND_LABEL: Record<EmergencyKind, string> = { medical: "Medical emergency", fire: "Fire", security: "Security threat", other: "Other emergency" };
export const CONTACT_LABEL: Record<ContactKind, string> = {
  police: "Police",
  fire: "Fire",
  ambulance: "Ambulance",
  hospital: "Hospital",
  security: "Security",
  management: "Society office",
  utility: "Utility",
  other: "Other",
};

export const emergencyApi = {
  /** A resident presses the SOS button. Returns what to tell them. */
  async raise(kind: EmergencyKind, note: string): Promise<string> {
    if (isLive()) {
      const res = await request<{ message?: string }>("/emergency/sos", { method: "POST", body: { type: kind, note: note.trim() || undefined } });
      await changeThen(["alerts"], async () => undefined);
      return res.message ?? "Alert sent to the gate and the society office.";
    }
    await sleep(300);
    const user = me()!;
    const person = residentsStore.get().find((r) => r.id === user.id);
    const recent = alertsStore.get().find((a) => a.flatNo === user.flatNo && a.status !== "resolved" && Date.now() - +new Date(a.at) < 2 * 60_000);
    if (recent) return "Help is already on the way. The gate has your alert.";
    alertsStore.set((all) => [{ id: newId("al"), kind, note: note.trim(), status: "active", flatNo: user.flatNo ?? "", resident: user.name, phone: person?.phone, at: new Date().toISOString() }, ...all]);
    logActivity("visitor", `SOS from ${user.flatNo}: ${KIND_LABEL[kind]}`);
    return "Alert sent to the gate and the society office.";
  },
  async acknowledge(id: string) {
    if (isLive()) return changeThen(["alerts"], () => request(`/emergency/alerts/${id}/acknowledge`, { method: "PUT" }));
    await sleep(40);
    setAlert(id, { status: "acknowledged", acknowledgedBy: me()?.name ?? "Guard", acknowledgedAt: new Date().toISOString() });
  },
  async resolve(id: string, note?: string) {
    if (isLive()) return changeThen(["alerts"], () => request(`/emergency/alerts/${id}/resolve`, { method: "PUT", body: { note: note?.trim() || undefined } }));
    await sleep(40);
    setAlert(id, { status: "resolved", resolvedAt: new Date().toISOString(), resolutionNote: note?.trim() || undefined });
    const a = alertsStore.get().find((x) => x.id === id);
    if (a) logActivity("visitor", `Emergency at ${a.flatNo} resolved`);
  },
  /** Demo only: pretend a guard answered, so the resident can see the status change. */
  simulateGuard(id: string) {
    setAlert(id, { status: "acknowledged", acknowledgedBy: "Ramesh Yadav", acknowledgedAt: new Date().toISOString() });
  },
};

export type ContactInput = { name: string; phone: string; kind: ContactKind; note?: string };
export const contactsApi = {
  async add(input: ContactInput) {
    if (isLive()) return changeThen(["contacts"], () => request("/emergency/contacts", { method: "POST", body: { ...input, note: input.note?.trim() || undefined } }));
    await sleep(40);
    const c: EmergencyContact = { id: newId("ec"), ...input };
    contactsStore.set((all) => [...all, c]);
  },
  async update(id: string, input: ContactInput) {
    if (isLive()) return changeThen(["contacts"], () => request(`/emergency/contacts/${id}`, { method: "PUT", body: { ...input, note: input.note?.trim() || "" } }));
    await sleep(40);
    contactsStore.set((all) => all.map((c) => (c.id === id ? { ...c, ...input } : c)));
  },
  async remove(id: string) {
    if (isLive()) return changeThen(["contacts"], () => request(`/emergency/contacts/${id}`, { method: "DELETE" }));
    await sleep(40);
    contactsStore.set((all) => all.filter((c) => c.id !== id));
  },
};

export const ALERT_ORDER: Record<AlertStatus, number> = { active: 0, acknowledged: 1, resolved: 2 };
