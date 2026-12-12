import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string; count?: number };

/** A row of filter chips. One is always selected. */
export function Segmented<T extends string>({ options, value, onChange, label, className }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-paper-2 p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors",
              active ? "bg-ink text-paper" : "text-ink-soft hover:text-ink",
            )}
          >
            {o.label}
            {o.count !== undefined && <span className={cn("text-[12px] tabular-nums", active ? "text-paper/70" : "text-ink-soft")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
