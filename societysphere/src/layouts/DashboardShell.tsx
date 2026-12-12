import { ArrowLeft, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { logout } from "@/api/auth";
import { useSession } from "@/api/session";
import { ApiLogButton, ApiLogPanel } from "@/components/dev/ApiLog";
import { Wordmark } from "@/components/landing/Wordmark";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: number };
export type NavGroup = { heading?: string; items: NavItem[] };

type Props = { role: string; person: string; place: string; groups: NavGroup[]; /** Sits under the top bar on every page, for things that cannot wait (an emergency). */ banner?: ReactNode };

/** The frame every role's dashboard sits in: sidebar on wide screens, slide-in menu on phones. */
export function DashboardShell({ role, person, place, groups, banner }: Props) {
  const [menu, setMenu] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const live = useSession()?.mode === "live";

  // close the phone menu after navigating
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);

  const sidebar = (
    <nav aria-label={`${role} navigation`} className="flex h-full flex-col">
      <div className="px-5 pt-5 pb-4">
        <Link to="/" aria-label="SocietySphere, back to the home page">
          <Wordmark />
        </Link>
        <p className="mt-4 text-[12px] font-medium tracking-wide text-ink-soft uppercase">{role}</p>
        <p className="text-[14px] font-medium">{place}</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((g, i) => (
          <div key={g.heading ?? i} className={cn(i > 0 && "mt-5")}>
            {g.heading && <p className="px-3 pb-1.5 text-[11.5px] font-medium tracking-wide text-ink-soft uppercase">{g.heading}</p>}
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon, end, badge }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        "flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] transition-colors",
                        isActive ? "bg-ink font-medium text-paper" : "text-ink-soft hover:bg-paper-2 hover:text-ink",
                      )
                    }
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.9} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {badge ? (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1.5 text-[11.5px] font-semibold text-ink tabular-nums">
                        {badge}
                        <span className="sr-only"> need attention</span>
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
        <Link to="/" className="inline-flex items-center gap-2 text-[13.5px] text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Back to the site
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[13.5px] font-medium hover:bg-paper-2"
        >
          <LogOut className="size-4" aria-hidden /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-svh bg-paper-2/40 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* wide screens: fixed sidebar */}
      <aside className="sticky top-0 hidden h-svh border-r border-line bg-paper lg:block">{sidebar}</aside>

      {/* phones: slide-in menu */}
      <AnimatePresence>
        {menu && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div aria-hidden className="absolute inset-0 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)} />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-[17rem] max-w-[86vw] bg-paper"
            >
              <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className="absolute top-4 right-3 grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-paper-2">
                <X className="size-[18px]" aria-hidden />
              </button>
              {sidebar}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-paper-2 lg:hidden">
              <Menu className="size-5" aria-hidden />
            </button>
            <span className="text-[14px] font-medium lg:hidden">{role}</span>
          </div>
          <div className="flex items-center gap-3">
            <ApiLogButton open={logOpen} onClick={() => setLogOpen((v) => !v)} />
            <Badge tone={live ? "amber" : "outline"}>{live ? "Live data" : "Sample data"}</Badge>
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[13px] font-semibold text-paper" aria-hidden>
                {person
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <span className="text-[14px] font-medium">{person}</span>
            </div>
          </div>
        </header>
        {banner}

        <main className="mx-auto w-full max-w-[84rem] px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
        {logOpen && <ApiLogPanel onClose={() => setLogOpen(false)} />}
      </div>
    </div>
  );
}
