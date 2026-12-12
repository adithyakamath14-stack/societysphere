import type { Booking, FacilityId, Notice, NoticeCategory, Poll, RecordCategory, SocietyEvent, SocietyRecord } from "@/types/domain";
import { logActivity } from "./activity";
import { request, sleep } from "./client";
import { changeThen, parseSlot } from "./live";
import { isLive, sessionStore } from "./session";
import { bookingsStore, eventsStore, facilitiesStore, noticesStore, pollsStore, recordsStore, tasksStore } from "./stores";
import { newId } from "./store";

export { bookingsStore, eventsStore, facilitiesStore, noticesStore, pollsStore, recordsStore, tasksStore };

const me = () => sessionStore.get();
const iso = () => new Date().toISOString();

/* ---------------- notices ---------------- */
export type NewNotice = Pick<Notice, "title" | "body" | "category" | "audience" | "pinned">;

const PRIORITY_FOR: Record<NoticeCategory, string> = { general: "medium", maintenance: "medium", security: "medium", emergency: "urgent" };
const AUDIENCE_OUT: Record<Notice["audience"], { targetAudience: string; targetBlocks?: string[] }> = {
  all: { targetAudience: "all" },
  owners: { targetAudience: "owners" },
  "tower-a": { targetAudience: "specific_blocks", targetBlocks: ["A Block"] },
  "tower-b": { targetAudience: "specific_blocks", targetBlocks: ["B Block"] },
};

export const noticesApi = {
  async create(input: NewNotice): Promise<Notice | void> {
    if (isLive()) {
      return changeThen(["notices"], () =>
        request("/notices", {
          method: "POST",
          body: {
            title: input.title,
            content: input.body,
            type: input.category === "maintenance" ? "maintenance" : "notice",
            category: input.category === "emergency" ? "general" : input.category,
            priority: input.pinned && input.category !== "emergency" ? "high" : PRIORITY_FOR[input.category],
            ...AUDIENCE_OUT[input.audience],
          },
        }),
      );
    }
    await sleep(50);
    const notice: Notice = { ...input, id: newId("n"), createdAt: iso(), author: "Admin" };
    noticesStore.set((all) => [notice, ...all]);
    logActivity("notice", `Notice posted: ${notice.title}`);
    return notice;
  },
  async remove(id: string) {
    const n = noticesStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["notices"], () => request(`/notices/${id}`, { method: "DELETE" }));
      if (n) logActivity("notice", `Notice deleted: ${n.title}`);
      return;
    }
    await sleep(40);
    noticesStore.set((all) => all.filter((x) => x.id !== id));
    if (n) logActivity("notice", `Notice deleted: ${n.title}`);
  },
  async togglePin(id: string) {
    const n = noticesStore.get().find((x) => x.id === id);
    if (isLive()) return changeThen(["notices"], () => request(`/notices/${id}`, { method: "PUT", body: { priority: n?.pinned ? "medium" : "high" } }));
    await sleep(30);
    noticesStore.set((all) => all.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x)));
  },
};

/* ---------------- polls ---------------- */
export type NewPoll = { question: string; options: string[]; closesOn: string };

export const pollsApi = {
  async create(input: NewPoll): Promise<Poll | void> {
    if (isLive()) {
      return changeThen(["notices"], () =>
        request("/notices", {
          method: "POST",
          body: { title: input.question, content: `Vote on: ${input.question}`, type: "poll", targetAudience: "residents", pollOptions: input.options.map((option) => ({ option })), pollEndDate: new Date(`${input.closesOn}T23:59:00`).toISOString() },
        }),
      );
    }
    await sleep(50);
    const poll: Poll = {
      id: newId("p"),
      question: input.question,
      options: input.options.map((label, i) => ({ id: `o${i + 1}`, label, votes: 0 })),
      status: "open",
      closesOn: input.closesOn,
      eligibleFlats: 58,
      createdAt: iso(),
    };
    pollsStore.set((all) => [poll, ...all]);
    logActivity("poll", `Poll started: ${poll.question}`);
    return poll;
  },
  async close(id: string) {
    const p = pollsStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["notices"], () => request(`/notices/${id}`, { method: "PUT", body: { pollEndDate: iso() } }));
      if (p) logActivity("poll", `Poll closed: ${p.question}`);
      return;
    }
    await sleep(40);
    pollsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "closed" } : x)));
    if (p) logActivity("poll", `Poll closed: ${p.question}`);
  },
  /** A resident casts their vote. One vote per resident. */
  async vote(id: string, optionId: string) {
    const p = pollsStore.get().find((x) => x.id === id);
    if (!p || p.status !== "open") throw new Error("This poll has closed.");
    if (p.myVote) throw new Error("You have already voted in this poll.");
    if (isLive()) return changeThen(["notices"], () => request(`/notices/${id}/vote`, { method: "POST", body: { optionIndex: Number(optionId) } }));
    await sleep(40);
    pollsStore.set((all) => all.map((x) => (x.id === id ? { ...x, myVote: optionId, options: x.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)) } : x)));
    logActivity("poll", `${me()?.name ?? "A resident"} voted in: ${p.question}`);
  },
  /** Demo only: a few residents vote, so an open poll can be watched filling up. */
  async simulateVotes(id: string) {
    await sleep(40);
    pollsStore.set((all) =>
      all.map((p) => {
        if (p.id !== id || p.status !== "open") return p;
        const used = p.options.reduce((s, o) => s + o.votes, 0);
        const room = Math.max(0, p.eligibleFlats - used);
        const add = Math.min(room, 3);
        const options = p.options.map((o, i) => ({ ...o, votes: o.votes + (i === Math.floor(Math.random() * p.options.length) ? add : 0) }));
        return { ...p, options };
      }),
    );
  },
};

