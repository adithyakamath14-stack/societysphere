import { CalendarCheck, DoorOpen, Wrench, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ActionId } from "@/hooks/useDemo";
import { cn } from "@/lib/utils";

const ACTIONS: { id: ActionId; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "visitor", label: "Visitor", icon: DoorOpen, hint: "Hold to approve a guest, then watch them walk from the gate to the flat." },
  { id: "repair", label: "Repair", icon: Wrench, hint: "Hold to report a leak. The plumber comes, fixes it, and you rate the job." },
  { id: "booking", label: "Booking", icon: CalendarCheck, hint: "Tap a facility, pick a slot, hold to book." },
];

type Props = { value: ActionId; onChange: (a: ActionId) => void };

/** The three demo actions as a segmented control with a sliding ink pill. */
export function ActionTabs({ value, onChange }: Props) {
  const current = ACTIONS.find((a) => a.id === value);
  return (
    <div className="flex flex-col items-center gap-3">
      <div role="tablist" aria-label="Try an action" className="inline-flex rounded-[20px] border border-line bg-paper-2 p-1">
        {ACTIONS.map(({ id, label, icon: Icon }) => {
          const active = id === value;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(id)}
              className={cn(
                "relative inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl px-3.5 text-[14px] font-medium transition-colors sm:px-4",
                active ? "text-paper" : "text-ink-soft hover:text-ink",
              )}
            >
              {active && (
                <motion.span layoutId="action-pill" className="absolute inset-0 rounded-2xl bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </button>
          );
        })}
      </div>
      <p className="min-h-10 max-w-[34ch] text-center text-[13.5px] leading-snug text-ink-soft">{current?.hint}</p>
    </div>
  );
}
