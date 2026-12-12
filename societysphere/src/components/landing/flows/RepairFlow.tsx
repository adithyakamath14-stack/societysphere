import { Wrench } from "lucide-react";
import { HoldButton } from "@/components/ui/HoldButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StarRating } from "@/components/ui/StarRating";
import type { Demo } from "@/hooks/useDemo";
import { FlowHead, Finished, Hint } from "./parts";

/** Repair: hold to report, the plumber comes and fixes it, then you rate the job. */
export function RepairFlow({ demo }: { demo: Demo }) {
  const { state } = demo;
  if (state.action !== "repair") return null;

  if (state.phase === "idle") {
    return (
      <div className="flex h-full flex-col gap-2.5">
        <FlowHead icon={Wrench} title="Leaking kitchen tap" meta="A-402 · reported by you" />
        <div className="rounded-xl border border-line bg-paper-2 px-3 py-2 text-[12px]">
          <span className="font-semibold">Suresh</span>
          <span className="text-ink-soft"> · plumber · free now</span>
        </div>
        <HoldButton label="Hold to report" onComplete={demo.reportRepair} />
        <Hint>Press and hold for one second</Hint>
      </div>
    );
  }

  if (state.phase === "moving") {
    return (
      <div className="flex h-full flex-col gap-3">
        <FlowHead icon={Wrench} title="Suresh is coming" meta="Maintenance room to Tower A" />
        <ProgressBar value={demo.routeP} label="On the way" />
      </div>
    );
  }

  if (state.phase === "fixing") {
    return (
      <div className="flex h-full flex-col gap-3">
        <FlowHead icon={Wrench} title="Fixing the tap" meta="Suresh is at A-402" />
        <ProgressBar value={demo.workP} label="Repair in progress" />
      </div>
    );
  }

  if (state.phase === "rate") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <p className="text-[14px] font-semibold">Fixed. How was Suresh's work?</p>
        <StarRating label="Rate the repair" onChange={demo.rateRepair} />
        <Hint>Tap a star</Hint>
      </div>
    );
  }

  return (
    <Finished
      title={`Thanks, rated ${state.rating} of 5`}
      meta="The complaint is closed and saved to records."
      againLabel="Run it again"
      onAgain={demo.restart}
    />
  );
}
