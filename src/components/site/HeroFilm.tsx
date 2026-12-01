"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";
import type { Media } from "@/lib/site";

const subscribeNever = () => () => undefined;
const saveDataOff = () => !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/**
 * Homepage film, layered over the poster photograph inside the hero frame. Mounts only after
 * hydration and only when motion is allowed and the visitor has not asked to save data.
 */
export function HeroFilm({ video, poster }: { video: Media; poster: string }) {
  const reduce = useReducedMotion();
  const dataOk = useSyncExternalStore(subscribeNever, saveDataOff, () => false);
  if (reduce || !dataOk) return null;
  return (
    <video className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="none" poster={video.posterUrl ?? poster} aria-hidden>
      {video.mobileUrl && <source src={video.mobileUrl} media="(max-width: 767px)" />}
      <source src={video.url} />
    </video>
  );
}
