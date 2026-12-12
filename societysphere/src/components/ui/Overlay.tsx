import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

type Shared = { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode };

/** Mounted only while open: traps Tab, closes on Escape, locks page scroll and gives focus back on close. */
function Panel({ onClose, title, placement, children, footer }: Omit<Shared, "open"> & { placement: "right" | "center" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const root = ref.current;
    const root_ = document.documentElement;
    const overflow = root_.style.overflow;
    root_.style.overflow = "hidden";
    // focus the first field, or the panel itself
    (root?.querySelector<HTMLElement>("input,select,textarea") ?? root)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root_.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);

  const right = placement === "right";
  return (
    <div className={cn("fixed inset-0 z-50 flex", right ? "justify-end" : "items-center justify-center p-4")}>
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-ink/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        initial={right ? { x: "100%" } : { opacity: 0, y: 16, scale: 0.98 }}
        animate={right ? { x: 0 } : { opacity: 1, y: 0, scale: 1 }}
        exit={right ? { x: "100%" } : { opacity: 0, y: 8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "relative flex max-h-full flex-col bg-paper outline-none",
          right ? "h-full w-full max-w-[26rem] border-l border-line" : "w-full max-w-lg rounded-2xl border border-line",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-[18px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-paper-2">
            <X className="size-[18px]" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </motion.div>
    </div>
  );
}

function make(placement: "right" | "center") {
  return function Overlay({ open, onClose, title, children, footer }: Shared) {
    return createPortal(
      <AnimatePresence>
        {open && (
          <Panel key="panel" onClose={onClose} title={title} placement={placement} footer={footer}>
            {children}
          </Panel>
        )}
      </AnimatePresence>,
      document.body,
    );
  };
}

/** Slide-over from the right: for looking at one record without leaving the list. */
export const Drawer = make("right");
/** Centered dialog: for short forms. */
export const Modal = make("center");

/**
 * Confirmation for anything destructive. The button names the action ("Delete notice"),
 * never "OK" or "Yes", so nobody confirms by reflex.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button onClick={onClose}>Keep it</Button>
          <Button
            variant="primary"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[15px] leading-relaxed text-ink-soft">{body}</p>
    </Modal>
  );
}
