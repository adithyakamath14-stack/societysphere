import { Badge } from "@/components/ui/Badge";
import type { DeliveryStatus } from "@/types/domain";

/** Status is always a word, never colour alone. */
export function DeliveryBadge({ status }: { status: DeliveryStatus }) {
  switch (status) {
    case "expected":
      return <Badge tone="outline">On its way</Badge>;
    case "arrived":
      return <Badge tone="amber">At the gate</Badge>;
    case "delivered":
      return <Badge tone="neutral">Delivered</Badge>;
    case "rejected":
      return <Badge tone="outline">Turned away</Badge>;
    case "returned":
      return <Badge tone="neutral">Returned</Badge>;
  }
}
