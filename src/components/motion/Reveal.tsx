"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li";
};

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades content up once as it enters the viewport. Reduced-motion users see it immediately. */
export function Reveal({ children, delay = 0, y = 28, className, as = "div" }: Props) {
  const Component = as === "li" ? motion.li : motion.div;
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </Component>
  );
}

const lineVariants = {
  hidden: { y: "105%" },
  show: (custom: number) => ({ y: "0%", transition: { duration: 1.1, delay: custom, ease: EASE } }),
};

/**
 * Reveals a headline line by line from behind a mask. Visibility is observed on the
 * (unclipped) wrapper — each line starts outside its mask, so it could never be observed itself.
 */
export function MaskedLines({
  lines,
  className,
  delay = 0,
  accentFrom,
  accentClass = "italic text-sage",
}: {
  lines: string[];
  className?: string;
  delay?: number;
  /** Lines from this index on are set in the accent style (the italic second line). */
  accentFrom?: number;
  accentClass?: string;
}) {
  return (
    <motion.span className={`block ${className ?? ""}`} initial="hidden" whileInView="show" viewport={{ once: true, margin: "0px 0px -8% 0px" }}>
      {lines.map((line, i) => (
        <span key={`${i}-${line}`} className="mb-[-0.18em] block overflow-hidden pb-[0.22em]">
          <motion.span className={`block ${accentFrom !== undefined && i >= accentFrom ? accentClass : ""}`} variants={lineVariants} custom={delay + i * 0.09}>
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}
