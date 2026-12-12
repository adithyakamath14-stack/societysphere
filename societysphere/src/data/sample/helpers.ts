/** Small helpers for building sample data. Dates are relative to "now" so the demo always looks current. */

/** Seeded random numbers, so the sample data is the same on every reload. */
export function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** ISO string for `daysFromToday` days away, at "HH:MM" local time. */
export function at(daysFromToday: number, time = "09:00"): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** "YYYY-MM-DD" for a day offset, in local time. */
export function dayKey(daysFromToday = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "YYYY-MM" for a month offset (0 = this month, -1 = last month). */
export function monthKey(monthsFromNow = 0): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + monthsFromNow);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string, style: "long" | "short" = "long"): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: style, year: style === "long" ? "numeric" : undefined });
}
