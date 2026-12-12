import { Building2, House, ShieldCheck, Wrench, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { demoLogin, login } from "@/api/auth";
import { HOME, ROLE_LABEL, useSession, type Role } from "@/api/session";
import { Wordmark } from "@/components/landing/Wordmark";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Fields";

const ROLES: { role: Role; icon: LucideIcon; line: string; email: string; password: string }[] = [
  { role: "admin", icon: Building2, line: "Runs the society", email: "admin1@society.com", password: "admin123" },
  { role: "resident", icon: House, line: "Lives in a flat", email: "resident1@example.com", password: "resident123" },
  { role: "security", icon: ShieldCheck, line: "At the gate", email: "security1@example.com", password: "security123" },
  { role: "staff", icon: Wrench, line: "Fixes things", email: "staff1@example.com", password: "staff123" },
];

export default function Login() {
  const me = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (me) return <Navigate to={HOME[me.role]} replace />;

  const signIn = async (e?: FormEvent, creds = { email, password }) => {
    e?.preventDefault();
    if (!creds.email.trim() || !creds.password) return setError("Enter your email and password.");
    setBusy(true);
    setError(undefined);
    try {
      const user = await login(creds.email, creds.password);
      navigate(HOME[user.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="SocietySphere, home">
          <Wordmark />
        </Link>
        <Link to="/" className="text-[14.5px] text-ink-soft hover:text-ink">
          Back to the site
        </Link>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:pt-14">
        <section aria-labelledby="signin">
          <h1 id="signin" className="text-[clamp(2rem,4vw,3rem)] leading-[1.05] font-semibold">
            Sign in to your society.
          </h1>
          <p className="mt-3 max-w-md text-[16px] leading-relaxed text-ink-soft">Use the account your committee created for you. You land on the dashboard that fits your role.</p>

          <form onSubmit={signIn} className="mt-8 max-w-md space-y-4" noValidate>
            <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && (
              <p role="alert" className="rounded-xl border border-ink bg-paper-2 px-3.5 py-2.5 text-[14px] font-medium">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" disabled={busy} className="h-11 w-full">
              {busy ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </section>

        <section aria-labelledby="try" className="space-y-8 lg:pt-2">
          <div>
            <h2 id="try" className="text-[19px] font-semibold">
              Demo accounts
            </h2>
            <p className="mt-1 text-[14.5px] text-ink-soft">Sign in to the real backend with the accounts from the seed data. One tap fills them in and signs you in.</p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {ROLES.map(({ role, icon: Icon, line, email: e, password: p }) => (
                <li key={role}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEmail(e);
                      setPassword(p);
                      void signIn(undefined, { email: e, password: p });
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 text-left transition-colors hover:border-ink disabled:opacity-60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper-2">
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-[15px] font-medium">{ROLE_LABEL[role]}</span>
                      <span className="block text-[13px] text-ink-soft">{line}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-line pt-6">
            <h2 className="text-[19px] font-semibold">No backend? Look around with sample data.</h2>
            <p className="mt-1 text-[14.5px] text-ink-soft">Nothing is saved or sent anywhere. Changes reset when you reload.</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {ROLES.map(({ role }) => (
                <Button
                  key={role}
                  onClick={() => {
                    const user = demoLogin(role);
                    navigate(HOME[user.role], { replace: true });
                  }}
                >
                  {ROLE_LABEL[role]}
                </Button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
