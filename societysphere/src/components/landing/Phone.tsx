import { AnimatePresence, motion, useTransform } from "motion/react";
import type { ReactNode, RefObject } from "react";
import { MAP } from "@/data/campus";
import type { Demo } from "@/hooks/useDemo";
import { cn } from "@/lib/utils";
import { BookingFlow } from "./flows/BookingFlow";
import { RepairFlow } from "./flows/RepairFlow";
import { VisitorFlow } from "./flows/VisitorFlow";

/** Phone geometry, in stage pixels. */
export const PHONE = { w: 224, h: 452, bezel: 7 };
const SCREEN_W = PHONE.w - PHONE.bezel * 2;
const SHEET_H = 212;
const SCREEN_H = PHONE.h - PHONE.bezel * 2;
const ZOOM = 1.7;
/** Where on the screen the camera keeps its subject: in the upper, uncovered part of the map. */
const ANCHOR_Y = 125;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

type Props = {
  visible: boolean;
  islandRef: RefObject<HTMLDivElement | null>;
  islandVisible: boolean;
  demo: Demo;
  /** The campus map, rendered at full size; the phone zooms and pans it. */
  children: ReactNode;
};

/** The phone is a window onto the same map as the big one, zoomed in and following the action. */
export function Phone({ visible, islandRef, islandVisible, demo, children }: Props) {
  const x = useTransform(demo.focusX, (v) => clamp(SCREEN_W / 2 - v * ZOOM, SCREEN_W - MAP * ZOOM, 0));
  const y = useTransform(demo.focusY, (v) => clamp(ANCHOR_Y - v * ZOOM, SCREEN_H - SHEET_H - MAP * ZOOM, 0));

  return (
    <div className="absolute" style={{ left: (MAP - PHONE.w) / 2, top: (MAP - PHONE.h) / 2, width: PHONE.w, height: PHONE.h }}>
      <motion.div
        className="size-full rounded-[38px] bg-ink"
        style={{ padding: PHONE.bezel }}
        initial={{ opacity: 0 }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="relative size-full overflow-hidden rounded-[31px] bg-paper-2">
          <motion.div className="absolute top-0 left-0" style={{ x, y, width: MAP * ZOOM, height: MAP * ZOOM }}>
            {children}
          </motion.div>
          <StatusChip demo={demo} />
          <Sheet demo={demo} />
        </div>
      </motion.div>

      {/* The splash loader lands here and becomes the phone's speaker slot. */}
      <div
        ref={islandRef}
        aria-hidden
        className={cn("absolute top-[15px] left-1/2 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-ink", !islandVisible && "opacity-0")}
      />
    </div>
  );
}

function statusText(s: Demo["state"]): string {
  if (s.action === "visitor") return s.phase === "idle" ? "Main gate · visitor waiting" : s.phase === "moving" ? "Live · gate to Tower A" : "Arrived · A-402";
  if (s.action === "repair") {
    return { idle: "Tower A · repair request", moving: "Live · plumber on the way", fixing: "A-402 · repair in progress", rate: "A-402 · fixed", done: "A-402 · closed" }[s.phase];
  }
  return s.phase === "pick" ? "Campus · facilities" : s.phase === "slot" ? "Choose a time" : "Live · walking to your slot";
}

function StatusChip({ demo }: { demo: Demo }) {
  const text = statusText(demo.state);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[42px] flex justify-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={text}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-medium"
        >
          <span className="size-1.5 rounded-full bg-amber" aria-hidden />
          {text}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The bottom sheet. It slides up when you switch action; its content crossfades between steps. */
function Sheet({ demo }: { demo: Demo }) {
  const { state } = demo;
  return (
    <AnimatePresence mode="wait" initial>
      <motion.div
        key={state.action}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-[26px] border-t border-line bg-paper px-3.5 pt-2 pb-3.5"
        style={{ height: SHEET_H }}
      >
        <div className="mx-auto mb-2.5 h-1 w-9 shrink-0 rounded-full bg-line" aria-hidden />
        <div className="min-h-0 flex-1" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={state.phase}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex h-full flex-col"
            >
              {state.action === "visitor" && <VisitorFlow demo={demo} />}
              {state.action === "repair" && <RepairFlow demo={demo} />}
              {state.action === "booking" && <BookingFlow demo={demo} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
