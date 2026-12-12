import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelProps = { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean };

/** A bordered section. `flush` removes the padding, for tables that run edge to edge. */
export function Panel({ title, description, actions, children, className, flush }: PanelProps) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-line bg-paper", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] leading-tight font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-ink-soft">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(!flush && "px-5 pb-5", !title && !actions && !flush && "pt-5")}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-[62ch] text-[15px] text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({ label, value, hint, icon: Icon, accent }: { label: string; value: ReactNode; hint?: string; icon?: LucideIcon; accent?: boolean }) {
  return (
    <div className={cn("min-w-0 rounded-2xl border p-4", accent ? "border-ink bg-amber" : "border-line bg-paper")}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-[13px]", accent ? "text-ink" : "text-ink-soft")}>{label}</p>
        {Icon && <Icon className="size-[18px] shrink-0 text-ink" strokeWidth={1.9} aria-hidden />}
      </div>
      <p className="mt-2 font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-none font-semibold tabular-nums">{value}</p>
      {hint && <p className={cn("mt-2 text-[12.5px]", accent ? "text-ink" : "text-ink-soft")}>{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="font-display text-[18px] font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-[42ch] text-[14px] text-ink-soft">{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
