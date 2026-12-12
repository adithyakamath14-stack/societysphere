import { cn } from "@/lib/utils";

/** Logo mark (a ring with one amber dot, like a small sphere in orbit) plus the name. */
export function Wordmark({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const lg = size === "lg";
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-display font-semibold tracking-tight", lg ? "text-[34px]" : "text-[21px]", className)}>
      <svg viewBox="0 0 32 32" className={lg ? "size-10" : "size-7"} aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-ink" />
        <circle cx="16" cy="16" r="8" fill="none" className="stroke-paper" strokeWidth="2.5" />
        <circle cx="22.5" cy="9.5" r="3.4" className="fill-amber" />
      </svg>
      SocietySphere
    </span>
  );
}
