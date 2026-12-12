import { ArrowUpRight, Building2, House, ShieldCheck, Wrench, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

const ROLES: { name: string; icon: LucideIcon; line: string; points: string[] }[] = [
  {
    name: "Admin",
    icon: Building2,
    line: "The committee. Runs the society day to day.",
    points: ["Residents, flats and staff", "Dues, payments and reports", "Alerts, notices, polls and events"],
  },
  {
    name: "Resident",
    icon: House,
    line: "Everything for your own home, in your pocket.",
    points: ["Approve visitors and parcels", "Press SOS, raise complaints", "Daily help, bookings and dues"],
  },
  {
    name: "Security",
    icon: ShieldCheck,
    line: "The gate, without the paper register.",
    points: ["Check guests in with a pass code", "Answer SOS alarms at once", "Log couriers and daily help"],
  },
  {
    name: "Maintenance staff",
    icon: Wrench,
    line: "Know the next job before you walk over.",
    points: ["Assigned complaints, in order", "Update status as you go", "Get rated when it is done"],
  },
];

export function Roles() {
  return (
    <section id="roles" className="scroll-mt-6 border-t border-line bg-paper">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <h2 className="text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.05] font-semibold">One society, four views.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
            Everyone works from the same live data. Each role only sees what it needs, so nobody scrolls past someone else's job.
          </p>
        </div>

        <ul className="mt-12 grid gap-px overflow-hidden rounded-[24px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map(({ name, icon: Icon, line, points }) => (
            <li key={name} className="flex flex-col gap-5 bg-paper p-6 sm:p-7">
              <span className="grid size-11 place-items-center rounded-2xl border border-line bg-paper-2">
                <Icon className="size-5" strokeWidth={1.9} aria-hidden />
              </span>
              <div>
                <h3 className="text-[22px] font-semibold">{name}</h3>
                <p className="mt-1.5 text-[15px] leading-snug text-ink-soft">{line}</p>
              </div>
              <ul className="mt-auto space-y-2.5 border-t border-line pt-5 text-[14.5px]">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-amber" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
              <Link to="/login" className="inline-flex items-center gap-1.5 text-[14.5px] font-medium underline decoration-amber decoration-2 underline-offset-[5px] hover:decoration-ink">
                Open the {name.toLowerCase()} dashboard <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
