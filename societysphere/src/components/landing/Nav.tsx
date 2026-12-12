import { Link } from "react-router-dom";
import { RollButton } from "@/components/ui/RollButton";
import { Wordmark } from "./Wordmark";

const LINKS = [
  { href: "#roles", label: "Roles" },
  { href: "#features", label: "What's inside" },
];

export function Nav() {
  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <a href="#top" aria-label="SocietySphere, home">
        <Wordmark />
      </a>
      <nav aria-label="Main" className="flex items-center gap-2 sm:gap-6">
        {LINKS.map((l) => (
          <a
            key={l.href}
            href={l.href}
            className="hidden rounded-lg px-1 py-2 text-[15px] text-ink-soft transition-colors hover:text-ink sm:block"
          >
            {l.label}
          </a>
        ))}
        <Link to="/login" className="rounded-lg px-1 py-2 text-[15px] font-medium text-ink underline decoration-amber decoration-2 underline-offset-[6px] transition-colors hover:decoration-ink">
          Sign in
        </Link>
        <RollButton href="#demo" className="h-11 pl-4 text-[14px] max-sm:hidden">
          Try the demo
        </RollButton>
      </nav>
    </header>
  );
}
