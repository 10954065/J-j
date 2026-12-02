"use client";

import Image from "next/image";
import { motion, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react";
import { usePinProgress } from "@/components/motion/usePinProgress";
import { useRef, useState } from "react";
import { ArrowLink, splitAccent } from "@/components/site/Section";
import type { Media } from "@/lib/site";

type Panel = { image: Media; eyebrow: string; title: string };
type Props = { days: Panel; place: Panel & { caption: string } };

const SHADE = "absolute inset-0 bg-linear-to-t from-slate/80 via-slate/15 to-slate/35";

function DaysCopy({ days }: { days: Panel }) {
  const [first, second] = splitAccent(days.title);
  return (
    <div className="container-x absolute inset-x-0 bottom-0 pb-14 md:pb-20">
      <p className="eyebrow text-[0.625rem] text-ivory/90">{days.eyebrow}</p>
      <h2 className="mt-5 font-display text-[clamp(3rem,1.3rem+5.6vw,7.4rem)] capitalize leading-[0.96]">
        {first}
        {second && <span className="block italic text-sage-light">{second}</span>}
      </h2>
    </div>
  );
}

function PlaceCopy({ place }: { place: Props["place"] }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow text-[0.625rem] text-ivory/90">{place.eyebrow}</p>
      <h2 className="mt-4 font-display text-[clamp(5rem,2rem+13vw,15rem)] leading-[0.9]">{place.title}</h2>
      <div className="mt-10">
        <ArrowLink href="/location" tone="dark">
          Discover the setting
        </ArrowLink>
      </div>
      <p aria-hidden className="absolute right-[max(1rem,2vw)] top-1/2 hidden -translate-y-1/2 text-[0.55rem] uppercase tracking-[0.25em] text-ivory/75 [writing-mode:vertical-rl] md:block">
        {place.caption}
      </p>
    </div>
  );
}

/**
 * Two full-screen moments held in place: days by the pool, then the hillside setting of Aburi,
 * cross-fading as the visitor scrolls.
 */
export function Courtyard({ days, place }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const p = usePinProgress(ref);
  const daysOpacity = useTransform(p, [0.42, 0.58], [1, 0]);
  const placeOpacity = useTransform(p, [0.45, 0.65], [0, 1]);
  const placeScale = useTransform(p, [0.45, 1], [1.1, 1]);
  const daysScale = useTransform(p, [0, 0.55], [1, 1.08]);
  // Until the second moment is visible its link must not be focusable or clickable.
  const [placeShown, setPlaceShown] = useState(false);
  useMotionValueEvent(placeOpacity, "change", (o) => setPlaceShown(o > 0.5));

  if (reduce) {
    return (
      <div data-header-tone="dark" className="bg-slate text-ivory">
        <section className="relative h-svh min-h-[36rem] overflow-hidden">
          <Image src={days.image.url} alt={days.image.alt} fill sizes="100vw" className="object-cover" />
          <div className={SHADE} />
          <DaysCopy days={days} />
        </section>
        <section className="relative h-svh min-h-[36rem] overflow-hidden">
          <Image src={place.image.url} alt={place.image.alt} fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-slate/45" />
          <PlaceCopy place={place} />
        </section>
      </div>
    );
  }

  return (
    <section ref={ref} data-header-tone="dark" className="relative h-[220svh] bg-slate text-ivory">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div className="absolute inset-0" style={{ scale: daysScale }}>
          <Image src={days.image.url} alt={days.image.alt} fill sizes="100vw" className="object-cover" />
        </motion.div>
        <div className={SHADE} />
        <motion.div className="absolute inset-0" style={{ opacity: daysOpacity }}>
          <DaysCopy days={days} />
        </motion.div>

        <motion.div className="absolute inset-0" style={{ opacity: placeOpacity }} inert={!placeShown}>
          <motion.div className="absolute inset-0" style={{ scale: placeScale }}>
            <Image src={place.image.url} alt={place.image.alt} fill sizes="100vw" className="object-cover" />
          </motion.div>
          <div className="absolute inset-0 bg-slate/45" />
          <PlaceCopy place={place} />
        </motion.div>
      </div>
    </section>
  );
}
