"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Media } from "@/lib/site";

type Props = { categories: { slug: string; name: string }[]; media: Media[] };

const EASE = [0.22, 1, 0.36, 1] as const;
const SWIPE_THRESHOLD = 50;

export function Gallery({ categories, media }: Props) {
  const [filter, setFilter] = useState<string>("all");
  const [index, setIndex] = useState<number | null>(null);
  const items = useMemo(() => (filter === "all" ? media : media.filter((m) => m.categorySlug === filter)), [filter, media]);

  return (
    <>
      <div role="tablist" aria-label="Gallery categories" className="flex gap-8 overflow-x-auto border-b border-ink/10 [scrollbar-width:none]">
        {[{ slug: "all", name: "All" }, ...categories].map((c) => {
          const count = c.slug === "all" ? media.length : media.filter((m) => m.categorySlug === c.slug).length;
          if (count === 0) return null;
          const selected = filter === c.slug;
          return (
            <button
              key={c.slug}
              role="tab"
              aria-selected={selected}
              type="button"
              onClick={() => setFilter(c.slug)}
              className={`-mb-px shrink-0 border-b py-4 text-[0.68rem] font-semibold uppercase tracking-[0.22em] transition-colors ${
                selected ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {c.name} <span className="ml-1 font-display text-sm normal-case tracking-normal">{count}</span>
            </button>
          );
        })}
      </div>

      <motion.ul layout className="mt-10 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {items.map((m, i) => (
          <motion.li layout key={m.id} className="break-inside-avoid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block w-full overflow-hidden bg-stone/40"
              aria-label={`Open image: ${m.alt}`}
            >
              <Image
                src={m.url}
                alt={m.alt}
                width={m.width ?? 1600}
                height={m.height ?? 1067}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition-transform duration-[1.2s] ease-[var(--ease-cinematic)] group-hover:scale-[1.035]"
              />
            </button>
          </motion.li>
        ))}
      </motion.ul>

      <AnimatePresence>{index !== null && <Lightbox items={items} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />}</AnimatePresence>
    </>
  );
}

type LightboxProps = { items: Media[]; index: number; onIndex: (i: number) => void; onClose: () => void };

function Lightbox({ items, index, onIndex, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const startX = useRef<number | null>(null);
  const [direction, setDirection] = useState(1);
  const item = items[index];

  const go = useCallback(
    (delta: number) => {
      setDirection(delta);
      onIndex((index + delta + items.length) % items.length);
    },
    [index, items.length, onIndex],
  );

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Tab" && dialog.current) {
        const focusable = dialog.current.querySelectorAll<HTMLElement>("button");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previouslyFocused?.focus();
    };
  }, [go, onClose]);

  return (
    <motion.div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-ink/97 text-ivory"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        if (Math.abs(dx) > SWIPE_THRESHOLD) go(dx < 0 ? 1 : -1);
        startX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-4 md:px-8">
        <p className="text-sm text-ivory/70" aria-live="polite">
          {index + 1} / {items.length}
        </p>
        <button ref={closeButton} type="button" onClick={onClose} className="h-11 rounded-full px-4 text-sm ring-1 ring-ivory/25 hover:bg-ivory/10">
          Close
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={item.id}
            custom={direction}
            className="absolute inset-0 px-2 md:px-20"
            initial={{ opacity: 0, x: direction * 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -80 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <Image src={item.url} alt={item.alt} fill sizes="100vw" className="select-none object-contain" draggable={false} />
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Previous image" onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ink/60 ring-1 ring-ivory/20 hover:bg-ivory/10 md:flex">
          ←
        </button>
        <button type="button" aria-label="Next image" onClick={() => go(1)} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ink/60 ring-1 ring-ivory/20 hover:bg-ivory/10 md:flex">
          →
        </button>
      </div>
      <p className="px-4 py-5 text-center text-sm text-ivory/75 md:px-8">{item.caption ?? item.alt}</p>
    </motion.div>
  );
}
