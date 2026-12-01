import Link from "next/link";
import type { ReactNode } from "react";
import { MaskedLines, Reveal } from "@/components/motion/Reveal";

/** Editorial section heading: eyebrow, masked serif title and optional lede. */
export function SectionHeading({
  eyebrow,
  title,
  body,
  tone = "light",
  className = "",
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  tone?: "light" | "dark";
  className?: string;
  as?: "h1" | "h2";
}) {
  const lines = title.split(/(?<=[,.])\s+/).filter(Boolean);
  return (
    <div className={className}>
      {eyebrow && <p className={`eyebrow ${tone === "dark" ? "text-ochre" : "text-ochre-deep"}`}>{eyebrow}</p>}
      <Tag className="mt-5 font-display text-headline">
        <MaskedLines lines={lines} />
      </Tag>
      {body && (
        <Reveal delay={0.15}>
          <p className={`mt-6 max-w-xl text-[1.0625rem] leading-relaxed ${tone === "dark" ? "text-ivory/75" : "text-graphite"}`}>{body}</p>
        </Reveal>
      )}
    </div>
  );
}

export function ArrowLink({ href, children, tone = "light" }: { href: string; children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-3 text-sm font-semibold tracking-wide">
      <span className={`border-b pb-1 transition-colors ${tone === "dark" ? "border-ivory/40 group-hover:border-ochre" : "border-ink/30 group-hover:border-ochre-deep"}`}>
        {children}
      </span>
      <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}

/** Interior page masthead for pages without a full-bleed hero. */
export function PageIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <section className="container-x pb-14 pt-36 md:pb-20 md:pt-44">
      <SectionHeading as="h1" eyebrow={eyebrow} title={title} body={body} />
    </section>
  );
}
