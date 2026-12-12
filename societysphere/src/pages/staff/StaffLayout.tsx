import { CalendarClock, ClipboardCheck, Wrench } from "lucide-react";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { complaintsStore, tasksStore } from "@/api/stores";
import { DashboardShell, type NavGroup } from "@/layouts/DashboardShell";

/** The technician's sidebar. The amber count is jobs that have not been started. */
export default function StaffLayout() {
  const me = useSession();
  const complaints = useStore(complaintsStore);
  const tasks = useStore(tasksStore);
  const todo = complaints.filter((c) => c.assigneeId === me?.id && c.status === "assigned").length;
  const groups: NavGroup[] = [
    {
      items: [
        { to: "/staff", label: "My jobs", icon: Wrench, end: true, badge: todo },
        { to: "/staff/routine", label: "Routine tasks", icon: ClipboardCheck, badge: tasks.filter((t) => t.status === "overdue").length },
        { to: "/staff/shift", label: "My shift", icon: CalendarClock },
      ],
    },
  ];
  return <DashboardShell role="Maintenance" person={me?.name ?? "Staff"} place={me?.place ?? ""} groups={groups} />;
}
