import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { ArrowLink, SectionHeading } from "@/components/site/Section";
import { pickMedia } from "@/lib/media";
import { block, getAmenities, getContent, getGallery } from "@/lib/site";

export const metadata: Metadata = {
  title: "Experiences & amenities",
  description: "A private pool and Jacuzzi, patios on two floors, a living room with sound system, two full kitchens, housekeeping and 24-hour security at Jay Jordans, Aburi.",
  alternates: { canonical: "/experiences" },
};

const CHAPTERS = [
  { category: "pool", title: "The pool & Jacuzzi", body: "The pool and Jacuzzi sit in the garden beside a covered pavilion, overlooking Aburi's green surroundings. Every guest has full access throughout the stay." },
  { category: "living", title: "Living together", body: "The second-floor living room is the heart of the house: air conditioning, a flat-screen TV, sound system, board games and a dining table for long meals." },
  { category: "kitchens", title: "Two full kitchens", body: "One kitchen on each floor, fitted with oven, microwave, toaster, kettle and blender — ideal for families, groups and longer stays." },
  { category: "exterior", title: "Patios & grounds", body: "Glass-railed patios on the first and second floors, outdoor furniture and dining, lawns and free parking within the compound." },
];

export default async function ExperiencesPage() {
  const [content, gallery, amenities] = await Promise.all([getContent(), getGallery(), getAmenities()]);
  const intro = block(content, "experiences.intro");
  const used = new Set<string>();
  const hero = pickMedia(gallery.media, "pool", 1, used)[0];
  const chapters = CHAPTERS.map((c) => ({ ...c, media: pickMedia(gallery.media, c.category, 2, used) })).filter((c) => c.media.length > 0);
  const services = amenities.filter((a) => a.category === "Services" || a.category === "Safety");

  return (
    <>
      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-ink text-ivory">
        {hero && <Image src={hero.url} alt={hero.alt} fill preload sizes="100vw" className="-z-10 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 via-ink/30 to-ink/40" />
        <div className="container-x pb-16 pt-40">
          <SectionHeading as="h1" tone="dark" eyebrow="Experiences" title={intro.title ?? "Experiences & amenities"} body={intro.body} />
        </div>
      </section>

      {chapters.map((chapter, i) => (
        <section key={chapter.category} className="container-x grid items-center gap-10 py-20 md:grid-cols-12 md:py-28">
          <div className={`md:col-span-7 ${i % 2 ? "md:order-2 md:col-start-6" : ""}`}>
            <RevealImage src={chapter.media[0].url} alt={chapter.media[0].alt} sizes="(min-width: 768px) 58vw, 100vw" parallax={5} direction={i % 2 ? "right" : "left"} className="aspect-[4/3]" />
          </div>
          <div className={`md:col-span-4 ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-9"}`}>
            <p className="eyebrow text-ochre-deep">0{i + 1}</p>
            <h2 className="mt-4 font-display text-title">{chapter.title}</h2>
            <Reveal delay={0.1}>
              <p className="mt-5 leading-relaxed text-graphite">{chapter.body}</p>
            </Reveal>
            {chapter.media[1] && (
              <div className="relative mt-8 aspect-[4/3] w-2/3 overflow-hidden">
                <Image src={chapter.media[1].url} alt={chapter.media[1].alt} fill sizes="25vw" className="object-cover" />
              </div>
            )}
          </div>
        </section>
      ))}

      <section className="relative bg-forest py-24 text-ivory grain">
        <div className="container-x grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionHeading tone="dark" eyebrow="Looked after" title="Quietly taken care of." body="Practical comforts that make a stay in the hills easy." />
          </div>
          <ul className="grid gap-px self-end bg-ivory/12 sm:grid-cols-2 md:col-span-6 md:col-start-7">
            {services.map((a, i) => (
              <Reveal as="li" key={a.id} delay={(i % 2) * 0.06} className="bg-forest p-6">
                <p className="font-display text-xl">{a.name}</p>
                {a.detail && <p className="mt-1.5 text-sm text-ivory/70">{a.detail}</p>}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-x flex flex-col items-start gap-8 py-24 md:flex-row md:items-end md:justify-between">
        <SectionHeading title="See every room and space." />
        <div className="flex gap-8">
          <ArrowLink href="/gallery">Gallery</ArrowLink>
          <ArrowLink href="/reserve">Reserve</ArrowLink>
        </div>
      </section>
    </>
  );
}
