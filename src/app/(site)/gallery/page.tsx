import type { Metadata } from "next";
import { Gallery } from "@/components/site/Gallery";
import { PageIntro } from "@/components/site/Section";
import { getGallery } from "@/lib/site";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photographs of Jay Jordans Apartments in Aburi: architecture, pool and Jacuzzi, living spaces, kitchens, bedrooms and bathrooms.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const { categories, media } = await getGallery();
  return (
    <>
      <PageIntro eyebrow="Gallery" title="Every room, every view." body="Select any photograph to view it full screen. Use the arrow keys, or swipe on your phone, to move between images." />
      <section className="container-x pb-28">
        <Gallery categories={categories} media={media.filter((m) => m.kind === "image")} />
      </section>
    </>
  );
}
