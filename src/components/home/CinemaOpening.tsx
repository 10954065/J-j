"use client";

import Image from "next/image";
import { motion, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react";
import { usePinProgress } from "@/components/motion/usePinProgress";
import { useRef, useState, useSyncExternalStore } from "react";
import { HeroFilm } from "@/components/site/HeroFilm";
import { HEADER_TONE_EVENT } from "@/components/site/SiteHeader";
import { ArrowLink, splitAccent } from "@/components/site/Section";
import type { Media } from "@/lib/site";

type Props = { hero: Record<string, string>; intro: Record<string, string>; image: Media; video: Media | null };

const WIDE = "(min-width: 768px)";
const subscribeWide = (onChange: () => void) => {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", onChange);
  return () => q.removeEventListener("change", onChange);
};
const isWide = () => window.matchMedia(WIDE).matches;

/** The photograph starts full-bleed and settles into an arch beside the introduction. */
const FULL = "inset(0% 0% 0% 0% round 0px 0px 0px 0px)";
const ARCH_WIDE = "inset(12% 5% 9% 38% round 380px 380px 0px 0px)";
const ARCH_NARROW = "inset(47% 5% 5% 5% round 220px 220px 0px 0px)";

function HeroCopy({ hero }: { hero: Record<string, string> }) {
  const [first, second] = splitAccent(hero.title ?? "Jay Jordans Apartments");
  return (
    <>
      <p className="jj-fade-up eyebrow absolute inset-x-0 top-[22%] flex items-center justify-center gap-6 text-ivory/90 [animation-delay:0.3s]">
        <span>Aburi</span>
        <span aria-hidden className="h-px w-12 bg-ivory/60" />
        <span>Eastern Region</span>
      </p>
      <div className="flex flex-col items-center px-6 text-center">
        <p className="jj-fade-up eyebrow text-[0.625rem] text-ivory/90 [animation-delay:0.45s]">Private villa &amp; apartments in Aburi</p>
        <h1 id="hero-title" className="mt-6 font-display text-[clamp(3.2rem,0.9rem+7.6vw,8.4rem)] capitalize leading-[0.98]">
          <span className="mb-[-0.16em] block overflow-hidden pb-[0.16em]">
            <span className="jj-rise block [animation-delay:0.1s]">{first}</span>
          </span>
          {second && (
            <span className="mb-[-0.2em] block overflow-hidden pb-[0.2em]">
              <span className="jj-rise block italic [animation-delay:0.22s]">{second}</span>
            </span>
          )}
        </h1>
        <div className="jj-fade-up mt-10 [animation-delay:0.7s]">
          <ArrowLink href="/reserve" tone="dark">
            Find your dates
          </ArrowLink>
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 hidden items-center justify-between px-[clamp(1rem,5vw,4.5rem)] pb-10 text-[0.625rem] uppercase tracking-[0.2em] text-ivory/85 md:flex">
        <span className="flex items-center gap-4">
          <span className="h-px w-10 bg-ivory/60" />
          Scroll to explore
        </span>
        <span>The Akuapem ridge · Ghana</span>
        <span className="w-[8.5rem] text-right">Book direct</span>
      </div>
    </>
  );
}

function IntroCopy({ intro }: { intro: Record<string, string> }) {
  const [first, second] = splitAccent(intro.title ?? "");
  return (
    <div className="md:w-[34%]">
      <p className="eyebrow text-ink">{intro.eyebrow ?? "The house"}</p>
      <h2 className="mt-8 font-display text-[clamp(2.8rem,1.2rem+4.4vw,6.6rem)] capitalize leading-[0.98]">
        {first}
        {second && <span className="block italic text-sage">{second}</span>}
      </h2>
      <p className="eyebrow mt-8 text-[0.625rem] text-muted">A house shaped around your party.</p>
    </div>
  );
}

function Photo({ image, video }: { image: Media; video: Media | null }) {
  return (
    <div className="jj-settle absolute inset-0">
      <Image src={image.url} alt={image.alt} fill preload fetchPriority="high" sizes="100vw" className="object-cover" />
      {video && <HeroFilm video={video} poster={image.url} />}
    </div>
  );
}

/** Darkens the photograph under the headline; heavier on phones, where the headline covers the brightest wall. */
function Shade() {
  return (
    // One gradient layer (darker on phones) rather than a flat overlay, so contrast checkers treat
    // the text as sitting on the photograph instead of on the page background.
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(19_25_21/0.7),rgb(19_25_21/0.48)_60%,rgb(19_25_21/0.7))] md:bg-[radial-gradient(ellipse_at_center,rgb(19_25_21/0.55),rgb(19_25_21/0.25)_60%,rgb(19_25_21/0.55))]" />
  );
}

