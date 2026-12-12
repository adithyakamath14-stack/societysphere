import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { shiftStore } from "@/api/stores";
import { Badge } from "@/components/ui/Badge";
import { PageHeader, Panel, StatTile } from "@/components/ui/Panel";
import { sampleShifts } from "@/data/sample/extra";
import { longDate } from "@/lib/format";

export default function Shift() {
  const me = useSession()!;
  const s = useStore(shiftStore);
  const live = me.mode === "live";

  return (
    <>
      <PageHeader title="My shift" description="Your attendance over the last 30 days, from the shift roster." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Attendance" value={`${s.attendancePct}%`} accent hint="Shifts you showed up for" />
        <StatTile label="Shifts" value={s.scheduled} hint={`${s.present} attended`} />
        <StatTile label="Late" value={s.late} hint={s.late ? "Arrived after start" : "Always on time"} />
        <StatTile label="Hours worked" value={s.hoursWorked} hint="Last 30 days" />
      </div>

      <Panel className="mt-6" title="This week" description={live ? "Check in and out from the Nivora mobile app, which uses your phone's location to confirm you are on site." : "Sample week."}>
        {live ? (
          <p className="text-[14.5px] text-ink-soft">
            {s.scheduled === 0 ? "No shifts are scheduled for you in the last 30 days." : `${s.missed} missed shift${s.missed === 1 ? "" : "s"} in the last 30 days.`}
          </p>
        ) : (
          <ul className="divide-y divide-line/70">
            {sampleShifts.map((d) => (
              <li key={d.date} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{d.label === "Today" ? "Today" : longDate(d.date)}</p>
                  <p className="text-[13px] text-ink-soft">{d.start} to {d.end}</p>
                </div>
                <Badge tone={d.state === "today" ? "amber" : d.state === "late" ? "outline" : "neutral"}>{d.state === "today" ? "In progress" : d.state === "late" ? "Late" : "Present"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
