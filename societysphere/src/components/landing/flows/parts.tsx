import type { LucideIcon } from "lucide-react";
import { Tick } from "@/components/ui/Tick";

/** Icon tile + title + one line of context. The top of every sheet step. */
export function FlowHead({ icon: Icon, title, meta }: { icon: LucideIcon; title: string; meta: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
        <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[14px] leading-tight font-semibold">{title}</p>
        <p className="truncate text-[11.5px] text-ink-soft">{meta}</p>
      </div>
    </div>
  );
}

/** Finished state: success tick, a headline, one line, and an optional "do it again" link. */
export function Finished({
  title,
  meta,
  againLabel,
  onAgain,
}: {
  title: string;
  meta: string;
  againLabel?: string;
  onAgain?: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
      <Tick />
      <div>
        <p className="text-[14px] font-semibold">{title}</p>
        <p className="text-[11.5px] text-ink-soft">{meta}</p>
      </div>
      {onAgain && (
        <button
          type="button"
          onClick={onAgain}
          className="cursor-pointer text-[12px] font-medium underline underline-offset-4 hover:text-ink-soft"
        >
          {againLabel ?? "Run it again"}
        </button>
      )}
    </div>
  );
}

export function Hint({ children }: { children: string }) {
  return <p className="text-center text-[11px] text-ink-soft">{children}</p>;
}
