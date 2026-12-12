import { ArrowUpRight } from "lucide-react";
import type { AnchorHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: "ink" | "ghost";
};

/**
 * Button with a rolling label (the text slides up and a copy rolls in from below)
 * and an arrow tile that fills with amber from the bottom. Pure CSS, so it also works
 * for keyboard focus, and the roll is switched off for reduced motion.
 */
export function RollButton({ variant = "ink", className, children, ...rest }: Props) {
  const ink = variant === "ink";
  return (
    <a
      {...rest}
      className={cn(
        "group inline-flex h-12 cursor-pointer items-center gap-3 rounded-[18px] pr-1.5 pl-5 text-[15px] font-medium whitespace-nowrap transition-colors",
        ink ? "bg-ink text-paper" : "border border-ink text-ink hover:bg-paper-2",
        className,
      )}
    >
      <span className="relative block h-[1.4em] overflow-hidden leading-[1.4]">
        <span className="block transition-transform duration-300 ease-[cubic-bezier(.7,0,.2,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
          {children}
        </span>
        <span
          aria-hidden
          className="absolute top-full left-0 block transition-transform duration-300 ease-[cubic-bezier(.7,0,.2,1)] group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:hidden"
        >
          {children}
        </span>
      </span>
      <span
        className={cn(
          "relative grid size-9 place-items-center overflow-hidden rounded-[13px] transition-colors duration-300 group-hover:text-ink",
          ink ? "bg-paper text-ink" : "bg-ink text-paper",
        )}
      >
        <span
          aria-hidden
          className="absolute inset-0 origin-bottom scale-y-0 bg-amber transition-transform duration-300 ease-[cubic-bezier(.7,0,.2,1)] group-hover:scale-y-100 group-focus-visible:scale-y-100 motion-reduce:transition-none"
        />
        <ArrowUpRight className="relative size-[18px]" strokeWidth={2.2} aria-hidden />
      </span>
    </a>
  );
}
