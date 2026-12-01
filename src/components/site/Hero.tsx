"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, useSyncExternalStore } from "react";
import type { Media } from "@/lib/site";
import { StayPlanner } from "./StayPlanner";

type Props = {
  copy: Record<string, string>;
  poster: Media;
  video: Media | null;
  maxGuests: number;
};

function splitTitle(title: string): string[] {
  const parts = title.split(/(?<=,)\s+/);
  return parts.length > 1 ? parts : [title];
}

const subscribeNever = () => () => undefined;
const saveDataOff = () => !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Video plays only when it will not hurt: motion allowed and no Save-Data. Server render shows the poster. */
function useVideoAllowed(): boolean {
  const reduce = useReducedMotion();
  const dataOk = useSyncExternalStore(subscribeNever, saveDataOff, () => false);
  return !reduce && dataOk;
}

export function Hero({ copy, poster, video, maxGuests }: Props) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const videoAllowed = useVideoAllowed();
  const lines = splitTitle(copy.title ?? "Jay Jordans Apartments");

  return (
    <section ref={ref} aria-labelledby="hero-title" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink text-ivory">
      <motion.div className="absolute inset-0 -z-10" style={{ y: mediaY }}>
        <div className="jj-settle absolute inset-0">
          <Image src={poster.url} alt={poster.alt} fill preload sizes="100vw" className="object-cover" />
          {video && videoAllowed && (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="none"
              poster={video.posterUrl ?? poster.url}
              aria-hidden
            >
              {video.mobileUrl && <source src={video.mobileUrl} media="(max-width: 767px)" />}
              <source src={video.url} />
            </video>
          )}
        </div>
        <div className="absolute inset-0 bg-linear-to-b from-ink/60 via-ink/20 to-ink/85" />
        <div className="absolute inset-0 bg-linear-to-r from-ink/75 via-ink/35 to-transparent md:via-30% md:to-60%" />
      </motion.div>

      <div className="container-x flex flex-1 flex-col justify-end pb-8 pt-28 md:pb-12">
        {/* Entrance runs in CSS so the copy paints at first render — never gated on JavaScript. */}
        <p className="jj-fade-up eyebrow text-ivory/85 [animation-delay:0.3s]">{copy.eyebrow}</p>
        <h1 id="hero-title" className="mt-5 max-w-[17ch] font-display text-[clamp(2.75rem,1.2rem+4.4vw,6rem)] leading-[0.95]">
          {lines.map((line, i) => (
            <span key={line} className="mb-[-0.22em] block overflow-hidden pb-[0.26em]">
              <span className={`jj-rise block ${i === lines.length - 1 ? "italic text-ochre/95" : ""}`} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                {line}
              </span>
            </span>
          ))}
        </h1>
        <div className="jj-lift mt-6 flex flex-col gap-6 [animation-delay:0.45s] md:flex-row md:items-end md:justify-between">
          <p className="max-w-md text-base leading-relaxed text-ivory/85 md:text-lg">{copy.body}</p>
          <Link
            href="/residence"
            className="group inline-flex items-center gap-3 self-start text-sm font-semibold tracking-wide md:self-auto"
          >
            <span className="border-b border-ivory/40 pb-1 transition-colors group-hover:border-ochre">{copy.secondaryCta ?? "Explore the residence"}</span>
            <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">→</span>
          </Link>
        </div>
        <div className="jj-lift mt-8 [animation-delay:0.6s]">
          <StayPlanner maxGuests={maxGuests} />
        </div>
      </div>

      <div aria-hidden className="pointer-events-none absolute right-[max(1rem,2vw)] top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        <span className="eyebrow text-[0.6rem] text-ivory/60 [writing-mode:vertical-rl]">Scroll</span>
        <span className="block h-14 w-px overflow-hidden bg-ivory/20">
          <span className="block h-1/2 w-px animate-[scrollcue_2.2s_var(--ease-cinematic)_infinite] bg-ivory" />
        </span>
      </div>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}
