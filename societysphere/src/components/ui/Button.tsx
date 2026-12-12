import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { cn } from "@/lib/utils";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "amber";
  size?: "sm" | "md";
  icon?: LucideIcon;
};

const VARIANTS = {
  primary: "bg-ink text-paper hover:bg-ink/85 border border-ink",
  secondary: "bg-paper text-ink border border-line hover:border-ink",
  ghost: "text-ink-soft hover:text-ink hover:bg-paper-2 border border-transparent",
  amber: "bg-amber text-ink border border-ink/80 hover:bg-amber/85",
} as const;

export function Button({ variant = "secondary", size = "md", icon: Icon, className, children, type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      {...rest}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]",
        VARIANTS[variant],
        className,
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden />}
      {children}
    </button>
  );
}

/** The same look as Button, for links that go to another page. */
export function LinkButton({ variant = "secondary", size = "md", icon: Icon, className, children, ...rest }: LinkProps & { variant?: keyof typeof VARIANTS; size?: "sm" | "md"; icon?: LucideIcon; children: ReactNode }) {
  return (
    <Link
      {...rest}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-colors",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]",
        VARIANTS[variant],
        className,
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden />}
      {children}
    </Link>
  );
}
