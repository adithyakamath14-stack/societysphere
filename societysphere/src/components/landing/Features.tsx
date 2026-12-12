import {
  Archive,
  CalendarCheck,
  CalendarDays,
  Car,
  CarFront,
  ChartColumn,
  DoorOpen,
  HardHat,
  Megaphone,
  Package,
  ShieldCheck,
  Siren,
  TriangleAlert,
  UserRound,
  Users,
  Vote,
  Wallet,
  type LucideIcon,
} from "lucide-react";

const FEATURES: { name: string; icon: LucideIcon; text: string }[] = [
  { name: "Residents and flats", icon: Users, text: "Every flat, owner and tenant in one directory." },
  { name: "Visitors", icon: DoorOpen, text: "Pre-approve guests and see who is inside right now." },
  { name: "Complaints", icon: TriangleAlert, text: "From reported to assigned to fixed to rated." },
  { name: "Payments", icon: Wallet, text: "Maintenance dues and receipts, flat by flat." },
  { name: "Notices", icon: Megaphone, text: "Post once. Every resident sees it." },
  { name: "Polls", icon: Vote, text: "Ask the society a question and count the votes." },
  { name: "Events", icon: CalendarDays, text: "Festivals and meetings, with RSVPs." },
  { name: "Facility booking", icon: CalendarCheck, text: "Clubhouse, gym, pool and garden slots without clashes." },
  { name: "Parking", icon: Car, text: "Assign slots to flats and see which are free." },
  { name: "Staff", icon: HardHat, text: "Guards, plumbers and cleaners, with their jobs." },
  { name: "Records", icon: Archive, text: "Minutes, bills and agreements in one archive." },
  { name: "Reports", icon: ChartColumn, text: "Dues, complaints and visitors by month." },
  { name: "Emergency", icon: Siren, text: "Hold the SOS button. The gate and the office are alerted at once." },
  { name: "Deliveries", icon: Package, text: "Tell the gate a parcel is coming and see when it arrives." },
  { name: "Daily help", icon: UserRound, text: "Maids, cooks and drivers get a daily gate code and an attendance record." },
  { name: "Vehicles", icon: CarFront, text: "Register plates, and log vehicles in and out at the gate." },
  { name: "Pass codes", icon: ShieldCheck, text: "Invited guests show a code. The guard checks it before letting them in." },
  { name: "Four dashboards", icon: Users, text: "Admin, resident, guard and staff each see only what they need." },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-6 border-t border-line bg-paper-2">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <h2 className="text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.05] font-semibold">What's inside.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
            Eighteen things a society does every month, each with its own page.
          </p>
        </div>

        <ul className="mt-12 grid gap-px overflow-hidden rounded-[24px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ name, icon: Icon, text }) => (
            <li key={name} className="flex gap-4 bg-paper-2 p-6">
              <Icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.9} aria-hidden />
              <div>
                <h3 className="text-[17px] font-semibold">{name}</h3>
                <p className="mt-1 text-[14.5px] leading-snug text-ink-soft">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
