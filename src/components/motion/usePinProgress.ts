"use client";

import { useMotionValue, type MotionValue } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * 0 → 1 progress through a pinned (sticky) section: 0 when its top reaches the top of the viewport,
 * 1 when its bottom reaches the bottom. Measured from window scroll on each animation frame.
 *
 * Used instead of `useScroll({ target, offset: ["start start", "end end"] })`, whose opacity and
 * clip-path outputs can be handed to the browser's native ViewTimeline, which maps this range
 * differently (the headline came out half-faded at the very top of the page).
 */
export function usePinProgress(ref: RefObject<HTMLElement | null>): MotionValue<number> {
  const progress = useMotionValue(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const passed = -el.getBoundingClientRect().top;
      progress.set(travel > 0 ? Math.min(1, Math.max(0, passed / travel)) : 0);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref, progress]);

  return progress;
}
