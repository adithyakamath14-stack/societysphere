import { Navigate, useLocation } from "react-router-dom";
import { HOME, useReady, useSession, type Role } from "@/api/session";

/**
 * Keeps each dashboard for its own role. Nobody signed in goes to the sign-in page;
 * someone signed in as a resident who types /admin is sent back to their own dashboard.
 */
export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const me = useSession();
  const ready = useReady();
  const location = useLocation();
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (me.role !== role) return <Navigate to={HOME[me.role]} replace />;
  if (!ready) {
    return (
      <div role="status" className="grid min-h-dvh place-items-center bg-paper text-ink-soft">
        Loading your society...
      </div>
    );
  }
  return <>{children}</>;
}
