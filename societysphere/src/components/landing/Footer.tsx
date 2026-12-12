import { Wordmark } from "./Wordmark";

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-paper">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <Wordmark className="text-paper" />
          <p className="mt-3 text-[15px] text-paper/70">Your society, in one place.</p>
        </div>
        <p className="max-w-[40ch] text-[13px] leading-relaxed text-paper/60">
          This is a demo. Every name, number and booking on this page is sample data.
        </p>
      </div>
    </footer>
  );
}
