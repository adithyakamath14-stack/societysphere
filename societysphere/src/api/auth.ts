import { request, setUnauthorizedHandler } from "./client";
import { hydrate, stopPolling } from "./live";
import { DEMO, readyStore, sessionStore, setSession, type Me, type Role } from "./session";
import { resetToSample } from "./stores";
import { setToken } from "./token";
import { resetActivity } from "./activity";
import { clearLog } from "./log";

/** The backend has more roles than the dashboards. This maps the ones we have a dashboard for. */
const ROLE_OF: Record<string, Role> = { society_admin: "admin", resident: "resident", security: "security", guard_admin: "security", staff: "staff" };

type LoginResponse = { token: string; user: { id: string; name: string; email: string; role: string; flatNo?: string } };

/** Sign in with a real account. Throws a readable message if the backend refuses. */
export async function login(email: string, password: string): Promise<Me> {
  const res = await request<LoginResponse>("/auth/login", { method: "POST", body: { email: email.trim(), password } });
  const role = ROLE_OF[res.user.role];
  if (!role) {
    throw new Error(
      res.user.role === "super_admin"
        ? "Platform admins manage societies in the Nivora app. Sign in with a society admin account here."
        : "This account type has no dashboard here yet. Use a society admin, resident, security or staff account.",
    );
  }
  setToken(res.token);
  try {
    return await hydrate({ id: res.user.id, name: res.user.name, role, mode: "live", place: "Your society", email: res.user.email });
  } catch (e) {
    setToken(null);
    setSession(null);
    throw e;
  }
}

/** Explore with sample data. Nothing is sent to the backend. */
export function demoLogin(role: Role): Me {
  stopPolling();
  clearLog();
  setToken(null);
  resetToSample();
  resetActivity();
  setSession(DEMO[role]);
  return DEMO[role];
}

export function logout() {
  stopPolling();
  clearLog();
  setToken(null);
  setSession(null);
  resetToSample();
  resetActivity();
}

/** On page load: a saved live session needs its data fetched again. */
export async function boot() {
  const me = sessionStore.get();
  if (!me || me.mode !== "live") return;
  readyStore.set(false);
  try {
    await hydrate(me);
  } catch {
    logout();
  } finally {
    readyStore.set(true);
  }
}

// If the token stops working (expired, or the account was deactivated), go back to the sign-in page.
setUnauthorizedHandler(() => {
  logout();
  if (location.pathname !== "/login") location.assign("/login");
});
