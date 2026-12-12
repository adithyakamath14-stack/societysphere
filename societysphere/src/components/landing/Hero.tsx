import { motion } from "motion/react";
import type { RefObject } from "react";
import { RollButton } from "@/components/ui/RollButton";
import { useAmbient, useDemo } from "@/hooks/useDemo";
import { ActionTabs } from "./ActionTabs";
import { CampusMap } from "./CampusMap";
import { HeadlineRotator } from "./HeadlineRotator";
import { LiveTicker } from "./LiveTicker";
import { MapOverlay } from "./Markers";
import { Phone } from "./Phone";
import { Stage } from "./Stage";

export type SplashPhase = "on" | "fly" | "off";

type Props = { splash: SplashPhase; islandRef: RefObject<HTMLDivElement | null>; reduced: boolean };

const PHRASES = ["at the gate.", "on your phone.", "one tap away."];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } };
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

export function Hero({ splash, islandRef, reduced }: Props) {
  const demo = useDemo(reduced);
  const ambient = useAmbient(reduced);

  const started = splash !== "on";
  const { state } = demo;
  const selected = state.action === "booking" ? (state.facility ?? null) : null;
  const canPickOnMap = state.action === "booking" && state.phase !== "booked";

  const overlay = <MapOverlay demo={demo} ambient={ambient} pulse={!reduced} ready={started} reduced={reduced} />;

  return (
    <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,640px)] lg:gap-14 lg:pt-10 lg:pb-24">
      <motion.div variants={container} initial="hidden" animate={started ? "show" : "hidden"} className="max-w-xl min-w-0">
        <motion.p variants={item} className="inline-flex items-center gap-2 text-[14px] font-medium text-ink-soft">
          <span className="h-px w-8 bg-ink" aria-hidden />
          Your society, in one place.
        </motion.p>

        <motion.h1 variants={item} className="mt-5 text-[clamp(2.5rem,5.2vw,4.6rem)] leading-[1.02] font-semibold">
          <span className="sr-only">Your society, in one place.</span>
          <span aria-hidden>
            <span className="block">Your society,</span>
            <HeadlineRotator phrases={PHRASES} reduced={reduced} paused={!started} />
          </span>
        </motion.h1>

        <motion.p variants={item} className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-ink-soft">
          Approve visitors, report repairs and book the clubhouse from one app. Residents, security, staff and the
          committee all work from the same live picture of the campus.
        </motion.p>

        <motion.div variants={item} className="mt-8 flex flex-wrap items-center gap-3">
          <RollButton href="#demo">Try the demo</RollButton>
          <RollButton href="#roles" variant="ghost">
            See the four roles
          </RollButton>
        </motion.div>

        <motion.div variants={item} className="mt-9">
          <LiveTicker reduced={reduced} paused={!started} />
        </motion.div>
      </motion.div>

      <div id="demo" className="flex min-w-0 scroll-mt-6 flex-col gap-6">
        <Stage>
          <CampusMap
            className="absolute inset-0 size-full"
            ready={started}
            reduced={reduced}
            selected={selected}
            onPick={canPickOnMap ? demo.pickFacility : undefined}
          >
            {overlay}
          </CampusMap>
          <Phone visible={started} islandRef={islandRef} islandVisible={splash === "off"} demo={demo}>
            <CampusMap className="size-full" ready={started} reduced={reduced} selected={selected}>
              {overlay}
            </CampusMap>
          </Phone>
        </Stage>
        <ActionTabs value={state.action} onChange={demo.select} />
      </div>
    </section>
  );
}
