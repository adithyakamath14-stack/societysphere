/**
 * The demo campus. One 640 x 640 coordinate space is shared by the big map and by the
 * zoomed map inside the phone, so a marker has the same position in both.
 * Every road is axis-aligned, which keeps route maths simple (no DOM measuring needed).
 */

export type Pt = readonly [number, number];

export const MAP = 640;
export const CENTER: Pt = [320, 320];

/* ---------- Roads ----------
 * Each road starts at the point nearest the map centre and runs outward, so animating
 * its stroke from 0 to 1 makes the map grow outward from under the phone. */
export type Road = { id: string; pts: Pt[] };

export const ROADS: Road[] = [
  { id: "spine-n", pts: [[320, 330], [320, 200]] },
  { id: "spine-s", pts: [[320, 330], [320, 645]] },
  { id: "upper-w", pts: [[320, 200], [-10, 200]] },
  { id: "upper-e", pts: [[320, 200], [650, 200]] },
  { id: "lower-w", pts: [[320, 470], [-10, 470]] },
  { id: "lower-e", pts: [[320, 470], [650, 470]] },
  { id: "west-n", pts: [[175, 335], [175, 200]] },
  { id: "west-s", pts: [[175, 335], [175, 470]] },
  { id: "east-n", pts: [[465, 335], [465, 200]] },
  { id: "east-s", pts: [[465, 335], [465, 470]] },
  // short roads into each building
  { id: "to-tower-a", pts: [[115, 200], [115, 160]] },
  { id: "to-tower-b", pts: [[525, 200], [525, 160]] },
  { id: "to-clubhouse", pts: [[175, 275], [150, 275]] },
  { id: "to-gym", pts: [[175, 395], [150, 395]] },
  { id: "to-pool", pts: [[465, 285], [490, 285]] },
  { id: "to-garden", pts: [[465, 395], [490, 395]] },
  { id: "to-parking", pts: [[520, 470], [520, 505]] },
  { id: "to-utility", pts: [[105, 470], [105, 540]] },
];

/* ---------- Places ---------- */
export type FacilityId = "clubhouse" | "gym" | "garden" | "pool";

export type PlaceKind = "tower" | "clubhouse" | "gym" | "pool" | "garden" | "parking" | "utility";

export type Place = {
  id: string;
  label: string;
  kind: PlaceKind;
  x: number;
  y: number;
  w: number;
  h: number;
  facility?: FacilityId;
  /** Where the name goes when the default (above, left-aligned) would sit on a road. */
  labelAt?: "end" | "inside";
};

export const PLACES: Place[] = [
  { id: "tower-a", label: "Tower A", kind: "tower", x: 60, y: 70, w: 110, h: 90 },
  { id: "tower-b", label: "Tower B", kind: "tower", x: 470, y: 70, w: 110, h: 90 },
  { id: "clubhouse", label: "Clubhouse", kind: "clubhouse", x: 40, y: 235, w: 110, h: 80, facility: "clubhouse" },
  { id: "gym", label: "Gym", kind: "gym", x: 50, y: 355, w: 100, h: 80, facility: "gym" },
  { id: "pool", label: "Pool", kind: "pool", x: 490, y: 245, w: 100, h: 80, facility: "pool" },
  { id: "garden", label: "Garden", kind: "garden", x: 490, y: 350, w: 110, h: 95, facility: "garden" },
  { id: "parking", label: "Parking", kind: "parking", x: 470, y: 505, w: 130, h: 105, labelAt: "end" },
  { id: "utility", label: "Maintenance", kind: "utility", x: 50, y: 540, w: 100, h: 60, labelAt: "inside" },
];

export const FACILITIES: { id: FacilityId; label: string }[] = [
  { id: "clubhouse", label: "Clubhouse" },
  { id: "gym", label: "Gym" },
  { id: "garden", label: "Garden" },
  { id: "pool", label: "Pool" },
];

export const GATE = { x: 320, y: 628, label: "Main gate" };

/* ---------- Routes (what the moving markers follow) ---------- */
const TOWER_A_DOOR: Pt = [115, 162];

export const ROUTES = {
  /** Visitor: main gate, up the spine, along the upper road, into Tower A. */
  visitor: [[320, 630], [320, 200], [115, 200], TOWER_A_DOOR] as Pt[],
  /** Plumber: maintenance room, along the lower road and the west road, into Tower A. */
  repair: [[105, 540], [105, 470], [175, 470], [175, 200], [115, 200], TOWER_A_DOOR] as Pt[],
  /** Resident walking from Tower A to the facility they booked. */
  booking: {
    clubhouse: [TOWER_A_DOOR, [115, 200], [175, 200], [175, 275], [152, 275]] as Pt[],
    gym: [TOWER_A_DOOR, [115, 200], [175, 200], [175, 395], [152, 395]] as Pt[],
    pool: [TOWER_A_DOOR, [115, 200], [465, 200], [465, 285], [488, 285]] as Pt[],
    garden: [TOWER_A_DOOR, [115, 200], [465, 200], [465, 395], [488, 395]] as Pt[],
  } satisfies Record<FacilityId, Pt[]>,
};

/** Ambient traffic that keeps the campus alive before the user touches anything. */
export type MarkerKind = "visitor" | "rider" | "staff" | "resident";

export const AMBIENT: { id: string; kind: MarkerKind; pts: Pt[]; seconds: number; offset: number }[] = [
  { id: "rider-lower", kind: "rider", pts: [[-10, 470], [650, 470]], seconds: 17, offset: 0.15 },
  { id: "visitor-west", kind: "visitor", pts: [[175, 200], [175, 470]], seconds: 15, offset: 0.55 },
  { id: "staff-upper", kind: "staff", pts: [[-10, 200], [650, 200]], seconds: 24, offset: 0.8 },
  { id: "rider-east", kind: "rider", pts: [[465, 470], [465, 200], [650, 200]], seconds: 13, offset: 0.35 },
];

/* ---------- Geometry helpers ---------- */
export function pathD(pts: readonly Pt[]): string {
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
}

export function routeLength(pts: readonly Pt[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return total;
}

/** Position at fraction t (0 to 1) along a polyline. */
export function pointAt(pts: readonly Pt[], t: number): Pt {
  const clamped = Math.min(1, Math.max(0, t));
  const target = routeLength(pts) * clamped;
  let walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (walked + seg >= target) {
      const k = seg === 0 ? 0 : (target - walked) / seg;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    walked += seg;
  }
  return pts[pts.length - 1];
}

/** Seconds a marker takes to walk a route at a calm pace. */
export function travelSeconds(pts: readonly Pt[]): number {
  return Math.min(6.5, Math.max(2.5, routeLength(pts) / 150));
}

/** Delay (seconds) for the "draw outward from the phone" effect. */
export function drawDelay(x: number, y: number): number {
  return 0.1 + (Math.hypot(x - CENTER[0], y - CENTER[1]) / 420) * 1.5;
}
