import type { Delivery } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen } from "./live";
import { isLive, sessionStore } from "./session";
import { deliveriesStore } from "./stores";
import { newId } from "./store";

export { deliveriesStore };

export type ExpectDelivery = { courier: string; phone: string; company?: string; items: string; expectedAt?: string; notes?: string; trackingNumber?: string };

const me = () => sessionStore.get();
const set = (id: string, patch: Partial<Delivery>) => deliveriesStore.set((all) => all.map((d) => (d.id === id ? { ...d, ...patch } : d)));
const now = () => new Date().toISOString();
const six = () => String(Math.floor(100000 + Math.random() * 900000));

export const deliveriesApi = {
  /** A resident tells the gate a courier is coming. Returns the one-time code to give the courier. */
  async expect(input: ExpectDelivery): Promise<string> {
    if (!/^[0-9]{10}$/.test(input.phone.trim())) throw new Error("Enter the courier's 10 digit mobile number.");
    if (isLive()) {
      const res = await request<{ delivery: { otp?: string } }>("/deliveries/invite", {
        method: "POST",
        body: {
          deliveryPersonName: input.courier.trim(),
          deliveryPersonPhone: input.phone.trim(),
          company: input.company?.trim() || undefined,
          trackingNumber: input.trackingNumber?.trim() || undefined,
          items: [{ description: input.items.trim() }],
          expectedArrival: input.expectedAt || undefined,
          notes: input.notes?.trim() || undefined,
        },
      });
      await changeThen(["deliveries"], async () => undefined);
      return res.delivery.otp ?? "";
    }
    await sleep(60);
    const user = me()!;
    const d: Delivery = {
      id: newId("dl"),
      courier: input.courier.trim(),
      phone: input.phone.trim(),
      company: input.company?.trim() || undefined,
      items: input.items.trim(),
      trackingNumber: input.trackingNumber?.trim() || undefined,
      flatNo: user.flatNo ?? "",
      resident: user.name,
      status: "expected",
      notes: input.notes?.trim() || undefined,
      expectedAt: input.expectedAt,
      at: now(),
    };
    deliveriesStore.set((all) => [d, ...all]);
    return six();
  },
  /** The resident cancels one that has not reached the gate, or the guard turns a courier away. */
  async reject(id: string, reason?: string) {
    if (isLive()) return changeThen(["deliveries"], () => request(`/deliveries/${id}/reject`, { method: "PUT", body: { reason: reason?.trim() || undefined } }));
    await sleep(40);
    set(id, { status: "rejected", reason: reason?.trim() || "No reason given" });
    const d = deliveriesStore.get().find((x) => x.id === id);
    if (d) logActivity("visitor", `Delivery for ${d.flatNo} turned away`);
  },
  /** The guard logs the courier at the gate. */
  async checkIn(id: string) {
    if (isLive()) return changeThen(["deliveries"], () => request(`/deliveries/${id}/check-in`, { method: "PUT", body: {} }));
    await sleep(40);
    set(id, { status: "arrived", arrivedAt: now() });
    const d = deliveriesStore.get().find((x) => x.id === id);
    if (d) logActivity("visitor", `${d.company ?? "Courier"} arrived for ${d.flatNo}`);
  },
  /** The parcel has been handed over, by the guard or by the resident. */
  async deliver(id: string) {
    if (isLive()) return changeThen(["deliveries"], () => request(`/deliveries/${id}/deliver`, { method: "PUT", body: {} }));
    await sleep(40);
    set(id, { status: "delivered", deliveredAt: now() });
  },
};
