"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Wordmark";

const NAV = [
  { href: "/residence", label: "The Residence" },
  { href: "/experiences", label: "Experiences" },
  { href: "/gallery", label: "Gallery" },
  { href: "/location", label: "Aburi" },
  { href: "/contact", label: "Contact" },
];

/** Routes whose first section is a full-bleed image the header floats over. */
const OVERLAY_ROUTES = new Set(["/", "/experiences", "/location"]);

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const overlay = OVERLAY_ROUTES.has(pathname) && !scrolled && !open;
  const tone = overlay || open ? "text-ivory" : "text-ink";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-500 ${
        overlay || open ? "bg-transparent" : "bg-paper/90 shadow-[0_1px_0_rgba(20,23,21,0.08)] backdrop-blur-md"
      } ${tone}`}
    >
      <div className="container-x relative z-10 flex h-18 items-center justify-between gap-6 md:h-20">
        <Link href="/" onClick={() => setOpen(false)}>
          <Wordmark />
          <span className="sr-only"> Apartments — home</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="group relative py-2 text-[0.82rem] font-medium tracking-wide"
              >
                {item.label}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-current transition-transform duration-500 ease-[var(--ease-cinematic)] ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/reserve"
            className={`hidden rounded-full px-5 py-2.5 text-[0.8rem] font-semibold tracking-wide transition-colors duration-300 sm:inline-flex ${
              overlay ? "bg-ivory text-ink hover:bg-ochre" : "bg-ink text-ivory hover:bg-forest"
            }`}
          >
            Reserve your stay
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="-mr-2 flex h-11 w-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3 w-6">
              <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </div>

      <motion.div aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-ochre" style={{ scaleX: progress }} />

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 flex flex-col bg-ink text-ivory lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav aria-label="Mobile" className="container-x mt-28 flex flex-1 flex-col gap-1">
              {[...NAV, { href: "/faq", label: "Questions" }].map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link href={item.href} onClick={() => setOpen(false)} className="block py-2 font-display text-[2.75rem] leading-tight">
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="container-x pb-10">
              <Link
                href="/reserve"
                onClick={() => setOpen(false)}
                className="flex h-14 items-center justify-center rounded-full bg-ochre text-sm font-semibold tracking-wide text-ink"
              >
                Reserve your stay
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
