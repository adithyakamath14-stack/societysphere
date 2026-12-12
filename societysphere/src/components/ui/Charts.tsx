import { cn } from "@/lib/utils";

/**
 * Small charts drawn with plain CSS and SVG, in ink with one amber highlight.
 * Each chart also exposes its numbers as text, so it is readable without seeing it.
 */

type Bar = { label: string; value: number; target?: number; highlight?: boolean };

/** Vertical bars. `target` draws a pale bar behind (for example billed behind collected). */
export function BarChart({ data, height = 180, format = (n: number) => String(n), label }: { data: Bar[]; height?: number; format?: (n: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.target ?? 0)));
  return (
    <figure aria-label={label}>
      <div className="flex items-end gap-1.5 sm:gap-2.5" style={{ height }} role="list">
        {data.map((d) => (
          <div key={d.label} role="listitem" title={`${d.label}: ${format(d.value)}`} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
            {d.target !== undefined && <div className="absolute bottom-0 w-full rounded-t-md bg-paper-3" style={{ height: `${(d.target / max) * 100}%` }} />}
            <div className={cn("relative w-full rounded-t-md", d.highlight ? "bg-amber" : "bg-ink")} style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2.5" aria-hidden>
        {data.map((d) => (
          <span key={d.label} className="min-w-0 flex-1 truncate text-center text-[11.5px] text-ink-soft">
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">{data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}</figcaption>
    </figure>
  );
}

/** Horizontal ranked bars with the number at the end. */
export function HBars({ data, format = (n: number) => String(n), label }: { data: { label: string; value: number }[]; format?: (n: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  return (
    <ul aria-label={label} className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3 text-[13px] sm:grid-cols-[6.5rem_1fr_3rem]">
          <span className="truncate text-ink-soft">{d.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-paper-3">
            <span className={cn("block h-full rounded-full", d === top ? "bg-amber" : "bg-ink")} style={{ width: `${(d.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-medium tabular-nums">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A single line with a dot on the latest point. Labels are HTML so they stay readable at any width. */
export function LineChart({ data, height = 160, format = (n: number) => String(n), label }: { data: { label: string; value: number }[]; height?: number; format?: (n: number) => string; label: string }) {
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.15 || 1;
  const lo = min - pad;
  const hi = max + pad;
  const W = 100;
  const x = (i: number) => (data.length === 1 ? W / 2 : (i / (data.length - 1)) * W);
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const points = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const last = data[data.length - 1];
  const step = Math.ceil(data.length / 6);

  return (
    <figure aria-label={label}>
      <div className="relative mt-5" style={{ height }}>
        {[0, 50, 100].map((g) => (
          <div key={g} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${g}%` }} aria-hidden />
        ))}
        <span className="absolute top-0 left-0 -translate-y-full pb-0.5 text-[11px] text-ink-soft tabular-nums" aria-hidden>
          {format(Math.round(hi))}
        </span>
        <span className="absolute bottom-0 left-0 translate-y-full pt-0.5 text-[11px] text-ink-soft tabular-nums" aria-hidden>
          {format(Math.max(0, Math.round(lo)))}
        </span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <polyline points={points} fill="none" className="stroke-ink" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <span
          aria-hidden
          className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-amber"
          style={{ left: `${x(data.length - 1)}%`, top: `${y(last.value)}%` }}
        />
      </div>
      <div className="mt-5 flex justify-between text-[11.5px] text-ink-soft" aria-hidden>
        {data.map((d, i) => (
          // count steps back from the last point so the final label never sits next to another one
          <span key={d.label} className={cn("min-w-0", (data.length - 1 - i) % step !== 0 && "invisible")}>
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">{data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}</figcaption>
    </figure>
  );
}
