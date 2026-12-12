import type { DailyHelper, HelpKind, HelperMonth, HelperVisit } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen, toHelper, toHelperMonth } from "./live";
import { isLive, sessionStore } from "./session";
import { helpersStore } from "./stores";
import { newId } from "./store";

export { helpersStore };

export const HELP_KINDS: { value: HelpKind; label: string }[] = [
  { value: "maid", label: "Maid" },
  { value: "cook", label: "Cook" },
  { value: "driver", label: "Driver" },
  { value: "nanny", label: "Nanny" },
  { value: "gardener", label: "Gardener" },
  { value: "cleaner", label: "Cleaner" },
  { value: "tutor", label: "Tutor" },
  { value: "other", label: "Other" },
];
export const helpLabel = (k: HelpKind) => HELP_KINDS.find((x) => x.value === k)?.label ?? "Helper";

const me = () => sessionStore.get();
const now = () => new Date().toISOString();
const six = () => String(Math.floor(100000 + Math.random() * 900000));
const patch = (id: string, p: Partial<DailyHelper>) => helpersStore.set((all) => all.map((h) => (h.id === id ? { ...h, ...p } : h)));

export type HelperInput = { name: string; phone: string; kind: HelpKind; email?: string };
export type Lookup = { helper: DailyHelper; inside: boolean; since?: string; next: "in" | "out"; todayCode?: string };

