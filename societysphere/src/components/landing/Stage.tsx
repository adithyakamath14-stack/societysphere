import type { ReactNode } from "react";
import { MAP } from "@/data/campus";
import { useFitScale } from "@/hooks/useFitScale";

/**
 * Holds the 640 x 640 design canvas and fits it to the screen. On a phone the canvas keeps its
 * real size and the sides of the map are cropped, so the demo text stays readable.
 */
export function Stage({ children }: { children: ReactNode }) {
  const { ref, scale, boxWidth, boxHeight, offsetX } = useFitScale(MAP);
  return (
    <div ref={ref} className="w-full">
      <div
        className="relative mx-auto overflow-hidden rounded-[28px] border border-line bg-paper-2"
        style={{ width: boxWidth, height: boxHeight }}
      >
        <div
          className="absolute top-0 left-0"
          style={{ width: MAP, height: MAP, transform: `translateX(${offsetX}px) scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
