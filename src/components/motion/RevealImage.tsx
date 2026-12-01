"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  /** Subtle vertical drift while scrolling past (0 disables). */
  parallax?: number;
  direction?: "up" | "left" | "right";
  preload?: boolean;
};

const EASE = [0.22, 1, 0.36, 1] as const;
const CLIP_FROM = {
  up: "inset(100% 0% 0% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};

/** Image revealed through a wiping mask, with optional parallax drift. Parent sets the aspect ratio. */
export function RevealImage({ src, alt, sizes, className = "", parallax = 0, direction = "up", preload }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`]);

  return (
    <motion.div
      ref={ref}
      className={`relative overflow-hidden bg-stone/40 ${className}`}
      initial={{ clipPath: CLIP_FROM[direction] }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 1.4, ease: EASE }}
    >
      <motion.div className="absolute inset-[-8%]" style={parallax ? { y } : undefined}>
        <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className="object-cover" />
      </motion.div>
    </motion.div>
  );
}
