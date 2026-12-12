import type { Payment, PaymentMethod } from "@/types/domain";
import { dayKey, monthKey, rng } from "./helpers";
import { sampleFlats, sampleResidents } from "./people";

const METHODS: PaymentMethod[] = ["UPI", "UPI", "UPI", "Cash", "Cheque", "Card"];

/** Maintenance dues for this month and the two before. Older months are mostly paid; this month is still coming in. */
function build(): Payment[] {
  const r = rng(29);
  const out: Payment[] = [];
  const today = dayKey(0);

  [-2, -1, 0].forEach((offset) => {
    const month = monthKey(offset);
    sampleFlats
      .filter((f) => f.occupied)
      .forEach((f) => {
        const resident = sampleResidents.find((x) => x.flatNo === f.number)?.name ?? "Resident";
        const dueDate = `${month}-20`;
        const paidShare = offset === 0 ? 0.62 : offset === -1 ? 0.93 : 0.97;
        const paid = r() < paidShare;
        const day = String(1 + Math.floor(r() * 18)).padStart(2, "0");
        const paidOn = `${month}-${day}`;
        const isPaid = paid && paidOn <= today;
        out.push({
          id: `pay-${month}-${f.number}`,
          flatNo: f.number,
          resident,
          month,
          amount: f.bhk === 2 ? 2500 : 3200,
          dueDate,
          status: isPaid ? "paid" : dueDate < today ? "overdue" : "pending",
          paidOn: isPaid ? paidOn : undefined,
          method: isPaid ? METHODS[Math.floor(r() * METHODS.length)] : undefined,
        });
      });
  });
  return out;
}

export const samplePayments: Payment[] = build();

/** Twelve months of history for the Reports page. */
export type MonthStat = { month: string; billed: number; collected: number; complaints: number; avgResolutionDays: number };

export function buildHistory(): MonthStat[] {
  const r = rng(53);
  const units = sampleFlats.filter((f) => f.occupied).length;
  return Array.from({ length: 12 }, (_, i) => {
    const offset = i - 11;
    const billed = units * 2850;
    const rate = offset === 0 ? 0.64 : 0.88 + r() * 0.1;
    return {
      month: monthKey(offset),
      billed,
      collected: Math.round((billed * rate) / 100) * 100,
      complaints: 14 + Math.floor(r() * 16),
      avgResolutionDays: Math.round((2 + r() * 3) * 10) / 10,
    };
  });
}

export const complaintsByCategory = [
  { label: "Plumbing", value: 31 },
  { label: "Electrical", value: 26 },
  { label: "Lift", value: 14 },
  { label: "Cleaning", value: 19 },
  { label: "Parking", value: 12 },
  { label: "Noise", value: 9 },
  { label: "Security", value: 6 },
  { label: "Other", value: 8 },
];

/** Visitors per day for the last 14 days. */
export function visitorsPerDay(): { label: string; value: number }[] {
  const r = rng(77);
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    return {
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      value: Math.round((weekend ? 68 : 44) + r() * 18),
    };
  });
}

export const facilityUsage = [
  { label: "Clubhouse", value: 38 },
  { label: "Gym", value: 112 },
  { label: "Garden", value: 24 },
  { label: "Pool", value: 71 },
];
