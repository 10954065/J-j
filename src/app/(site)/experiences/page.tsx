import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { ArrowLink, Eyebrow, PageIntro, SectionHeading } from "@/components/site/Section";
import { ThingsToDo } from "@/components/home/Sections";
import { AROUND_ABURI, AT_THE_HOUSE } from "@/lib/activities";
import { pickMedia } from "@/lib/media";
import { block, getAmenities, getContent, getGallery } from "@/lib/site";

export const metadata: Metadata = {
  title: "Things to do — quad biking, pool, Jacuzzi & more",
  description:
    "Quad biking, a private pool and Jacuzzi, bikes, board games, music and movie nights, two full kitchens and the Aburi Botanical Gardens nearby — things to do at Jay Jordans villa, Aburi.",
  alternates: { canonical: "/experiences" },
};

const CHAPTERS = [
  { numeral: "I", category: "pool", label: "The water", title: "The pool & Jacuzzi", body: "The pool and Jacuzzi sit in the garden beside a covered pavilion, overlooking Aburi's green surroundings. Every guest has full access throughout the stay." },
  { numeral: "II", category: "living", label: "Together", title: "Living together", body: "The second-floor living room is the heart of the house: air conditioning, a flat-screen TV, sound system, board games and a dining table for long meals." },
  { numeral: "III", category: "kitchens", label: "Kitchens", title: "Two full kitchens", body: "One kitchen on each floor, fitted with oven, microwave, toaster, kettle and blender — ideal for families, groups and longer stays." },
  { numeral: "IV", category: "exterior", label: "Outdoors", title: "Patios & grounds", body: "Glass-railed patios on the first and second floors, outdoor furniture and dining, lawns and free parking within the compound." },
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
      <PageIntro eyebrow="Experiences" title={intro.title ?? "Experiences & amenities"} body={intro.body} image={hero} />

      {chapters.map((chapter, i) => {
        const flip = i % 2 === 1;
        return (
          <section key={chapter.category} className="container-x grid items-center gap-12 py-24 md:grid-cols-12 md:py-36">
            <div className={`md:col-span-7 ${flip ? "md:order-2 md:col-start-6" : ""}`}>
              <RevealImage src={chapter.media[0].url} alt={chapter.media[0].alt} sizes="(min-width: 768px) 58vw, 100vw" parallax={5} direction={flip ? "right" : "left"} className="aspect-[4/3]" />
            </div>
            <div className={`md:col-span-4 ${flip ? "md:order-1 md:col-start-1" : "md:col-start-9"}`}>
              <Eyebrow numeral={chapter.numeral}>{chapter.label}</Eyebrow>
              <h2 className="mt-6 font-display text-title">{chapter.title}</h2>
              <Reveal delay={0.1}>
                <p className="mt-6 leading-[1.8] text-graphite">{chapter.body}</p>
              </Reveal>
              {chapter.media[1] && (
                <figure className="mt-10 w-2/3">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image src={chapter.media[1].url} alt={chapter.media[1].alt} fill sizes="25vw" className="object-cover" />
                  </div>
                </figure>
              )}
            </div>
          </section>
        );
      })}

      <ThingsToDo atHouse={AT_THE_HOUSE} around={AROUND_ABURI} numeral="V" linkToExperiences={false} />

      <section className="py-24 md:py-36">
        <div className="container-x grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionHeading numeral="VI" eyebrow="Looked after" title="Quietly taken care of." body="Practical comforts that make a stay in the hills easy." />
          </div>
          <ul className="grid self-end border-t border-ink/15 sm:grid-cols-2 md:col-span-6 md:col-start-7">
            {services.map((a, i) => (
              <Reveal as="li" key={a.id} delay={(i % 2) * 0.06} className="border-b border-ink/15 py-7 pr-6">
                <p className="font-display text-2xl">{a.name}</p>
                {a.detail && <p className="mt-2 text-sm leading-relaxed text-muted">{a.detail}</p>}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-x flex flex-col items-start gap-10 py-24 md:flex-row md:items-end md:justify-between md:py-32">
        <SectionHeading title="See every room and space." />
        <div className="flex gap-10">
          <ArrowLink href="/gallery">Gallery</ArrowLink>
          <ArrowLink href="/reserve">Reserve</ArrowLink>
        </div>
      </section>
    </>
  );
}
