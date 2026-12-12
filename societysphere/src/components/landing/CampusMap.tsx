import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { GATE, MAP, PLACES, ROADS, drawDelay, pathD, routeLength, type FacilityId, type Place } from "@/data/campus";
import { cn } from "@/lib/utils";

type Props = {
  /** False until the splash is done. Flipping to true starts the draw-outward animation. */
  ready: boolean;
  reduced: boolean;
  selected?: FacilityId | null;
  /** Makes the facilities tappable (used by the booking demo). */
  onPick?: (id: FacilityId) => void;
  /** Routes and markers, drawn on top of the map. */
  children?: ReactNode;
  className?: string;
};

/**
 * The campus as a simple site plan: ink outlines on warm paper, amber only for live things.
 * Roads start at the centre (under the phone) and grow outward; buildings pop in by distance.
 */
export function CampusMap({ ready, reduced, selected, onPick, children, className }: Props) {
  const uid = useId().replace(/:/g, "");

  const ease = [0.3, 0, 0.2, 1] as const;
  const draw = (delay: number, duration = 0.8) => (reduced ? { duration: 0 } : { duration, delay: delay + 0.15, ease });
  const pop = { initial: { opacity: 0, scale: 0.88 }, animate: ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.88 } };
  const origin = { transformBox: "fill-box", transformOrigin: "center" } as const;

  return (
    <svg viewBox={`0 0 ${MAP} ${MAP}`} className={cn("block", className)} aria-hidden focusable="false">
      <defs>
        <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" className="stroke-ink/35" strokeWidth="1.2" />
        </pattern>
        <pattern id={`${uid}-dots`} width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" className="fill-ink/40" />
        </pattern>
      </defs>

      <rect width={MAP} height={MAP} className="fill-paper-2" />

      {/* central lawn, mostly hidden behind the phone but visible in its zoomed window */}
      <motion.g {...pop} style={origin} transition={draw(drawDelay(320, 335))}>
        <circle cx="320" cy="335" r="50" className="fill-paper-3/70 stroke-ink" strokeWidth="1.5" strokeDasharray="3 5" />
        {[
          [300, 322],
          [338, 318],
          [326, 352],
          [298, 350],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="8" className="fill-paper stroke-ink" strokeWidth="1.5" />
        ))}
      </motion.g>

      {/* roads: first every dark outline, then every light fill on top, so junctions join cleanly */}
      {[
        { layer: "edge", width: 15, cls: "stroke-ink" },
        { layer: "fill", width: 12, cls: "stroke-paper" },
      ].map(({ layer, width, cls }) =>
        ROADS.map((r) => (
          <motion.path
            key={`${layer}-${r.id}`}
            d={pathD(r.pts)}
            fill="none"
            className={cls}
            strokeWidth={width}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: ready ? 1 : 0 }}
            transition={draw(drawDelay(r.pts[0][0], r.pts[0][1]), 0.35 + routeLength(r.pts) / 420)}
          />
        )),
      )}

      {PLACES.map((p) => (
        <PlaceShape
          key={p.id}
          place={p}
          uid={uid}
          ready={ready}
          selected={p.facility !== undefined && p.facility === selected}
          interactive={Boolean(onPick && p.facility)}
          onPick={() => p.facility && onPick?.(p.facility)}
          transition={draw(drawDelay(p.x + p.w / 2, p.y + p.h / 2), 0.6)}
        />
      ))}

      {/* main gate */}
      <motion.g {...pop} style={origin} transition={draw(drawDelay(GATE.x, GATE.y))}>
        <rect x="346" y="588" width="36" height="34" rx="5" className="fill-paper-3 stroke-ink" strokeWidth="1.5" />
        <path d="M306 626 H334" className="stroke-ink" strokeWidth="4" strokeLinecap="round" />
        <path d="M312 626 H334" className="stroke-amber" strokeWidth="4" strokeDasharray="5 5" />
        <circle cx="306" cy="626" r="4.5" className="fill-ink" />
        {/* two short lines so the label fits inside the phone's zoomed window */}
        <text textAnchor="end" className="fill-ink text-[11px] font-semibold">
          <tspan x="302" y="598">
            Main
          </tspan>
          <tspan x="302" y="611">
            gate
          </tspan>
        </text>
      </motion.g>

      {children}
    </svg>
  );
}

type PlaceShapeProps = {
  place: Place;
  uid: string;
  ready: boolean;
  selected: boolean;
  interactive: boolean;
  onPick: () => void;
  transition: object;
};

