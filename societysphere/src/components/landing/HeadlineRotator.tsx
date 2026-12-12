import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

type Props = { phrases: string[]; reduced: boolean; paused?: boolean; interval?: number };

/**
 * The changing words under "Your society,". All phrases are laid out invisibly in one grid cell
 * so the line is always as wide as the longest one and nothing around it jumps.
 */
export function HeadlineRotator({ phrases, reduced, paused = false, interval = 2600 }: Props) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % phrases.length), interval);
    return () => clearInterval(t);
  }, [paused, phrases.length, interval]);

  return (
    <span className="relative inline-grid overflow-hidden pb-[0.12em] align-bottom">
      {phrases.map((p) => (
        <span key={p} aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
          {p}
        </span>
      ))}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={phrases[i]}
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={reduced ? { opacity: 0 } : { y: "105%", opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { y: "0%", opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: "-105%", opacity: 0 }}
          transition={{ duration: reduced ? 0.2 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          {phrases[i]}
        </motion.span>
      </AnimatePresence>
      {/* amber underline: the one accent in the headline */}
      <span aria-hidden className="absolute bottom-0 left-0 h-[0.09em] w-full rounded-full bg-amber" />
    </span>
  );
}
