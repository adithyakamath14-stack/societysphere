import { sleep } from "./client";

export type LiveStats = {
  visitorsInside: number;
  openComplaints: number;
  freeParking: number;
};

/** SAMPLE DATA. Later: `return request<LiveStats>("/stats/live")`. */
export async function getLiveStats(): Promise<LiveStats> {
  await sleep(150);
  return { visitorsInside: 14, openComplaints: 6, freeParking: 23 };
}
