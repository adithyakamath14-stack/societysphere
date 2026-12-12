import { useMemo } from "react";
import { alertsStore, bookingsStore, complaintsStore, deliveriesStore, helpersStore, paymentsStore, vehiclesStore, visitorsStore } from "@/api/stores";
import { useSession } from "@/api/session";
import { useStore, type Store } from "@/api/store";

/**
 * A resident should only see their own flat's records.
 * With the real backend the server already sends only the resident's own, so nothing is filtered.
 * With sample data the stores hold the whole society, so we keep the rows for the signed-in flat.
 */
function useMineOf<T extends { flatNo: string }>(store: Store<T[]>): T[] {
  const rows = useStore(store);
  const me = useSession();
  return useMemo(() => (me?.mode === "live" ? rows : rows.filter((r) => r.flatNo === me?.flatNo)), [rows, me]);
}

export const useMyVisitors = () => useMineOf(visitorsStore);
export const useMyComplaints = () => useMineOf(complaintsStore);
export const useMyPayments = () => useMineOf(paymentsStore);
export const useMyBookings = () => useMineOf(bookingsStore);
export const useMyVehicles = () => useMineOf(vehiclesStore);
export const useMyAlerts = () => useMineOf(alertsStore);
export const useMyDeliveries = () => useMineOf(deliveriesStore);

/** A helper can work for several flats, so a resident sees the ones that include theirs. */
export function useMyHelpers() {
  const rows = useStore(helpersStore);
  const me = useSession();
  return useMemo(() => (me?.mode === "live" ? rows : rows.filter((h) => me?.flatNo && h.flats.includes(me.flatNo))), [rows, me]);
}
