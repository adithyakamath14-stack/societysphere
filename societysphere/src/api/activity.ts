import type { Activity } from "@/types/domain";
import { createStore, newId } from "./store";

const minutesAgo = (m: number) => Date.now() - m * 60_000;

/** The admin audit trail. Every change made through the api files adds a line here. */
const initial: Activity[] = [
  { id: "act-1", at: minutesAgo(7), kind: "visitor", text: "Security let in Zomato delivery for B-305" },
  { id: "act-2", at: minutesAgo(26), kind: "complaint", text: "Complaint C-1012 moved to In progress" },
  { id: "act-3", at: minutesAgo(58), kind: "payment", text: "Payment of ₹3,000 recorded for A-402 (UPI)" },
  { id: "act-4", at: minutesAgo(190), kind: "notice", text: "Notice posted: Water tank cleaning on Saturday" },
  { id: "act-5", at: minutesAgo(300), kind: "booking", text: "Clubhouse booking approved for B-702" },
];
export const activityStore = createStore<Activity[]>(initial);
export const resetActivity = () => activityStore.set(initial);

export function logActivity(kind: Activity["kind"], text: string) {
  activityStore.set((prev) => [{ id: newId("act"), at: Date.now(), kind, text }, ...prev].slice(0, 200));
}
