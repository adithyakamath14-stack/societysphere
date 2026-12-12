import { Badge } from "@/components/ui/Badge";
import type { Complaint, Visitor } from "@/types/domain";

/** Status is always a word, never colour alone. */
export function VisitorBadge({ v }: { v: Pick<Visitor, "status" | "expired"> }) {
  if (v.expired && v.status === "expected") return <Badge tone="neutral">Expired</Badge>;
  switch (v.status) {
    case "waiting":
      return <Badge tone="amber">Waiting for approval</Badge>;
    case "expected":
      return <Badge tone="outline">Approved</Badge>;
    case "inside":
      return <Badge tone="ink">Inside</Badge>;
    case "left":
      return <Badge tone="neutral">Left</Badge>;
    case "rejected":
      return <Badge tone="outline">Turned away</Badge>;
  }
}

const LABEL = { open: "Open", assigned: "Assigned", in_progress: "In progress", resolved: "Resolved" } as const;
export function ComplaintBadge({ status }: { status: Complaint["status"] }) {
  return <Badge tone={status === "resolved" ? "neutral" : status === "in_progress" ? "amber" : "outline"}>{LABEL[status]}</Badge>;
}
