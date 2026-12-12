import { Armchair, ChevronLeft, Dumbbell, Trees, Waves, type LucideIcon } from "lucide-react";
import { HoldButton } from "@/components/ui/HoldButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { FACILITIES, type FacilityId } from "@/data/campus";
import type { Demo } from "@/hooks/useDemo";
import { cn } from "@/lib/utils";
import { Finished, Hint } from "./parts";

const ICONS: Record<FacilityId, LucideIcon> = { clubhouse: Armchair, gym: Dumbbell, garden: Trees, pool: Waves };

const SLOTS = [
  { label: "6 am", full: false },
  { label: "7 am", full: true },
  { label: "6 pm", full: false },
  { label: "7 pm", full: false },
  { label: "8 pm", full: false },
  { label: "9 pm", full: false },
];

/** Booking: tap a facility, pick a slot, hold to book. */
export function BookingFlow({ demo }: { demo: Demo }) {
  const { state } = demo;
  if (state.action !== "booking") return null;

  if (state.phase === "pick") {
    return (
      <div className="flex h-full flex-col gap-2.5">
        <div>
          <p className="text-[14px] leading-tight font-semibold">Book a facility</p>
          <p className="text-[11.5px] text-ink-soft">Tap one to see it on the map</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FACILITIES.map((f) => {
            const Icon = ICONS[f.id];
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => demo.pickFacility(f.id)}
                className="flex h-[52px] cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper-2 px-3 text-left text-[13px] font-medium transition-colors hover:border-ink"
              >
                <Icon className="size-[18px] shrink-0" strokeWidth={2} aria-hidden />
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const facility = FACILITIES.find((f) => f.id === state.facility);
  const Icon = state.facility ? ICONS[state.facility] : Armchair;

  if (state.phase === "slot") {
    return (
      <div className="flex h-full flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={demo.backToFacilities}
            aria-label="Back to facilities"
            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-line bg-paper-2 hover:border-ink"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
          <p className="text-[14px] font-semibold">{facility?.label}</p>
          <p className="ml-auto text-[11.5px] text-ink-soft">Today</p>
        </div>
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Time slot">
          {SLOTS.map((s, i) => (
            <button
              key={s.label}
              type="button"
              role="radio"
              aria-checked={state.slot === i}
              disabled={s.full}
              onClick={() => demo.pickSlot(i)}
              className={cn(
                "h-8 cursor-pointer rounded-lg border text-[12px] font-medium transition-colors",
                s.full && "cursor-not-allowed border-line text-ink-soft/50 line-through",
                !s.full && state.slot !== i && "border-line bg-paper-2 hover:border-ink",
                state.slot === i && "border-ink bg-ink text-paper",
              )}
            >
              {s.label}
              {s.full && <span className="sr-only"> (full)</span>}
            </button>
          ))}
        </div>
        <HoldButton
          key={state.slot === undefined ? "locked" : "ready"}
          label={state.slot === undefined ? "Pick a slot first" : "Hold to book"}
          disabled={state.slot === undefined}
          onComplete={demo.book}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <Finished
        title={`${facility?.label} booked`}
        meta={`${SLOTS[state.slot ?? 0].label} today`}
        againLabel="Book another"
        onAgain={demo.backToFacilities}
      />
      <ProgressBar value={demo.routeP} label="Walking there" />
      <Hint>Sample slots. Nothing is saved.</Hint>
    </div>
  );
}