/** Sample attendance: the same days every time for the same helper, no Sundays. */
function demoMonth(id: string, month: string): HelperMonth {
  const [y, m] = month.split("-").map(Number);
  const today = new Date();
  const last = y === today.getFullYear() && m === today.getMonth() + 1 ? today.getDate() - 1 : new Date(y, m, 0).getDate();
  const seed = [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const visits: HelperVisit[] = [];
  for (let d = 1; d <= last; d++) {
    const date = new Date(y, m - 1, d);
    if (date.getDay() === 0 || (d * 7 + seed) % 9 === 0) continue;
    const startMin = 7 * 60 + ((d * 13 + seed) % 90);
    const stay = 60 + ((d * 17 + seed) % 60);
    const iso = (mins: number) => new Date(y, m - 1, d, Math.floor(mins / 60), mins % 60).toISOString();
    visits.push({ date: `${month}-${String(d).padStart(2, "0")}`, checkIn: iso(startMin), checkOut: iso(startMin + stay), inside: false, forgotten: false, minutes: stay });
  }
  return { month, daysPresent: visits.length, totalMinutes: visits.reduce((n, v) => n + v.minutes, 0), visits };
}

export const helpersApi = {
  async add(input: HelperInput): Promise<string> {
    if (isLive()) {
      const res = await request<{ message?: string }>("/daily-help", { method: "POST", body: { name: input.name.trim(), phone: input.phone.trim() || undefined, kind: input.kind, email: input.email?.trim() || undefined } });
      await changeThen(["helpers"], async () => undefined);
      return res.message ?? "Added.";
    }
    await sleep(50);
    const user = me()!;
    const h: DailyHelper = { id: newId("dh"), name: input.name.trim(), phone: input.phone.trim(), kind: input.kind, email: input.email?.trim() || undefined, flats: [user.flatNo ?? ""], code: six(), today: "not_arrived" };
    helpersStore.set((all) => [h, ...all]);
    return `Added. Today's gate code is ${h.code}. It changes every day.`;
  },
  /** Add someone who already works in the society, using the code they were given. */
  async link(code: string): Promise<string> {
    if (isLive()) {
      const res = await request<{ message?: string }>("/daily-help/link", { method: "POST", body: { code: code.trim() } });
      await changeThen(["helpers"], async () => undefined);
      return res.message ?? "Added.";
    }
    await sleep(50);
    const user = me()!;
    const found = helpersStore.get().find((h) => h.code === code.trim());
    if (!found) throw new Error("No helper found with that code. Codes change every day, so use today's code.");
    if (found.flats.includes(user.flatNo ?? "")) throw new Error("This helper is already on your list.");
    patch(found.id, { flats: [...found.flats, user.flatNo ?? ""] });
    return `${found.name} added to your list.`;
  },
  async update(id: string, input: HelperInput) {
    if (isLive()) return changeThen(["helpers"], () => request(`/daily-help/${id}`, { method: "PUT", body: { name: input.name.trim(), phone: input.phone.trim() || undefined, kind: input.kind, email: input.email?.trim() || "" } }));
    await sleep(40);
    patch(id, { name: input.name.trim(), phone: input.phone.trim(), kind: input.kind, email: input.email?.trim() || undefined });
  },
  /** A resident takes the helper off their list. An admin bars them from the society. */
  async remove(id: string) {
    if (isLive()) return changeThen(["helpers"], () => request(`/daily-help/${id}`, { method: "DELETE" }));
    await sleep(40);
    const user = me();
    if (user?.role === "resident") {
      helpersStore.set((all) => all.flatMap((h) => (h.id !== id ? [h] : h.flats.length > 1 ? [{ ...h, flats: h.flats.filter((f) => f !== user.flatNo) }] : [])));
    } else {
      helpersStore.set((all) => all.filter((h) => h.id !== id));
    }
  },
  async month(id: string, month: string): Promise<HelperMonth> {
    if (isLive()) return toHelperMonth(await request(`/daily-help/${id}/attendance?month=${month}`));
    await sleep(80);
    return demoMonth(id, month);
  },
  /** The QR picture for the helper's gate pass. Only the real backend makes one. */
  async pass(id: string): Promise<{ code: string; qr?: string }> {
    if (isLive()) {
      const r = await request<{ code: string; qrCodeImage?: string }>(`/daily-help/${id}/pass`);
      return { code: r.code, qr: r.qrCodeImage };
    }
    return { code: helpersStore.get().find((h) => h.id === id)?.code ?? "" };
  },

  /* ---- the guard's side ---- */
  async lookup(code: string): Promise<Lookup> {
    const c = code.trim();
    if (!/^\d{6}$/.test(c)) throw new Error("The code is 6 digits.");
    if (isLive()) {
      const r = await request<{ helper: Record<string, unknown>; inside: boolean; since?: string; next: "in" | "out"; todayCode?: string }>(`/daily-help/lookup/${c}`);
      return { helper: toHelper({ ...r.helper, today: r.inside ? { status: "inside", checkIn: r.since } : undefined }), inside: r.inside, since: r.since ?? undefined, next: r.next, todayCode: r.todayCode };
    }
    await sleep(60);
    const h = helpersStore.get().find((x) => x.code === c);
    if (!h) throw new Error("This code is not valid. Codes change every day, so ask for today's code.");
    return { helper: h, inside: h.today === "inside", since: h.today === "inside" ? h.checkIn : undefined, next: h.today === "inside" ? "out" : "in" };
  },
  async check(code: string, action: "in" | "out"): Promise<string> {
    const c = code.trim();
    if (isLive()) {
      const r = await request<{ message?: string }>("/daily-help/check", { method: "POST", body: { code: c, action } });
      await changeThen(["helpers"], async () => undefined);
      return r.message ?? (action === "in" ? "Checked in" : "Checked out");
    }
    await sleep(50);
    const h = helpersStore.get().find((x) => x.code === c);
    if (!h) throw new Error("This code is not valid. Codes change every day, so ask for today's code.");
    if (action === "in" && h.today === "inside") throw new Error(`${h.name} is already inside. Use check out when they leave.`);
    if (action === "out" && h.today !== "inside") throw new Error(`${h.name} is not inside right now, so there is nothing to check out.`);
    patch(h.id, action === "in" ? { today: "inside", checkIn: now(), checkOut: undefined, minutes: 0 } : { today: "left", checkOut: now(), minutes: Math.max(1, Math.round((Date.now() - +new Date(h.checkIn ?? now())) / 60000)) });
    logActivity("visitor", `${h.name} (${helpLabel(h.kind).toLowerCase()}) checked ${action}`);
    return `${h.name} checked ${action}`;
  },
};