function PlaceShape({ place: p, uid, ready, selected, interactive, onPick, transition }: PlaceShapeProps) {
  const outline = selected ? "stroke-amber" : "stroke-ink";
  const lineWidth = selected ? 4 : 1.5;
  const common = { strokeWidth: lineWidth, className: cn(outline) };

  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.88 }}
      animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.88 }}
      style={{ transformBox: "fill-box", transformOrigin: "center", cursor: interactive ? "pointer" : "default" }}
      transition={transition}
      onClick={interactive ? onPick : undefined}
    >
      {p.kind === "tower" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="6" className={cn("fill-paper-3", outline)} strokeWidth={lineWidth} />
          {[1, 2, 3].map((k) => (
            <path key={k} d={`M${p.x + (p.w * k) / 4} ${p.y + 12} V${p.y + p.h - 12}`} className="stroke-ink/35" strokeWidth="1.5" />
          ))}
          <path d={`M${p.x + 12} ${p.y + p.h / 2} H${p.x + p.w - 12}`} className="stroke-ink/35" strokeWidth="1.5" />
        </>
      )}
      {p.kind === "clubhouse" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="8" className={cn("fill-paper", outline)} strokeWidth={lineWidth} />
          <rect x={p.x + 9} y={p.y + 9} width={p.w - 18} height={p.h - 18} rx="4" fill="none" className="stroke-ink/35" strokeWidth="1.5" />
        </>
      )}
      {p.kind === "gym" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="8" className={cn("fill-paper", outline)} strokeWidth={lineWidth} />
          <path d={`M${p.x + 26} ${p.y + p.h / 2} H${p.x + p.w - 26}`} className="stroke-ink/55" strokeWidth="3" strokeLinecap="round" />
          {[p.x + 22, p.x + p.w - 22].map((cx) => (
            <path key={cx} d={`M${cx} ${p.y + p.h / 2 - 12} V${p.y + p.h / 2 + 12}`} className="stroke-ink/55" strokeWidth="5" strokeLinecap="round" />
          ))}
        </>
      )}
      {p.kind === "pool" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="16" fill={`url(#${uid}-hatch)`} {...common} />
          <rect x={p.x + 8} y={p.y + 8} width={p.w - 16} height={p.h - 16} rx="10" className="fill-paper/60 stroke-ink/40" strokeWidth="1.5" />
        </>
      )}
      {p.kind === "garden" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="14" fill={`url(#${uid}-dots)`} {...common} />
          {[
            [p.x + 28, p.y + 28],
            [p.x + p.w - 30, p.y + 34],
            [p.x + 52, p.y + p.h - 30],
            [p.x + p.w - 24, p.y + p.h - 26],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="9" className="fill-paper stroke-ink" strokeWidth="1.5" />
          ))}
        </>
      )}
      {p.kind === "parking" && <ParkingBays place={p} />}
      {p.kind === "utility" && (
        <>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="6" className="fill-paper-3 stroke-ink" strokeWidth="1.5" />
          <path d={`M${p.x + 14} ${p.y + p.h - 14} H${p.x + p.w - 14}`} className="stroke-ink/40" strokeWidth="1.5" />
        </>
      )}
      <text
        x={p.labelAt === "inside" ? p.x + 9 : p.labelAt === "end" ? p.x + p.w : p.x}
        y={p.labelAt === "inside" ? p.y + 21 : p.y - 7}
        textAnchor={p.labelAt === "end" ? "end" : "start"}
        className="fill-ink text-[11px] font-semibold"
        style={{ pointerEvents: "none" }}
      >
        {p.label}
      </text>
    </motion.g>
  );
}

/** Parking: two rows of bays, some filled, so "free parking" looks like something real. */
function ParkingBays({ place: p }: { place: Place }) {
  const cols = 6;
  const bayW = (p.w - 16) / cols;
  const taken = new Set([0, 2, 3, 6, 9, 10]);
  return (
    <>
      <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="6" className="fill-paper-3/60 stroke-ink" strokeWidth="1.5" />
      {[0, 1].map((row) =>
        Array.from({ length: cols }, (_, c) => {
          const i = row * cols + c;
          const x = p.x + 8 + c * bayW;
          const y = p.y + 10 + row * (p.h / 2 - 2);
          return (
            <rect
              key={i}
              x={x + 2}
              y={y}
              width={bayW - 4}
              height={p.h / 2 - 16}
              rx="2"
              className={taken.has(i) ? "fill-ink/70 stroke-ink" : "fill-paper stroke-ink/50"}
              strokeWidth="1.2"
            />
          );
        }),
      )}
    </>
  );
}
