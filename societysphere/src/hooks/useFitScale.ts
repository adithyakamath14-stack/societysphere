import { useLayoutEffect, useRef, useState } from "react";

/**
 * The hero stage is designed at a fixed size (640 x 640). This measures the space available
 * and returns how to place it:
 *  - wide screens: scale it up or down to fit
 *  - phones: keep it at real size (so text stays readable) and crop the sides of the map
 */
export function useFitScale(designSize: number, maxScale = 1.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(designSize);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setAvailable(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = available >= designSize ? Math.min(available / designSize, maxScale) : 1;
  const boxWidth = Math.min(available, designSize * scale);
  const offsetX = (boxWidth - designSize * scale) / 2; // negative when the sides are cropped
  return { ref, scale, boxWidth, boxHeight: designSize * scale, offsetX };
}
