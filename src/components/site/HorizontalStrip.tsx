"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import type { Media } from "@/lib/site";

type Props = { media: Media[]; heading: React.ReactNode };

/**
 * Desktop: vertical scroll drives a horizontal film strip (sticky section).
 * Mobile / reduced motion: a native, swipeable horizontal scroller.
 */
export function HorizontalStrip({ media, heading }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", `-${Math.max(0, (media.length - 2) * 26)}%`]);

  const frames = media.map((m, i) => (
    <figure key={m.id} className={`relative shrink-0 overflow-hidden ${i % 3 === 1 ? "aspect-[3/4] w-[68vw] md:w-[28vw]" : "aspect-[4/3] w-[82vw] md:w-[42vw]"}`}>
      <Image src={m.url} alt={m.alt} fill sizes="(min-width: 768px) 42vw, 82vw" className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-cinematic)] hover:scale-[1.04]" />
    </figure>
  ));

  return (
    <>
      <section ref={ref} className="relative hidden bg-sand text-ink md:block" style={{ height: reduce ? "auto" : `${100 + media.length * 22}vh` }}>
        <div className={reduce ? "py-24" : "sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-24"}>
          <div className="container-x mb-12">{heading}</div>
          {reduce ? (
            <div className="flex gap-6 overflow-x-auto px-[max(1rem,4vw)] pb-4" role="region" aria-label="Photographs" tabIndex={0}>
              {frames}
            </div>
          ) : (
            <motion.div className="flex items-end gap-6 pl-[max(1rem,4vw)]" style={{ x }}>
              {frames}
            </motion.div>
          )}
        </div>
      </section>
      <section className="bg-sand py-20 text-ink md:hidden">
        <div className="container-x mb-10">{heading}</div>
        <div
          className="flex snap-x snap-mandatory items-end gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none]"
          role="region"
          aria-label="Photographs — swipe or use arrow keys to scroll"
          tabIndex={0}
        >
          {media.map((m, i) => (
            <figure key={m.id} className={`relative shrink-0 snap-center overflow-hidden ${i % 3 === 1 ? "aspect-[3/4] w-[68vw]" : "aspect-[4/3] w-[84vw]"}`}>
              <Image src={m.url} alt={m.alt} fill sizes="84vw" className="object-cover" />
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
