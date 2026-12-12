import { animate, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

type Options = {
  /** How long the user must keep pressing, in milliseconds. */
  duration?: number;
  disabled?: boolean;
  onComplete: () => void;
};

/**
 * Press-and-hold logic. `progress` goes 0 to 1 while the pointer (or Space / Enter) is held,
 * and drains back to 0 if it is released early. Spread `bind` on the button.
 */
export function useHold({ duration = 1000, disabled = false, onComplete }: Options) {
  const progress = useMotionValue(0);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const done = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => () => controls.current?.stop(), []);

  const start = useCallback(() => {
    if (disabled || done.current) return;
    controls.current?.stop();
    setHolding(true);
    controls.current = animate(progress, 1, {
      duration: (duration / 1000) * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        done.current = true;
        setHolding(false);
        onCompleteRef.current();
      },
    });
  }, [disabled, duration, progress]);

  const cancel = useCallback(() => {
    if (done.current) return;
    controls.current?.stop();
    setHolding(false);
    controls.current = animate(progress, 0, { duration: 0.25, ease: "easeOut" });
  }, [progress]);

  const bind = {
    onPointerDown: start,
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onKeyDown: (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        start();
      }
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") cancel();
    },
    onBlur: cancel,
  };

  return { progress, holding, bind };
}
