import { CalendarCheck, Car, DoorOpen, House, Megaphone, Package, Siren, TriangleAlert, UserRound, Wallet } from "lucide-react";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { visitorsStore } from "@/api/stores";
import { useMyAlerts, useMyBookings, useMyComplaints, useMyDeliveries, useMyPayments, useMyVisitors } from "@/hooks/useMine";
import { DashboardShell, type NavGroup } from "@/layouts/DashboardShell";

/** The resident's sidebar. Amber counts are the things waiting for them. */
export default function ResidentLayout() {
  const me = useSession();
  useStore(visitorsStore);
  const visitors = useMyVisitors();
  const complaints = useMyComplaints();
  const payments = useMyPayments();
  const bookings = useMyBookings();
  const alerts = useMyAlerts();
  const deliveries = useMyDeliveries();

  const groups: NavGroup[] = [
    {
      items: [
        { to: "/resident", label: "Home", icon: House, end: true },
        { to: "/resident/visitors", label: "Visitors", icon: DoorOpen, badge: visitors.filter((v) => v.status === "waiting").length },
        { to: "/resident/complaints", label: "Complaints", icon: TriangleAlert, badge: complaints.filter((c) => c.status === "resolved" && !c.rating).length },
        { to: "/resident/payments", label: "Payments", icon: Wallet, badge: payments.filter((p) => p.status === "overdue").length },
      ],
    },
    {
      heading: "Safety and help",
      items: [
        { to: "/resident/emergency", label: "Emergency", icon: Siren, badge: alerts.filter((a) => a.status !== "resolved").length || undefined },
        { to: "/resident/deliveries", label: "Deliveries", icon: Package, badge: deliveries.filter((d) => d.status === "arrived").length || undefined },
        { to: "/resident/helpers", label: "Daily help", icon: UserRound },
      ],
    },
    {
      heading: "Society",
      items: [
        { to: "/resident/community", label: "Notices and polls", icon: Megaphone },
        { to: "/resident/bookings", label: "Book a facility", icon: CalendarCheck, badge: bookings.filter((b) => b.status === "approved" && b.date >= new Date().toISOString().slice(0, 10)).length || undefined },
        { to: "/resident/vehicles", label: "My vehicles", icon: Car },
      ],
    },
  ];

  return <DashboardShell role={me?.flatNo ? `Resident · ${me.flatNo}` : "Resident"} person={me?.name ?? "Resident"} place={me?.place ?? ""} groups={groups} />;
}
