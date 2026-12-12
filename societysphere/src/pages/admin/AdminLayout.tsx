import {
  Archive,
  CalendarCheck,
  CalendarDays,
  Car,
  Package,
  Siren,
  UserRound,
  ChartColumn,
  DoorOpen,
  HardHat,
  LayoutDashboard,
  Megaphone,
  TriangleAlert,
  Users,
  Vote,
  Wallet,
} from "lucide-react";
import { bookingsStore } from "@/api/community";
import { paymentsStore } from "@/api/money";
import { complaintsStore, visitorsStore } from "@/api/operations";
import { residentsStore } from "@/api/people";
import { useSession } from "@/api/session";
import { alertsStore, deliveriesStore } from "@/api/stores";
import { useStore } from "@/api/store";
import { SosBanner } from "@/components/desk/SosBanner";
import { DashboardShell, type NavGroup } from "@/layouts/DashboardShell";

/** The admin sidebar. Amber counts show what is waiting for a decision. */
export default function AdminLayout() {
  const visitors = useStore(visitorsStore);
  const complaints = useStore(complaintsStore);
  const payments = useStore(paymentsStore);
  const residents = useStore(residentsStore);
  const bookings = useStore(bookingsStore);
  const alerts = useStore(alertsStore);
  const deliveries = useStore(deliveriesStore);
  const me = useSession();

  const groups: NavGroup[] = [
    {
      items: [
        { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
        { to: "/admin/visitors", label: "Visitors", icon: DoorOpen, badge: visitors.filter((v) => v.status === "waiting").length },
        { to: "/admin/complaints", label: "Complaints", icon: TriangleAlert, badge: complaints.filter((c) => c.status === "open").length },
        { to: "/admin/parking", label: "Parking", icon: Car },
      ],
    },
    {
      heading: "Safety",
      items: [
        { to: "/admin/emergency", label: "Emergency", icon: Siren, badge: alerts.filter((a) => a.status === "active").length },
        { to: "/admin/deliveries", label: "Deliveries", icon: Package, badge: deliveries.filter((d) => d.status === "arrived").length },
        { to: "/admin/helpers", label: "Daily help", icon: UserRound },
      ],
    },
    {
      heading: "People",
      items: [
        { to: "/admin/residents", label: "Residents and flats", icon: Users, badge: residents.filter((r) => r.status === "pending").length },
        { to: "/admin/staff", label: "Staff", icon: HardHat },
      ],
    },
    {
      heading: "Money",
      items: [
        { to: "/admin/payments", label: "Payments", icon: Wallet, badge: payments.filter((p) => p.status === "overdue").length },
        { to: "/admin/reports", label: "Reports", icon: ChartColumn },
      ],
    },
    {
      heading: "Community",
      items: [
        { to: "/admin/notices", label: "Notices", icon: Megaphone },
        { to: "/admin/polls", label: "Polls", icon: Vote },
        { to: "/admin/events", label: "Events", icon: CalendarDays },
        { to: "/admin/bookings", label: "Facility booking", icon: CalendarCheck, badge: bookings.filter((b) => b.status === "pending").length },
      ],
    },
    { heading: "Archive", items: [{ to: "/admin/records", label: "Records", icon: Archive }] },
  ];

  return <DashboardShell role="Admin" person={me?.name ?? "Admin"} place={me?.place ?? ""} groups={groups} banner={<SosBanner to="/admin/emergency" />} />;
}
