import { Car, ClipboardList, DoorOpen, Package, Siren, UserRound } from "lucide-react";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { alertsStore, deliveriesStore, visitorsStore } from "@/api/stores";
import { SosBanner } from "@/components/desk/SosBanner";
import { DashboardShell, type NavGroup } from "@/layouts/DashboardShell";

/** The guard's sidebar. Amber counts are people waiting at the gate, unanswered alarms and couriers on their way. */
export default function SecurityLayout() {
  const me = useSession();
  const visitors = useStore(visitorsStore);
  const alerts = useStore(alertsStore);
  const deliveries = useStore(deliveriesStore);
  const groups: NavGroup[] = [
    {
      items: [
        { to: "/security", label: "Gate desk", icon: DoorOpen, end: true, badge: visitors.filter((v) => v.status === "waiting").length },
        { to: "/security/emergency", label: "Emergency", icon: Siren, badge: alerts.filter((a) => a.status === "active").length },
        { to: "/security/deliveries", label: "Deliveries", icon: Package, badge: deliveries.filter((d) => d.status === "expected").length || undefined },
        { to: "/security/helpers", label: "Daily help", icon: UserRound },
        { to: "/security/log", label: "Visitor log", icon: ClipboardList },
        { to: "/security/vehicles", label: "Vehicles", icon: Car },
      ],
    },
  ];
  return <DashboardShell role="Security" person={me?.name ?? "Guard"} place={me?.place ?? ""} groups={groups} banner={<SosBanner to="/security/emergency" />} />;
}
