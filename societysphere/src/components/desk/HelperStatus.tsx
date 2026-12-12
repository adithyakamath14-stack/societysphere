import { Badge } from "@/components/ui/Badge";
import { clock } from "@/lib/format";
import type { DailyHelper } from "@/types/domain";
import { hoursText } from "./AttendanceDrawer";

/** Where a helper is today, in words. */
export function HelperStatus({ h }: { h: Pick<DailyHelper, "today" | "checkIn" | "checkOut" | "minutes"> }) {
  if (h.today === "inside") return <Badge tone="ink">Inside{h.checkIn ? ` since ${clock(h.checkIn)}` : ""}</Badge>;
  if (h.today === "left") return <Badge tone="neutral">Left{h.minutes ? ` · ${hoursText(h.minutes)}` : ""}</Badge>;
  return <Badge tone="outline">Not arrived yet</Badge>;
}