/* ---------------- events ---------------- */
export type NewEvent = Pick<SocietyEvent, "title" | "description" | "date" | "venue">;

export const eventsApi = {
  async create(input: NewEvent): Promise<SocietyEvent | void> {
    if (isLive()) {
      return changeThen(["notices"], () =>
        request("/notices", { method: "POST", body: { title: input.title, content: input.description || input.title, type: "event", targetAudience: "all", eventDate: input.date, eventLocation: input.venue } }),
      );
    }
    await sleep(50);
    const event: SocietyEvent = { ...input, id: newId("e"), going: 0, maybe: 0, status: "upcoming" };
    eventsStore.set((all) => [event, ...all]);
    logActivity("event", `Event created: ${event.title}`);
    return event;
  },
  /** In the backend a cancelled event is removed. */
  async cancel(id: string) {
    const e = eventsStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["notices"], () => request(`/notices/${id}`, { method: "DELETE" }));
      if (e) logActivity("event", `Event cancelled: ${e.title}`);
      return;
    }
    await sleep(40);
    eventsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "cancelled" } : x)));
    if (e) logActivity("event", `Event cancelled: ${e.title}`);
  },
  /** A resident says if they are coming. */
  async rsvp(id: string, status: "going" | "maybe" | "no") {
    if (isLive()) return changeThen(["notices"], () => request(`/notices/${id}/rsvp`, { method: "POST", body: { status, guests: 0 } }));
    await sleep(40);
    eventsStore.set((all) =>
      all.map((x) => {
        if (x.id !== id) return x;
        const drop = (k: "going" | "maybe") => (x.mine === k ? 1 : 0);
        const add = (k: "going" | "maybe") => (status === k ? 1 : 0);
        return { ...x, mine: status, going: x.going - drop("going") + add("going"), maybe: x.maybe - drop("maybe") + add("maybe") };
      }),
    );
  },
};

/* ---------------- facility bookings ---------------- */
export type SlotOption = { slot: string; taken: boolean };

