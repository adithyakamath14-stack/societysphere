import {
  animate,
  motionValue,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  type AnimationPlaybackControls,
} from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AMBIENT, ROUTES, pointAt, travelSeconds, type FacilityId, type Pt } from "@/data/campus";

export type ActionId = "visitor" | "repair" | "booking";

export type DemoState =
  | { action: "visitor"; phase: "idle" | "moving" | "arrived" }
  | { action: "repair"; phase: "idle" | "moving" | "fixing" | "rate" | "done"; rating?: number }
  | { action: "booking"; phase: "pick" | "slot" | "booked"; facility?: FacilityId; slot?: number };

const initialState = (a: ActionId): DemoState =>
  a === "visitor"
    ? { action: "visitor", phase: "idle" }
    : a === "repair"
      ? { action: "repair", phase: "idle" }
      : { action: "booking", phase: "pick" };

export type Route = { id: string; pts: Pt[] };

function routeFor(s: DemoState): Route | null {
  if (s.action === "visitor") return { id: "visitor", pts: ROUTES.visitor };
  if (s.action === "repair") return { id: "repair", pts: ROUTES.repair };
  if (s.facility) return { id: `booking-${s.facility}`, pts: ROUTES.booking[s.facility] };
  return null;
}

/**
 * Everything the landing demo needs: the current step, the route progress that drives the
 * markers, and the camera focus point that the phone's zoomed map follows.
 */
export function useDemo(reduced: boolean) {
  const [state, setState] = useState<DemoState>(() => initialState("visitor"));

  /** 0 to 1 along the active route. Both maps and the progress bar read this one value. */
  const routeP = useMotionValue(0);
  /** 0 to 1 for the "fixing" step of a repair. */
  const workP = useMotionValue(0);

  // Camera: the phone window looks at (focusX, focusY) in map units, smoothed with a spring.
  const targetX = useMotionValue(320);
  const targetY = useMotionValue(600);
  const spring = reduced ? { stiffness: 1200, damping: 120 } : { stiffness: 120, damping: 22, mass: 1 };
  const focusX = useSpring(targetX, spring);
  const focusY = useSpring(targetY, spring);

  const routeKey = state.action === "booking" ? `booking-${state.facility ?? "none"}` : state.action;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const route = useMemo(() => routeFor(state), [routeKey]);

  const moving =
    (state.action === "visitor" && state.phase === "moving") ||
    (state.action === "repair" && state.phase === "moving") ||
    (state.action === "booking" && state.phase === "booked");

  const routeRef = useRef(route);
  const movingRef = useRef(moving);
  useEffect(() => {
    routeRef.current = route;
    movingRef.current = moving;
  });

  // While something is moving, the camera follows it.
  useMotionValueEvent(routeP, "change", (v) => {
    if (!movingRef.current || !routeRef.current) return;
    const [x, y] = pointAt(routeRef.current.pts, v);
    targetX.set(x);
    targetY.set(y);
  });

  // When nothing is moving, the camera rests on whatever matters for the current step.
  useEffect(() => {
    if (moving) return;
    let focus: Pt = [320, 300];
    if (route) {
      const first = route.pts[0];
      const last = route.pts[route.pts.length - 1];
      const atEnd =
        (state.action === "visitor" && state.phase === "arrived") ||
        (state.action === "repair" && state.phase !== "idle") ||
        (state.action === "booking" && state.phase === "slot");
      focus = atEnd ? last : first;
    }
    targetX.set(focus[0]);
    targetY.set(focus[1]);
  }, [moving, route, state, targetX, targetY]);

  const travel = useRef<AnimationPlaybackControls | null>(null);
  const work = useRef<AnimationPlaybackControls | null>(null);

  const stopAll = useCallback(() => {
    travel.current?.stop();
    work.current?.stop();
  }, []);
  useEffect(() => stopAll, [stopAll]);

  const walk = useCallback(
    (pts: Pt[], onDone: () => void) => {
      travel.current?.stop();
      routeP.set(0);
      travel.current = animate(routeP, 1, {
        duration: reduced ? 0.01 : travelSeconds(pts),
        ease: [0.4, 0, 0.4, 1],
        onComplete: onDone,
      });
    },
    [reduced, routeP],
  );

  /* ---- actions ---- */
  const select = useCallback(
    (a: ActionId) => {
      stopAll();
      routeP.set(0);
      workP.set(0);
      setState(initialState(a));
    },
    [routeP, stopAll, workP],
  );

  const approveVisitor = useCallback(() => {
    setState({ action: "visitor", phase: "moving" });
    walk(ROUTES.visitor, () => setState({ action: "visitor", phase: "arrived" }));
  }, [walk]);

  const reportRepair = useCallback(() => {
    setState({ action: "repair", phase: "moving" });
    walk(ROUTES.repair, () => {
      setState({ action: "repair", phase: "fixing" });
      workP.set(0);
      work.current = animate(workP, 1, {
        duration: reduced ? 0.01 : 2.4,
        ease: "linear",
        onComplete: () => setState({ action: "repair", phase: "rate" }),
      });
    });
  }, [reduced, walk, workP]);

  const rateRepair = useCallback((rating: number) => {
    setState({ action: "repair", phase: "done", rating });
  }, []);

  const pickFacility = useCallback(
    (facility: FacilityId) => {
      routeP.set(0);
      setState({ action: "booking", phase: "slot", facility });
    },
    [routeP],
  );

  const pickSlot = useCallback((slot: number) => {
    setState((s) => (s.action === "booking" ? { ...s, slot } : s));
  }, []);

  const backToFacilities = useCallback(() => {
    stopAll();
    routeP.set(0);
    setState({ action: "booking", phase: "pick" });
  }, [routeP, stopAll]);

  const book = useCallback(() => {
    if (state.action !== "booking" || !state.facility) return;
    const pts = ROUTES.booking[state.facility];
    setState({ ...state, phase: "booked" });
    walk(pts, () => {});
  }, [state, walk]);

  return {
    state,
    route,
    moving,
    routeP,
    workP,
    focusX,
    focusY,
    select,
    restart: () => select(state.action),
    approveVisitor,
    reportRepair,
    rateRepair,
    pickFacility,
    pickSlot,
    backToFacilities,
    book,
  };
}

export type Demo = ReturnType<typeof useDemo>;

/** One shared 0-to-1 progress value per ambient marker, so the big map and the phone map always agree. */
export function useAmbient(reduced: boolean) {
  const progress = useMemo(() => AMBIENT.map((a) => motionValue(a.offset)), []);

  useEffect(() => {
    if (reduced) return;
    const runs = AMBIENT.map((a, i) => {
      const o = a.offset;
      // out to the far end, all the way back, then home to the start offset, at one constant speed
      return animate(progress[i], [o, 1, 0, o], {
        duration: a.seconds,
        ease: "linear",
        times: [0, (1 - o) / 2, (1 - o) / 2 + 0.5, 1],
        repeat: Infinity,
      });
    });
    return () => runs.forEach((r) => r.stop());
  }, [progress, reduced]);

  return progress;
}
