"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

/**
 * Starting colour for unread words. Kept at ≥ 3:1 against the paper background (WCAG AA for
 * large text), so the heading is readable before it fills — the effect is emphasis, not reveal.
 */
const UNREAD = { light: "#8a857d", dark: "#8f9a90" } as const;
const READ = { light: "#1c1a17", dark: "#f6f2ea" } as const;

function Word({ word, progress, range, tone }: { word: string; progress: MotionValue<number>; range: [number, number]; tone: "light" | "dark" }) {
  const color = useTransform(progress, range, [UNREAD[tone], READ[tone]]);
  return <motion.span style={{ color }}>{word} </motion.span>;
}

/** Headline whose words darken one by one as it moves up the viewport. */
export function ScrollFill({ text, tone = "light" }: { text: string; tone?: "light" | "dark" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(/\s+/).filter(Boolean);

  if (reduce)
    return (
      <span ref={ref} className="block">
        {text}
      </span>
    );
  return (
    <span ref={ref} className="block">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <Word key={`${i}-${word}`} word={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} tone={tone} />
        ))}
      </span>
    </span>
  );
}
