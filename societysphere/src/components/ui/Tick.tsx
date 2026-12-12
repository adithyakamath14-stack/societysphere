import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Success tick: the amber disc pops in, then the check mark draws itself. */
export function Tick({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 48 48"
      className={cn("size-11 shrink-0", className)}
      initial="hidden"
      animate="show"
      role="img"
      aria-label="Done"
    >
      <motion.circle
        cx="24"
        cy="24"
        r="22"
        className="fill-amber"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        variants={{ hidden: { scale: 0 }, show: { scale: 1, transition: { type: "spring", stiffness: 380, damping: 18 } } }}
      />
      <motion.path
        d="M14 25.5 L21 32 L34 16.5"
        fill="none"
        className="stroke-ink"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 0.35, delay: 0.18, ease: "easeOut" } } }}
      />
    </motion.svg>
  );
}
