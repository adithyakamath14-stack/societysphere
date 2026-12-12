import { Siren } from "lucide-react";
import { useState } from "react";
import { emergencyApi, KIND_LABEL } from "@/api/safety";
import { useSession } from "@/api/session";
import { useStore } from "@/api/store";
import { contactsStore } from "@/api/stores";
import { ContactList } from "@/components/desk/ContactList";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { HoldButton } from "@/components/ui/HoldButton";
import { TextField } from "@/components/ui/Fields";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { useMyAlerts } from "@/hooks/useMine";
import { ago, clock, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EmergencyKind } from "@/types/domain";

const KINDS: EmergencyKind[] = ["medical", "fire", "security", "other"];

export default function Emergency() {
  const { toast } = useToast();
  const me = useSession();
  const alerts = useMyAlerts();
  const contacts = useStore(contactsStore);
  const [kind, setKind] = useState<EmergencyKind>("medical");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const current = [...alerts].filter((a) => a.status !== "resolved").sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
  const past = alerts.filter((a) => a.status === "resolved").sort((a, b) => +new Date(b.at) - +new Date(a.at));

  const send = async () => {
    setBusy(true);
    try {
      toast(await emergencyApi.raise(kind, note));
      setNote("");
    } catch (e) {
      toast(e instanceof Error ? e.message : "The alert could not be sent. Call the numbers below.", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Emergency" description="Press and hold the button to alert the gate and the society office. Call the numbers below if you can." />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Ask for help">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">What is happening?</legend>
            <div className="grid grid-cols-2 gap-2">
              {KINDS.map((k) => (
                <label key={k} className={cn("flex h-11 cursor-pointer items-center justify-center rounded-xl border text-[14px] font-medium transition-colors", kind === k ? "border-ink bg-ink text-paper" : "border-line hover:border-ink")}>
                  <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                  {KIND_LABEL[k]}
                </label>
              ))}
            </div>
          </fieldset>
          <TextField className="mt-4" label="Tell them more (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Which room, who needs help" maxLength={300} autoComplete="off" />
          <HoldButton className="mt-5 h-14 text-[15px]" label={`Hold to send SOS from ${me?.flatNo ?? "your flat"}`} holdingLabel="Keep holding to send" duration={1500} disabled={busy} onComplete={send} />
          <p className="mt-2 text-[12.5px] text-ink-soft">Holding for a moment stops it going off by accident. Pressing again within two minutes will not page everyone twice.</p>
        </Panel>

        <div className="space-y-6">
          {current && (
            <section aria-live="polite" className="rounded-2xl border border-ink bg-paper p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={current.status === "active" ? "amber" : "ink"} icon={Siren}>
                  {current.status === "active" ? "Alert sent" : "Help is coming"}
                </Badge>
                <span className="text-[13px] text-ink-soft">{ago(current.at)}</span>
              </div>
              <p className="mt-2 text-[17px] font-semibold">{KIND_LABEL[current.kind]}</p>
              <p className="mt-1 text-[14.5px] text-ink-soft">
                {current.status === "active" ? "The gate and the society office have your alert. Waiting for a guard to answer." : `${current.acknowledgedBy ?? "A guard"} has seen your alert and is on the way.`}
              </p>
              {me?.mode === "demo" && current.status === "active" && (
                <Button className="mt-3" size="sm" onClick={() => emergencyApi.simulateGuard(current.id)}>
                  Demo: a guard responds
                </Button>
              )}
            </section>
          )}

          <Panel title="Numbers to call" flush>
            <ContactList contacts={contacts} />
          </Panel>
        </div>
      </div>

      <Panel className="mt-6" title="Your earlier alerts" flush>
        {past.length === 0 ? (
          <EmptyState title="No earlier alerts" text="Alerts you send are kept here." />
        ) : (
          <ul className="divide-y divide-line/70">
            {past.map((a) => (
              <li key={a.id} className="px-5 py-3.5">
                <p className="text-[14.5px] font-medium">{KIND_LABEL[a.kind]}</p>
                <p className="text-[13px] text-ink-soft">
                  {shortDate(a.at)}, {clock(a.at)}
                  {a.resolutionNote ? ` · ${a.resolutionNote}` : " · Closed"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
