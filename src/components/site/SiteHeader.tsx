"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Wordmark";

const NAV_LEFT = [
  { href: "/residence", label: "The Residence" },
  { href: "/experiences", label: "Experiences" },
  { href: "/gallery", label: "Gallery" },
];
const NAV_RIGHT = [
  { href: "/location", label: "Aburi" },
  { href: "/contact", label: "Contact" },
];
const MOBILE_NAV = [...NAV_LEFT, ...NAV_RIGHT, { href: "/faq", label: "Questions" }];
const NUMERALS = ["I", "II", "III", "IV", "V", "VI"];
const EASE = [0.22, 1, 0.36, 1] as const;

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className="group relative py-2 text-[0.68rem] font-semibold uppercase tracking-[0.24em]">
      {label}
      <span
        className={`absolute inset-x-0 -bottom-0.5 h-px origin-center bg-current transition-transform duration-500 ease-[var(--ease-cinematic)] ${
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 bg-paper/95 text-ink backdrop-blur-md transition-shadow duration-500 ${
        scrolled && !open ? "shadow-[0_1px_0_rgba(28,26,23,0.1)]" : ""
      }`}
    >
      <div className="container-x relative z-10 grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-6 md:h-24">
        <div className="flex items-center">
          <button
            ref={menuButton}
            type="button"
            className="-ml-2 flex h-11 items-center gap-3 px-2 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-2.5 w-6">
              <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-300 ${open ? "top-1 -rotate-45" : "top-2.5"}`} />
            </span>
            <span aria-hidden className="hidden text-[0.65rem] font-semibold uppercase tracking-[0.24em] sm:inline">
              {open ? "Close" : "Menu"}
            </span>
          </button>
          <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
            {NAV_LEFT.map((item) => (
              <NavLink key={item.href} {...item} active={pathname.startsWith(item.href)} />
            ))}
          </nav>
        </div>

        <Link href="/" onClick={() => setOpen(false)} className="justify-self-center">
          <Wordmark />
          <span className="sr-only"> Apartments — home</span>
        </Link>

        <div className="flex items-center justify-end gap-9">
          <nav aria-label="More" className="hidden items-center gap-9 lg:flex">
            {NAV_RIGHT.map((item) => (
              <NavLink key={item.href} {...item} active={pathname.startsWith(item.href)} />
            ))}
          </nav>
          <Link href="/reserve" className="btn btn-line hidden min-h-11 px-5 sm:inline-flex">
            Reserve
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 flex flex-col bg-paper text-ink lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <nav aria-label="Mobile" className="container-x mt-28 flex flex-1 flex-col">
              {MOBILE_NAV.map((item, i) => (
                <motion.div
                  key={item.href}
                  className="border-b border-ink/10"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.05, duration: 0.6, ease: EASE }}
                >
                  <Link href={item.href} onClick={() => setOpen(false)} className="flex items-baseline gap-5 py-4">
                    <span aria-hidden className="numeral w-8 text-muted">
                      {NUMERALS[i]}.
                    </span>
                    <span className="font-display text-[2.4rem] leading-none">{item.label}</span>
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="container-x pb-10">
              <Link href="/reserve" onClick={() => setOpen(false)} className="btn btn-ink w-full">
                Reserve your stay
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
