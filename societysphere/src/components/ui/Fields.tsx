import { Search } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const CONTROL =
  "w-full rounded-xl border bg-paper px-3 text-[14px] text-ink placeholder:text-ink-soft/70 transition-colors focus:border-ink focus:outline-none";

type FieldShell = { label: string; hint?: string; error?: string; className?: string };

function Shell({ label, hint, error, id, children, className }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-[12.5px] font-medium text-ink">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-[12.5px] text-ink-soft">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Every input has a visible label. Placeholders are only for format hints. */
export function TextField({ label, hint, error, className, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error || hint ? `${id}-msg` : undefined} {...rest} className={cn(CONTROL, "h-10", error ? "border-ink" : "border-line")} />
    </Shell>
  );
}

export function TextArea({ label, hint, error, className, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} aria-invalid={Boolean(error)} aria-describedby={error || hint ? `${id}-msg` : undefined} rows={4} {...rest} className={cn(CONTROL, "resize-y py-2.5", error ? "border-ink" : "border-line")} />
    </Shell>
  );
}

export function SelectField({ label, hint, error, className, children, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <select id={id} aria-invalid={Boolean(error)} {...rest} className={cn(CONTROL, "h-10 cursor-pointer", error ? "border-ink" : "border-line")}>
        {children}
      </select>
    </Shell>
  );
}

/** A compact select for filter bars. The label is visually hidden but still read by screen readers. */
export function FilterSelect({ label, className, children, ...rest }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select aria-label={label} {...rest} className={cn(CONTROL, "h-10 w-auto min-w-0 cursor-pointer pr-8", "border-line", className)}>
      {children}
    </select>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search", label = "Search", className }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; className?: string }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(CONTROL, "h-10 border-line pl-9")}
      />
    </div>
  );
}
