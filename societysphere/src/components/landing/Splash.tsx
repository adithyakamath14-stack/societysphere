import { animate, motion, useAnimate, useMotionValue } from "motion/react";
import { useEffect, useState, type RefObject } from "react";
import { Wordmark } from "./Wordmark";

type Props = {
  /** The phone's speaker slot. The loader flies here. */
  islandRef: RefObject<HTMLDivElement | null>;
  /** Called as the loader starts flying: the phone and the page can start appearing. */
  onFly: () => void;
  /** Called when the loader has landed: the splash can be removed. */
  onDone: () => void;
};

const BAR_W = 280;
const BAR_H = 10;

/**
 * Splash screen: a loader bar fills, then shrinks and flies into the phone, where it becomes the
 * phone's speaker slot. The page is already rendered underneath, so it is revealed as the splash fades.
 */
export function Splash({ islandRef, onFly, onDone }: Props) {
  const [scope, run] = useAnimate();
  const fill = useMotionValue(0);
  const [box] = useState(() => {
    const w = Math.min(BAR_W, window.innerWidth - 64);
    return { w, left: (window.innerWidth - w) / 2, top: window.innerHeight / 2 + 28 };
  });

  useEffect(() => {
    // StrictMode runs this effect twice in development. Each run owns its own `cancelled` flag,
    // so the first (discarded) run stops quietly and the second one plays the whole sequence.
    let cancelled = false;

    const sequence = async () => {
      await animate(fill, 1, { duration: 1.5, ease: [0.6, 0.05, 0.3, 1] });
      await new Promise((r) => setTimeout(r, 160));
      if (cancelled) return;

      onFly();
      const target = islandRef.current?.getBoundingClientRect();
      const onScreen = target && target.top > 0 && target.bottom < window.innerHeight;

      run(".splash-copy", { opacity: 0, y: -8 }, { duration: 0.3 });
      run(".splash-fill", { opacity: 0 }, { duration: 0.3 });
      if (onScreen) {
        run(".splash-bg", { opacity: 0 }, { duration: 0.5, delay: 0.3 });
        await run(
          ".splash-bar",
          { left: target.left, top: target.top, width: target.width, height: target.height, backgroundColor: "#1c1915" },
          { duration: 0.85, ease: [0.7, 0, 0.2, 1] },
        );
      } else {
        // The phone is below the fold (small screens): there is nowhere to fly to, so just fade.
        await run(".splash-bg, .splash-bar", { opacity: 0 }, { duration: 0.5 });
      }
      if (!cancelled) onDone();
    };
    sequence();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={scope} className="fixed inset-0 z-[70]" role="status" aria-label="Loading SocietySphere">
      <div className="splash-bg absolute inset-0 bg-paper" />
      <div className="splash-copy absolute inset-x-0 flex flex-col items-center gap-2" style={{ top: box.top - 108 }}>
        <Wordmark size="lg" />
        <p className="text-[15px] text-ink-soft">Your society, in one place.</p>
      </div>
      <div
        className="splash-bar absolute overflow-hidden rounded-full bg-paper-3"
        style={{ left: box.left, top: box.top, width: box.w, height: BAR_H }}
      >
        <motion.div className="splash-fill h-full origin-left rounded-full bg-amber" style={{ scaleX: fill }} />
      </div>
    </div>
  );
}
