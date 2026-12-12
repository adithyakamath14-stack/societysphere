import type { PaymentMethod } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen } from "./live";
import { isLive } from "./session";
import { paymentsStore } from "./stores";

export { paymentsStore };

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const BACKEND_METHOD: Record<PaymentMethod, string> = { UPI: "upi", Cash: "cash", Cheque: "cheque", Card: "card" };

export const paymentsApi = {
  /** The office records a payment that came in by cash, cheque, UPI or card. */
  async markPaid(id: string, method: PaymentMethod) {
    const p = paymentsStore.get().find((x) => x.id === id);
    if (!p) return;
    if (isLive()) {
      await changeThen(["payments"], () => request(`/payments/${id}/mark-paid`, { method: "PUT", body: { paymentMethod: BACKEND_METHOD[method] } }));
      logActivity("payment", `Payment of ${inr(p.amount)} recorded for ${p.flatNo} (${method})`);
      return;
    }
    await sleep(50);
    paymentsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "paid", method, paidOn: new Date().toISOString().slice(0, 10) } : x)));
    logActivity("payment", `Payment of ${inr(p.amount)} recorded for ${p.flatNo} (${method})`);
  },
  /** A resident pays online. The backend uses Razorpay, which needs keys the server may not have. */
  async payOnline(id: string) {
    const p = paymentsStore.get().find((x) => x.id === id);
    if (!p) return;
    if (isLive()) {
      const cfg = await request<{ enabled: boolean }>("/payments/config");
      if (!cfg.enabled) throw new Error("Online payment is not switched on for this society yet (the server has no Razorpay keys). Pay at the office and the committee will record it.");
      throw new Error("Online checkout opens in the mobile app for now. Pay at the office and the committee will record it.");
    }
    await sleep(600);
    paymentsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "paid", method: "UPI", paidOn: new Date().toISOString().slice(0, 10) } : x)));
    logActivity("payment", `${p.resident} paid ${inr(p.amount)} online for ${p.flatNo}`);
  },
  async remind(id: string) {
    if (isLive()) throw new Error("Reminders are not connected to the backend yet.");
    await sleep(40);
    const p = paymentsStore.get().find((x) => x.id === id);
    if (p) logActivity("payment", `Reminder sent to ${p.resident} (${p.flatNo})`);
  },
  /** Sends a reminder for every overdue due in the month. Returns how many were sent. */
  async remindOverdue(month: string): Promise<number> {
    if (isLive()) throw new Error("Reminders are not connected to the backend yet.");
    await sleep(60);
    const due = paymentsStore.get().filter((p) => p.month === month && p.status === "overdue");
    if (due.length) logActivity("payment", `Reminders sent to ${due.length} flats with overdue dues`);
    return due.length;
  },
};
