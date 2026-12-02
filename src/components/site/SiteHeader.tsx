"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Wordmark";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/residence", label: "The Residence" },
  { href: "/experiences", label: "Experiences" },
  { href: "/gallery", label: "Gallery" },
  { href: "/location", label: "Aburi" },
];
const MENU = [...NAV, { href: "/contact", label: "Contact" }, { href: "/faq", label: "Questions" }];
const EASE = [0.22, 1, 0.36, 1] as const;
/** Routes whose first screen is photographic, so the header starts in its light-on-dark tone. */
const DARK_TOP = new Set(["/"]);

type Tone = "light" | "dark";

/** Dispatched on window by sections that change their own tone while pinned. */
export const HEADER_TONE_EVENT = "jj:header-tone";

/**
 * Reads the tone of whatever section sits under the header: sections on dark photographs mark
 * themselves with data-header-tone="dark" (and may change it while pinned).
 */
function toneUnderHeader(header: HTMLElement | null): Tone {
  const hit = document.elementsFromPoint(window.innerWidth / 2, 48).find((el) => !header?.contains(el));
  return hit?.closest("[data-header-tone]")?.getAttribute("data-header-tone") === "dark" ? "dark" : "light";
}

export function SiteHeader() {
  const pathname = usePathname();
  const [tone, setTone] = useState<Tone>(DARK_TOP.has(pathname) ? "dark" : "light");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      // Next frame: pinned sections update their tone from the same scroll event first.
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        setTone(toneUnderHeader(headerRef.current));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener(HEADER_TONE_EVENT, update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener(HEADER_TONE_EVENT, update);
    };
  }, [pathname]);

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

  const onDark = open || tone === "dark";
  // Once scrolled, the bar gets a backing in its tone so it never sits bare over headlines or copy.
  // At the top over a photograph, a soft shade keeps the light text legible on bright skies and walls.
  const backing = open
    ? "bg-transparent"
    : !scrolled
      ? onDark
        ? "bg-linear-to-b from-ink/45 to-transparent"
        : "bg-transparent"
      : onDark
        ? "bg-ink/45 backdrop-blur-md"
        : "bg-paper/90 shadow-[0_1px_0_rgba(48,59,49,0.1)] backdrop-blur-md";

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,color,box-shadow] duration-500 ${onDark ? "text-ivory" : "text-ink"} ${backing}`}
    >
      <div className="container-x relative z-10 grid h-20 grid-cols-[1fr_auto] items-center gap-6 md:h-24 lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" onClick={() => setOpen(false)} className="justify-self-start">
          <Wordmark />
          <span className="sr-only"> Apartments — home</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map((item) => {
            // "/" prefixes every path, so Home is only active on the homepage itself.
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="group relative py-2 text-[0.8125rem] tracking-[0.02em]">
                {item.label}
                <span className={`absolute inset-x-0 bottom-0 h-px origin-left bg-current transition-transform duration-500 ease-[var(--ease-cinematic)] ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center justify-end gap-8">
          <Link href="/reserve" className="hidden border-b border-current/40 pb-1 text-[0.8125rem] tracking-[0.02em] transition-colors hover:border-current sm:inline-block">
            Reserve
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="-mr-1 flex h-11 items-center gap-3 px-1"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden className="text-[0.8125rem] tracking-[0.02em]">
              {open ? "Close" : "Menu"}
            </span>
            <span aria-hidden className="relative block h-2.5 w-7">
              <span className={`absolute right-0 h-px bg-current transition-all duration-300 ${open ? "top-1 w-7 rotate-45" : "top-0 w-7"}`} />
              <span className={`absolute right-0 h-px bg-current transition-all duration-300 ${open ? "top-1 w-7 -rotate-45" : "top-2.5 w-5"}`} />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            className="fixed inset-0 flex flex-col overflow-y-auto bg-forest text-ivory"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <div className="container-x mt-28 grid flex-1 gap-14 pb-12 md:mt-36 md:grid-cols-12">
              <nav aria-label="Mobile" className="md:col-span-8">
                <ol>
                  {MENU.map((item, i) => (
                    <motion.li
                      key={item.href}
                      className="border-b border-ivory/12"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.05, duration: 0.7, ease: EASE }}
                    >
                      <Link href={item.href} onClick={() => setOpen(false)} className="group flex items-baseline gap-6 py-4 md:py-5">
                        <span aria-hidden className="numeral text-ivory/55">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="font-display text-[clamp(2.4rem,1.6rem+3vw,4.6rem)] leading-none transition-colors group-hover:text-sage-light">{item.label}</span>
                      </Link>
                    </motion.li>
                  ))}
                </ol>
              </nav>
              <div className="flex flex-col justify-end gap-8 md:col-span-3 md:col-start-10">
                <p className="font-display text-2xl italic leading-snug text-sage-light">A private house in the hills above Accra.</p>
                <Link href="/reserve" onClick={() => setOpen(false)} className="btn btn-ivory">
                  Reserve your stay
                </Link>
                <Link href="/booking/lookup" onClick={() => setOpen(false)} className="text-[0.8125rem] text-ivory/75 underline-offset-4 hover:underline">
                  Find my booking
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
