"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { usePinProgress } from "@/components/motion/usePinProgress";
import { useRef, useState } from "react";
import { ArrowLink, ArrowUpRight, Eyebrow } from "@/components/site/Section";
import type { Media } from "@/lib/site";

export type Slide = { image: Media; eyebrow: string; title: string; meta: string; detail: string; href: string; cta: string };

const pad = (n: number) => String(n).padStart(2, "0");

/** Scroll window in which slide `index` wipes in from the right. */
function entry(index: number, count: number): [number, number] {
  const span = 1 / count;
  return [index * span - span * 0.35, index * span + span * 0.35];
}

function SlideBody({ slide, focusable }: { slide: Slide; focusable: boolean }) {
  return (
    <div className="container-x absolute inset-x-0 bottom-0 pb-32 md:pb-36">
      <p className="eyebrow text-[0.625rem] text-ivory/90">{slide.eyebrow}</p>
      <h3 className="mt-4 font-display text-[clamp(3.2rem,1.4rem+6.4vw,8.2rem)] capitalize leading-[0.95]">{slide.title}</h3>
      <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4">
        <p className="font-display text-[clamp(1.6rem,1.3rem+0.9vw,2.2rem)] leading-none">{slide.meta}</p>
        <p className="text-[0.8125rem] text-ivory/85">{slide.detail}</p>
        <Link
          href={slide.href}
          className="flex h-14 w-14 items-center justify-center rounded-full ring-1 ring-ivory/50 transition-colors hover:bg-ivory hover:text-ink"
          aria-label={`${slide.cta} — ${slide.title}`}
          tabIndex={focusable ? undefined : -1}
        >
          <ArrowUpRight className="h-5 w-5" />
        </Link>
      </div>
    </div>
  );
}

function SlideFrame({ slide, index, count, progress, active }: { slide: Slide; index: number; count: number; progress: MotionValue<number>; active: boolean }) {
  const [start, end] = entry(index, count);
  const clipPath = useTransform(progress, [start, end], ["inset(0% 0% 0% 100%)", "inset(0% 0% 0% 0%)"]);
  const scale = useTransform(progress, [start, end + 0.25], [1.12, 1]);
  return (
    <motion.article className="absolute inset-0" style={index === 0 ? undefined : { clipPath }}>
      <motion.div className="absolute inset-0" style={{ scale }}>
        <Image src={slide.image.url} alt={slide.image.alt} fill sizes="100vw" className="object-cover" />
      </motion.div>
      <div className="absolute inset-0 bg-linear-to-t from-forest/85 via-forest/20 to-forest/45" />
      <SlideBody slide={slide} focusable={active} />
    </motion.article>
  );
}

/**
 * Pinned, full-screen sequence of the house's signature spaces. Each slide wipes in from the right
 * as the visitor scrolls; arrows jump between slides; a hairline shows progress.
 */
export function CollectionSlides({ label, slides }: { label: string; slides: Slide[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const p = usePinProgress(ref);
  const bar = useTransform(p, [0, 1], [1 / slides.length, 1]);
  useMotionValueEvent(p, "change", (v) => setActive(Math.min(slides.length - 1, Math.round(v * (slides.length - 1)))));

  const goTo = (index: number) => {
    const el = ref.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    const target = el.offsetTop + travel * (index / Math.max(1, slides.length - 1));
    window.scrollTo({ top: target, behavior: "smooth" });
  };

  const header = (
    <div className="container-x absolute inset-x-0 top-0 z-10 flex items-start justify-between pt-28 md:pt-32">
      <Eyebrow numeral="02" tone="dark">
        {label}
      </Eyebrow>
      <div className="hidden sm:block">
        <ArrowLink href="/residence" tone="dark">
          All rooms
        </ArrowLink>
      </div>
    </div>
  );

  if (reduce) {
    return (
      <section data-header-tone="dark" className="bg-forest text-ivory">
        {slides.map((slide, i) => (
          <article key={slide.title} className="relative h-svh min-h-[36rem] overflow-hidden">
            <Image src={slide.image.url} alt={slide.image.alt} fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-forest/85 via-forest/20 to-forest/45" />
            {i === 0 && header}
            <SlideBody slide={slide} focusable />
          </article>
        ))}
      </section>
    );
  }

  return (
    <section ref={ref} data-header-tone="dark" className="relative bg-forest text-ivory" style={{ height: `${slides.length * 100 + 40}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        {slides.map((slide, i) => (
          <SlideFrame key={slide.title} slide={slide} index={i} count={slides.length} progress={p} active={i === active} />
        ))}
        {header}
        <div className="container-x absolute inset-x-0 bottom-0 z-10 flex items-center gap-6 pb-10">
          <p className="flex items-center gap-4 text-[0.75rem] tabular-nums">
            <span>{pad(active + 1)}</span>
            <span aria-hidden className="h-px w-8 bg-ivory/45" />
            <span className="text-ivory/65">{pad(slides.length)}</span>
          </p>
          <div aria-hidden className="relative h-px flex-1 bg-ivory/25">
            <motion.span className="absolute inset-y-0 left-0 w-full origin-left bg-ivory" style={{ scaleX: bar }} />
          </div>
          <div className="flex gap-3">
            {[
              { label: "Previous", target: active - 1, path: "M10 3 5 8l5 5M5 8h9" },
              { label: "Next", target: active + 1, path: "M6 3l5 5-5 5M11 8H2" },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => goTo(b.target)}
                disabled={b.target < 0 || b.target >= slides.length}
                aria-label={`${b.label} space`}
                className="flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-ivory/45 transition-colors hover:bg-ivory hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ivory"
              >
                <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <path d={b.path} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