export const bookingsApi = {
  async approve(id: string) {
    const b = bookingsStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["bookings"], () => request(`/bookings/${id}/approve`, { method: "PUT" }));
      if (b) logActivity("booking", `Booking approved for ${b.flatNo}`);
      return;
    }
    await sleep(40);
    bookingsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "approved" } : x)));
    if (b) logActivity("booking", `${b.facilityId} booking approved for ${b.flatNo}`);
  },
  async reject(id: string) {
    const b = bookingsStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["bookings"], () => request(`/bookings/${id}/reject`, { method: "PUT", body: {} }));
      if (b) logActivity("booking", `Booking declined for ${b.flatNo}`);
      return;
    }
    await sleep(40);
    bookingsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "rejected" } : x)));
    if (b) logActivity("booking", `${b.facilityId} booking declined for ${b.flatNo}`);
  },
  /** Which slots of a facility are free on a day. */
  async slots(facilityId: FacilityId, date: string): Promise<SlotOption[]> {
    const f = facilitiesStore.get().find((x) => x.id === facilityId);
    if (!f) return [];
    if (isLive()) {
      const r = await request<{ slots: { start: string; end: string; available: boolean }[] }>(`/bookings/availability?amenity=${encodeURIComponent(f.label)}&date=${date}`);
      const open = new Set(r.slots.filter((s) => s.available).map((s) => `${s.start}-${s.end}`));
      return f.slots.map((slot) => {
        const p = parseSlot(slot);
        return { slot, taken: !p || !open.has(`${p.start}-${p.end}`) };
      });
    }
    const taken = new Set(bookingsStore.get().filter((b) => b.facilityId === facilityId && b.date === date && (b.status === "approved" || b.status === "pending" || b.status === "blocked")).map((b) => b.slot));
    return f.slots.map((slot) => ({ slot, taken: taken.has(slot) }));
  },
  /** A resident asks for a slot. The committee approves it (or it is approved straight away if the facility allows). */
  async request(facilityId: FacilityId, date: string, slot: string): Promise<void> {
    const f = facilitiesStore.get().find((x) => x.id === facilityId);
    if (!f) throw new Error("Choose a facility.");
    if (isLive()) {
      const p = parseSlot(slot);
      if (!p) throw new Error("Choose a time slot.");
      return changeThen(["bookings"], () => request("/bookings", { method: "POST", body: { amenityId: facilityId, date, startTime: p.start, endTime: p.end, numberOfGuests: 0 } }));
    }
    await sleep(50);
    const user = me()!;
    const clash = bookingsStore.get().some((b) => b.facilityId === facilityId && b.date === date && b.slot === slot && b.status !== "rejected" && b.status !== "cancelled");
    if (clash) throw new Error("Someone just took that slot. Pick another one.");
    const b: Booking = { id: newId("b"), facilityId, date, slot, flatNo: user.flatNo ?? "", resident: user.name, status: "pending" };
    bookingsStore.set((all) => [...all, b]);
    logActivity("booking", `${f.label} requested by ${user.flatNo}`);
  },
  async cancel(id: string) {
    if (isLive()) return changeThen(["bookings"], () => request(`/bookings/${id}/cancel`, { method: "PUT", body: {} }));
    await sleep(40);
    bookingsStore.set((all) => all.map((x) => (x.id === id ? { ...x, status: "cancelled" } : x)));
  },
  /** Block a free slot, for repairs or a private event. */
  async block(facilityId: FacilityId, date: string, slot: string) {
    if (isLive()) throw new Error("Blocking a slot is not available on the real backend yet.");
    await sleep(40);
    const taken = bookingsStore.get().some((b) => b.facilityId === facilityId && b.date === date && b.slot === slot && b.status !== "rejected");
    if (taken) throw new Error("That slot is already taken.");
    bookingsStore.set((all) => [...all, { id: newId("b"), facilityId, date, slot, flatNo: "Office", resident: "Society office", status: "blocked" }]);
    logActivity("booking", `${facilityId} blocked on ${date}, ${slot}`);
  },
  async unblock(id: string) {
    await sleep(40);
    bookingsStore.set((all) => all.filter((x) => x.id !== id));
  },
};

/* ---------------- records ---------------- */
export const recordsApi = {
  async add(input: { title: string; category: RecordCategory }): Promise<SocietyRecord> {
    if (isLive()) throw new Error("Uploading documents needs the file upload service, which is not connected here yet.");
    await sleep(50);
    const record: SocietyRecord = { ...input, id: newId("r"), date: iso(), size: "1 file", uploadedBy: "Admin" };
    recordsStore.set((all) => [record, ...all]);
    logActivity("record", `Record added: ${record.title}`);
    return record;
  },
  async remove(id: string) {
    const r = recordsStore.get().find((x) => x.id === id);
    if (isLive()) {
      await changeThen(["records"], () => request(`/documents/${id}`, { method: "DELETE" }));
      if (r) logActivity("record", `Record deleted: ${r.title}`);
      return;
    }
    await sleep(40);
    recordsStore.set((all) => all.filter((x) => x.id !== id));
    if (r) logActivity("record", `Record deleted: ${r.title}`);
  },
};

/* ---------------- routine tasks (maintenance team) ---------------- */
export const tasksApi = {
  async complete(id: string, note?: string) {
    const t = tasksStore.get().find((x) => x.id === id);
    if (!t) return;
    if (isLive()) return changeThen(["tasks"], () => request(`/facility/${id}/complete`, { method: "POST", body: { note: note || undefined } }));
    await sleep(40);
    const day = (offset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    tasksStore.set((all) => all.map((x) => (x.id === id ? { ...x, lastDone: day(0), nextDue: day(x.intervalDays), daysLeft: x.intervalDays, status: "ok" } : x)));
    logActivity("staff", `${t.name} marked done${note ? `: ${note}` : ""}`);
  },
};
