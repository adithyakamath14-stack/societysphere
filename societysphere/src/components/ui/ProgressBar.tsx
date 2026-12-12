import { motion, useTransform, type MotionValue } from "motion/react";

type Props = { value: MotionValue<number>; label: string; className?: string };

/** Progress bar driven by a motion value, so it moves in step with the marker on the map. */
export function ProgressBar({ value, label, className }: Props) {
  const percent = useTransform(value, (v) => `${Math.round(v * 100)}%`);
  return (
    <div className={className}>
      <div className="h-2 overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-label={label}>
        <motion.div style={{ scaleX: value }} className="h-full origin-left rounded-full bg-ink" />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-ink-soft">
        <span>{label}</span>
        <motion.span className="tabular-nums">{percent}</motion.span>
      </div>
    </div>
  );
}
