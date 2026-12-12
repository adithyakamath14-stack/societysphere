import { Car, DoorOpen, TriangleAlert, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useLiveStats } from "@/hooks/useLiveStats";

type Props = { reduced: boolean; paused?: boolean };

/** One line of live numbers that rolls to the next every few seconds. The numbers are sample data. */
export function LiveTicker({ reduced, paused = false }: Props) {
  const stats = useLiveStats();
  const items: { value: number; label: string; icon: LucideIcon }[] = [
    { value: stats.visitorsInside, label: "visitors inside", icon: DoorOpen },
    { value: stats.openComplaints, label: "open complaints", icon: TriangleAlert },
    { value: stats.freeParking, label: "free parking slots", icon: Car },
  ];
  const [i, setI] = useState(0);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % 3), 2800);
    return () => clearInterval(t);
  }, [paused]);

  const item = items[i];
  const Icon = item.icon;

  return (
    <div className="inline-flex items-center gap-3 rounded-2xl border border-line bg-paper py-2 pr-4 pl-3">
      <span className="relative grid size-2.5 place-items-center" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber/70 motion-reduce:animate-none" />
        <span className="relative size-2 rounded-full bg-amber" />
      </span>
      <div className="relative h-6 w-[11.5rem] overflow-hidden" role="status" aria-live="off">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={item.label}
            className="absolute inset-0 flex items-center gap-2 text-[14px]"
            initial={reduced ? { opacity: 0 } : { y: "100%", opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { y: "0%", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: "-100%", opacity: 0 }}
            transition={{ duration: reduced ? 0.2 : 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Icon className="size-4 shrink-0 text-ink-soft" aria-hidden />
            <span className="font-semibold tabular-nums">{item.value}</span>
            <span className="truncate text-ink-soft">{item.label}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <span className="hidden border-l border-line pl-3 text-[11px] tracking-wide text-ink-soft uppercase sm:block">Sample data</span>
    </div>
  );
}
