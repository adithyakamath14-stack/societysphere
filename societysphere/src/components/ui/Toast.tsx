import { Check, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Toast = { id: number; text: string; error?: boolean };
type Ctx = { toast: (text: string, error?: boolean) => void };

const ToastContext = createContext<Ctx>({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

let nextId = 1;

/** Short confirmation messages, announced to screen readers, gone after a few seconds. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const toast = useCallback((text: string, error = false) => {
    const id = nextId++;
    setItems((all) => [...all.slice(-2), { id, text, error }]);
    setTimeout(() => setItems((all) => all.filter((t) => t.id !== id)), error ? 6000 : 3600);
  }, []);

  // A failed api call that a page did not catch (the backend said no, or it is not running) still reaches the user.
  useEffect(() => {
    const onReject = (e: PromiseRejectionEvent) => {
      if (!(e.reason instanceof Error)) return;
      e.preventDefault();
      toast(e.reason.message, true);
    };
    window.addEventListener("unhandledrejection", onReject);
    return () => window.removeEventListener("unhandledrejection", onReject);
  }, [toast]);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22 }}
              className={cn("pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-2.5 rounded-xl px-4 py-2.5 text-[14px]", t.error ? "border border-ink bg-paper text-ink" : "bg-ink text-paper")}
            >
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-amber text-ink">
                {t.error ? <TriangleAlert className="size-3" strokeWidth={2.6} aria-hidden /> : <Check className="size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
