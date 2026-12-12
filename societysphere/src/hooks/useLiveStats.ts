import { useEffect, useState } from "react";
import { getLiveStats, type LiveStats } from "@/api/stats";

const FALLBACK: LiveStats = { visitorsInside: 14, openComplaints: 6, freeParking: 23 };

export function useLiveStats(): LiveStats {
  const [stats, setStats] = useState<LiveStats>(FALLBACK);
  useEffect(() => {
    let alive = true;
    getLiveStats()
      .then((s) => alive && setStats(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return stats;
}