/** Reduced motion: the same two moments, set one after the other without pinning. */
function StaticOpening({ hero, intro, image, video }: Props) {
  return (
    <>
      <section aria-labelledby="hero-title" data-header-tone="dark" className="relative flex h-svh min-h-[36rem] items-center justify-center overflow-hidden bg-forest text-ivory">
        <Photo image={image} video={video} />
        <Shade />
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <HeroCopy hero={hero} />
        </div>
      </section>
      <section className="container-x grid gap-12 py-28 md:grid-cols-12 md:items-center">
        <div className="md:col-span-5">
          <IntroCopy intro={intro} />
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] md:col-span-6 md:col-start-7">
          <Image src={image.url} alt="" fill sizes="50vw" className="object-cover" />
        </div>
      </section>
    </>
  );
}

/**
 * Opening sequence: the house at night fills the screen under the headline; scrolling settles the
 * photograph into an arch while the introduction rises beside it. Pinned for ~1.3 screens.
 */
export function CinemaOpening(props: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
  const p = usePinProgress(ref);

  const clipPath = useTransform(p, [0.06, 0.6], [FULL, wide ? ARCH_WIDE : ARCH_NARROW]);
  const shade = useTransform(p, [0.05, 0.45], [1, 0]);
  const heroOpacity = useTransform(p, [0, 0.24], [1, 0]);
  const heroY = useTransform(p, [0, 0.24], ["0%", "-10%"]);
  // Once the headline has faded, its link must not stay focusable or clickable over the introduction.
  const [heroShown, setHeroShown] = useState(true);
  useMotionValueEvent(heroOpacity, "change", (o) => setHeroShown(o > 0.15));
  const introOpacity = useTransform(p, [0.4, 0.62], [0, 1]);
  const introY = useTransform(p, [0.4, 0.62], [48, 0]);
  useMotionValueEvent(p, "change", (v) => {
    const el = ref.current;
    const tone = v < 0.4 ? "dark" : "light";
    if (!el || el.dataset.headerTone === tone) return;
    el.dataset.headerTone = tone;
    window.dispatchEvent(new Event(HEADER_TONE_EVENT));
  });

  if (reduce) return <StaticOpening {...props} />;

  return (
    <section ref={ref} aria-labelledby="hero-title" data-header-tone="dark" className="relative h-[230svh] bg-paper">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div className="container-x absolute inset-x-0 top-0 flex h-full items-start pt-28 md:items-center md:pt-0" style={{ opacity: introOpacity, y: introY }}>
          <IntroCopy intro={props.intro} />
        </motion.div>

        <motion.div className="absolute inset-0 z-10 bg-forest" style={{ clipPath }}>
          <Photo image={props.image} video={props.video} />
          <motion.div className="absolute inset-0" style={{ opacity: shade }}>
            <Shade />
          </motion.div>
        </motion.div>

        <motion.div className="absolute inset-0 z-20 flex items-center justify-center text-ivory" style={{ opacity: heroOpacity, y: heroY }} inert={!heroShown}>
          <HeroCopy hero={props.hero} />
        </motion.div>
      </div>
    </section>
  );
}
