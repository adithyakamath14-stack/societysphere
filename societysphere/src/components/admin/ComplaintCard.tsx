import { GripVertical } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/Badge";
import { ago } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Complaint, ComplaintStatus, Staff } from "@/types/domain";
import { COLUMNS, staffFor } from "./complaintHelpers";

type Props = {
  complaint: Complaint;
  staff: Staff[];
  dragging: boolean;
  onOpen: () => void;
  onStatus: (s: ComplaintStatus) => void;
  onAssign: (staffId: string) => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
};

/**
 * One complaint. The outer wrapper animates when the card moves between columns;
 * the inner box is the real draggable element (motion's own drag props would clash with native dragging).
 */
export function ComplaintCard({ complaint: c, staff, dragging, onOpen, onStatus, onAssign, onDragStart, onDragEnd }: Props) {
  const assignee = staff.find((s) => s.id === c.assigneeId);
  return (
    <motion.li layout="position" layoutId={c.id} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="list-none">
      <div
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        className={cn("rounded-xl border bg-paper p-3 transition-opacity", dragging ? "border-ink opacity-45" : "border-line hover:border-ink/60")}
      >
        <div className="flex items-start gap-1.5">
          <GripVertical className="mt-0.5 size-4 shrink-0 cursor-grab text-ink-soft" aria-hidden />
          <button type="button" onClick={onOpen} className="min-w-0 flex-1 cursor-pointer text-left">
            <span className="line-clamp-2 text-[14px] leading-snug font-medium">{c.title}</span>
            <span className="mt-1 block text-[12.5px] text-ink-soft">
              {c.id} · {c.flatNo} · {ago(c.createdAt)}
            </span>
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <Badge tone={c.priority === "high" ? "amber" : c.priority === "medium" ? "outline" : "neutral"}>{c.priority}</Badge>
          <Badge tone="neutral">{c.category}</Badge>
          {c.status === "resolved" && c.rating && <Badge tone="neutral">Rated {c.rating}/5</Badge>}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
          <select
            aria-label={`Status of ${c.id}`}
            value={c.status}
            onChange={(e) => onStatus(e.target.value as ComplaintStatus)}
            className="h-8 min-w-0 cursor-pointer rounded-lg border border-line bg-paper px-2 text-[12.5px] focus:border-ink focus:outline-none"
          >
            {COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>
          <select
            aria-label={`Assignee of ${c.id}`}
            value={c.assigneeId ?? ""}
            onChange={(e) => onAssign(e.target.value)}
            className="h-8 min-w-0 cursor-pointer rounded-lg border border-line bg-paper px-2 text-[12.5px] focus:border-ink focus:outline-none"
          >
            <option value="">{assignee ? "Unassign" : "Assign to"}</option>
            {staffFor(c.category, staff).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </motion.li>
  );
}
