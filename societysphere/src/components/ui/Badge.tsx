import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "amber" | "ink" | "outline";

const TONES: Record<Tone, string> = {
  neutral: "bg-paper-3 text-ink",
  amber: "bg-amber text-ink",
  ink: "bg-ink text-paper",
  outline: "border border-ink text-ink",
};

/**
 * Status labels use only the palette (ink, amber, paper) plus a word and an optional icon,
 * so meaning never depends on colour alone.
 */
export function Badge({ tone = "neutral", icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap", TONES[tone], className)}>
      {Icon && <Icon className="size-3.5" strokeWidth={2.2} aria-hidden />}
      {children}
    </span>
  );
}
