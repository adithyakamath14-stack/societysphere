import { motion } from "motion/react";
import { useHold } from "@/hooks/useHold";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  holdingLabel?: string;
  disabled?: boolean;
  duration?: number;
  onComplete: () => void;
  className?: string;
};

/** Press and hold (mouse, touch, or Space / Enter). An amber fill shows how long is left. */
export function HoldButton({ label, holdingLabel = "Keep holding", disabled, duration, onComplete, className }: Props) {
  const { progress, holding, bind } = useHold({ duration, disabled, onComplete });
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${label}. Press and hold.`}
      {...bind}
      className={cn(
        "no-callout relative h-11 w-full overflow-hidden rounded-[14px] border border-ink bg-paper-2 text-[13px] font-semibold text-ink transition-opacity",
        disabled && "cursor-not-allowed opacity-50",
        !disabled && "cursor-pointer",
        className,
      )}
    >
      <motion.span aria-hidden style={{ scaleX: progress }} className="absolute inset-0 origin-left bg-amber" />
      <span className="relative">{holding ? holdingLabel : label}</span>
    </button>
  );
}
