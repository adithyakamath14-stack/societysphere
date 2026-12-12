import { sampleFlats, sampleResidents, sampleStaff } from "@/data/sample/people";
import { createStore, useStore } from "./store";

export type Role = "admin" | "resident" | "security" | "staff";

/** Who is signed in. `mode` says whether the data comes from the real backend or from sample data. */
export type Me = {
  id: string;
  name: string;
  role: Role;
  mode: "live" | "demo";
  /** "A-402" style. Only residents have one. */
  flatNo?: string;
  place: string;
  email?: string;
};

export const HOME: Record<Role, string> = { admin: "/admin", resident: "/resident", security: "/security", staff: "/staff" };
export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", resident: "Resident", security: "Security", staff: "Maintenance staff" };

const KEY = "societysphere.me";

function read(): Me | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}

export const sessionStore = createStore<Me | null>(read());
/** False while a signed-in session is loading its data from the backend after a page reload. */
export const readyStore = createStore<boolean>(true);

export const setSession = (me: Me | null) => {
  try {
    if (me) localStorage.setItem(KEY, JSON.stringify(me));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  sessionStore.set(me);
};

export const useSession = () => useStore(sessionStore);
export const useReady = () => useStore(readyStore);
export const isLive = () => sessionStore.get()?.mode === "live";

const PLACE = "Green Valley Society";
const occupied = sampleFlats.filter((f) => f.occupied).map((f) => f.number);
/** Flat 4 of the sample data has a visitor waiting at the gate, so the resident demo has something to approve. */
const demoFlat = occupied[3];
const demoResident = sampleResidents.find((r) => r.flatNo === demoFlat)!;
const guard = sampleStaff.find((s) => s.id === "stf-1")!;
const tech = sampleStaff.find((s) => s.id === "stf-5")!;

/** The people you become when you pick "explore with sample data". */
export const DEMO: Record<Role, Me> = {
  admin: { id: "demo-admin", name: "Anita Rao", role: "admin", mode: "demo", place: PLACE },
  resident: { id: demoResident.id, name: demoResident.name, role: "resident", mode: "demo", flatNo: demoFlat, place: PLACE },
  security: { id: guard.id, name: guard.name, role: "security", mode: "demo", place: PLACE },
  staff: { id: tech.id, name: tech.name, role: "staff", mode: "demo", place: PLACE },
};
