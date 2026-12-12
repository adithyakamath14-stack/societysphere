import { User } from "lucide-react";
import { HoldButton } from "@/components/ui/HoldButton";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Demo } from "@/hooks/useDemo";
import { FlowHead, Finished, Hint } from "./parts";

/** Visitor at the gate: hold to approve, then watch them walk to the flat. */
export function VisitorFlow({ demo }: { demo: Demo }) {
  const { state } = demo;
  if (state.action !== "visitor") return null;

  if (state.phase === "idle") {
    return (
      <div className="flex h-full flex-col gap-2.5">
        <FlowHead icon={User} title="Meera Sharma" meta="Guest waiting at the main gate" />
        <div className="rounded-xl border border-line bg-paper-2 px-3 py-2 text-[12px]">
          <span className="text-ink-soft">Visiting</span> <span className="font-semibold">A-402</span>
          <span className="text-ink-soft"> · Priya Nair</span>
        </div>
        <HoldButton label="Hold to approve" onComplete={demo.approveVisitor} />
        <Hint>Press and hold for one second</Hint>
      </div>
    );
  }

  if (state.phase === "moving") {
    return (
      <div className="flex h-full flex-col gap-3">
        <FlowHead icon={User} title="Meera is on the way" meta="Main gate to Tower A, flat A-402" />
        <ProgressBar value={demo.routeP} label="Walking in" />
      </div>
    );
  }

  return <Finished title="Meera reached A-402" meta="Priya was told. Entry logged at the gate." againLabel="Run it again" onAgain={demo.restart} />;
}
