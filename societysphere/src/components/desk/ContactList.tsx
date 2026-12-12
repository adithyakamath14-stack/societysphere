import { Phone } from "lucide-react";
import { CONTACT_LABEL } from "@/api/safety";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Panel";
import type { EmergencyContact } from "@/types/domain";

/** Numbers to call. The row for the guard on duty is marked, because it changes through the day. */
export function ContactList({ contacts, actions }: { contacts: EmergencyContact[]; actions?: (c: EmergencyContact) => React.ReactNode }) {
  if (contacts.length === 0) return <EmptyState title="No numbers yet" text="The society office has not added any emergency numbers." />;
  return (
    <ul className="divide-y divide-line/70">
      {contacts.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{c.name}</p>
              <Badge tone={c.dynamic ? "amber" : "neutral"}>{c.dynamic ? "On duty now" : CONTACT_LABEL[c.kind]}</Badge>
            </div>
            {c.note && <p className="mt-0.5 text-[13px] text-ink-soft">{c.note}</p>}
          </div>
          <div className="flex items-center gap-2">
            <a href={`tel:${c.phone}`} aria-label={`Call ${c.name}`} className="inline-flex h-8 items-center gap-2 rounded-xl border border-line px-3 text-[13px] font-medium hover:border-ink">
              <Phone className="size-3.5" aria-hidden /> {c.phone}
            </a>
            {!c.dynamic && actions?.(c)}
          </div>
        </li>
      ))}
    </ul>
  );
}
