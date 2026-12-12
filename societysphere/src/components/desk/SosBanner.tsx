import { Siren } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { emergencyApi, KIND_LABEL } from "@/api/safety";
import { useStore } from "@/api/store";
import { alertsStore } from "@/api/stores";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ago } from "@/lib/format";

/** A short two-note beep. Browsers only allow sound after the person has clicked somewhere, so this fails quietly if not. */
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.18);
    });
    setTimeout(() => void ctx.close(), 900);
  } catch {
    /* no sound is fine */
  }
}

/**
 * For the guard and the office: stays on top of every page while an SOS is unanswered.
 * It is ink on paper with an amber label, so it is loud without leaving the palette.
 */
export function SosBanner({ to }: { to: string }) {
  const { toast } = useToast();
  const alerts = useStore(alertsStore);
  const open = alerts.filter((a) => a.status === "active").sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const known = useRef(open.length);

  useEffect(() => {
    if (open.length > known.current) beep();
    known.current = open.length;
  }, [open.length]);

  if (open.length === 0) return null;
  const a = open[0];
  return (
    <div role="alert" className="border-b border-ink bg-ink text-paper">
      <div className="mx-auto flex w-full max-w-[84rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-amber px-2.5 text-[12px] font-semibold text-ink">
          <Siren className="size-3.5" aria-hidden /> SOS{open.length > 1 ? ` · ${open.length}` : ""}
        </span>
        <p className="min-w-0 flex-1 text-[14.5px]">
          <span className="font-semibold">{KIND_LABEL[a.kind]}</span> at {a.flatNo || "a flat"} from {a.resident} · {ago(a.at)}
          {a.note ? <span className="text-paper/75"> · “{a.note}”</span> : null}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="amber" onClick={() => emergencyApi.acknowledge(a.id).then(() => toast("Marked as responding"))}>
            I am responding
          </Button>
          <Link to={to} className="inline-flex h-8 items-center rounded-xl border border-paper/40 px-3 text-[13px] font-medium hover:bg-paper/10">
            Open
          </Link>
        </div>
      </div>
    </div>
  );
}
