import { Bike, House, User, Wrench } from "lucide-react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { AMBIENT, pathD, pointAt, type MarkerKind, type Pt } from "@/data/campus";
import type { Demo } from "@/hooks/useDemo";

const ICONS = { visitor: User, rider: Bike, staff: Wrench, resident: House } satisfies Record<MarkerKind, typeof User>;

type MarkerProps = {
  kind: MarkerKind;
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** The marker the demo is about: amber, with a pulse ring. Everything else is plain ink. */
  active?: boolean;
  pulse?: boolean;
};

export function Marker({ kind, x, y, active = false, pulse = false }: MarkerProps) {
  const Icon = ICONS[kind];
  return (
    <motion.g style={{ x, y }}>
      {active && pulse && (
        <motion.circle
          r={12}
          fill="none"
          className="stroke-amber"
          strokeWidth={2}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={{ scale: [1, 2.3], opacity: [0.9, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <circle r={12} className={active ? "fill-amber stroke-ink" : "fill-ink stroke-paper"} strokeWidth={active ? 2 : 2.5} />
      <Icon x={-6.5} y={-6.5} width={13} height={13} strokeWidth={2.3} className={active ? "stroke-ink" : "stroke-paper"} />
    </motion.g>
  );
}

/** A marker that sits at `progress` (0 to 1) along a route. */
function RouteMarker({ pts, progress, ...rest }: Omit<MarkerProps, "x" | "y"> & { pts: Pt[]; progress: MotionValue<number> }) {
  const x = useTransform(progress, (p) => pointAt(pts, p)[0]);
  const y = useTransform(progress, (p) => pointAt(pts, p)[1]);
  return <Marker x={x} y={y} {...rest} />;
}

type OverlayProps = { demo: Demo; ambient: MotionValue<number>[]; pulse: boolean; ready: boolean; reduced: boolean };

/**
 * Everything live on the map: the dotted preview line, the solid amber route that fills as
 * someone walks it, the ambient traffic, and the marker the demo is following.
 * It is rendered twice (big map and phone map) from the same motion values, so they never disagree.
 */
export function MapOverlay({ demo, ambient, pulse, ready, reduced }: OverlayProps) {
  const { state, route, routeP } = demo;
  const liveOpacity = useTransform(routeP, (v) => (v > 0.002 ? 1 : 0));

  const finished =
    (state.action === "visitor" && state.phase === "arrived") ||
    (state.action === "repair" && (state.phase === "fixing" || state.phase === "rate" || state.phase === "done"));
  const kind: MarkerKind = state.action === "visitor" ? "visitor" : state.action === "repair" ? "staff" : "resident";
  const end = route ? route.pts[route.pts.length - 1] : null;

  return (
    // Routes and markers wait until the map has finished drawing outward, then fade in.
    <motion.g
      initial={{ opacity: 0 }}
      animate={{ opacity: ready ? 1 : 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.5, delay: ready ? 1.5 : 0 }}
    >
      {route && (
        <>
          {!finished && (
            <path
              d={pathD(route.pts)}
              fill="none"
              className="stroke-ink"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="0.1 9"
            />
          )}
          <motion.path
            d={pathD(route.pts)}
            fill="none"
            className="stroke-ink"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pathLength: routeP, opacity: liveOpacity }}
          />
          <motion.path
            d={pathD(route.pts)}
            fill="none"
            className="stroke-amber"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pathLength: routeP, opacity: liveOpacity }}
          />
          {end && <circle cx={end[0]} cy={end[1]} r={6} className="fill-paper stroke-ink" strokeWidth={2.2} />}
        </>
      )}

      {AMBIENT.map((a, i) => (
        <RouteMarker key={a.id} kind={a.kind} pts={a.pts} progress={ambient[i]} />
      ))}

      {route && <RouteMarker key={route.id} kind={kind} pts={route.pts} progress={routeP} active pulse={pulse} />}
    </motion.g>
  );
}
