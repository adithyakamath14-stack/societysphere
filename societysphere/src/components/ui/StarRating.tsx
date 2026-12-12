import { Star } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Props = { value?: number; onChange: (n: number) => void; label: string };

/** Five tappable stars. Hover or focus previews the rating before it is chosen. */
export function StarRating({ value = 0, onChange, label }: Props) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-1" onPointerLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5`}
          whileTap={{ scale: 0.85 }}
          onPointerEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onBlur={() => setHover(0)}
          onClick={() => onChange(n)}
          className="grid size-9 cursor-pointer place-items-center rounded-lg"
        >
          <Star
            className={cn("size-7 transition-colors", n <= shown ? "fill-amber stroke-ink" : "fill-transparent stroke-ink-soft/60")}
            strokeWidth={1.8}
          />
        </motion.button>
      ))}
    </div>
  );
}
