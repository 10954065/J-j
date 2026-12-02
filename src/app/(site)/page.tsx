import { CinemaOpening } from "@/components/home/CinemaOpening";
import { CollectionSlides, type Slide } from "@/components/home/CollectionSlides";
import { Courtyard } from "@/components/home/Courtyard";
import type { Metadata } from "next";
import { ContactPanel, FloorSpread, Manifesto, NightPanel, StayCards, ThingsToDo } from "@/components/home/Sections";
import { LodgingJsonLd } from "@/components/site/LodgingJsonLd";
import { AROUND_ABURI, AT_THE_HOUSE } from "@/lib/activities";
import { formatMoney } from "@/lib/booking/money";
import { pickMedia } from "@/lib/media";
import { block, getAmenities, getContent, getGallery, getHeroMedia, getOptions, getProperty, type Media } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Jay Jordans Apartments — Private Villa with Pool in Aburi, Ghana" },
  description:
    "A private villa and apartments in Aburi, Ghana: en-suite bedrooms, a pool and Jacuzzi, quad biking, board games and two kitchens in the cool hills above Accra. Book directly.",
  alternates: { canonical: "/" },
};

/** First unused photograph whose description matches, preferring one category; never repeats. */
function pickByAlt(all: Media[], pattern: RegExp, used: Set<string>, category?: string): Media | undefined {
  const pool = all.filter((m) => m.kind === "image" && !used.has(m.id) && pattern.test(m.alt));
  const found = pool.find((m) => m.categorySlug === category) ?? pool[0];
  if (found) used.add(found.id);
  return found;
}

export default async function HomePage() {
  const [content, hero, gallery, options, amenities, property] = await Promise.all([
    getContent(),
    getHeroMedia(),
    getGallery(),
    getOptions(),
    getAmenities(),
    getProperty(),
  ]);
  const option = options[0];
  const media = gallery.media;
  const used = new Set<string>();
  const pick = (category: string) => pickMedia(media, category, 1, used)[0];

  const poster = hero.images[0] ?? media[0];
  used.add(poster.id);
  const residenceImage = pick("exterior") ?? poster;
  const poolImage = pick("pool") ?? poster;
  const patioImage = pickByAlt(media, /patio|outdoor lounge/i, used) ?? pick("exterior") ?? poster;
  const daysImage = pick("pool") ?? poolImage;
  const placeImage = pickByAlt(media, /hills/i, used, "exterior") ?? pick("exterior") ?? poster;
  const nightImage = pickByAlt(media, /night/i, used, "pool") ?? poster;
  // The living-room card needs the one photograph of the living room itself, not a hallway.
  const livingImage = pickByAlt(media, /living room/i, used, "living") ?? pick("living") ?? poster;
  const groundImage = pick("bedrooms") ?? poster;
  const secondImage = pick("bedrooms") ?? livingImage;
  const bedroomImage = pick("bedrooms") ?? groundImage;
  const kitchenImage = pick("kitchens") ?? poster;

  const intro = block(content, "home.intro");
  const residence = block(content, "home.residence");
  const experiences = block(content, "home.experiences");
  const location = block(content, "home.location");
  const cta = block(content, "home.cta");

  const maxGuests = option?.maxGuests ?? 12;
  const onFloor = (pattern: RegExp) => option?.units.filter((u) => pattern.test(u.floor ?? "")).length ?? 0;
  const ground = onFloor(/ground/i);
  const second = onFloor(/second/i);

  const slides: Slide[] = [
    {
      image: residenceImage,
      eyebrow: `${property.locality} · ${property.region}`,
      title: option?.name ?? "The Residence",
      meta: option?.fromRate ? `From ${formatMoney(option.fromRate, property.currency)}` : "Rates on request",
      // The house's total, so it agrees with the per-floor counts below (rooms opened per party size is a booking detail).
      detail: `Up to ${maxGuests} guests · ${option?.units.length ?? 0} en-suite bedrooms`,
      href: option ? `/residence/${option.slug}` : "/residence",
      cta: "See the residence",
    },
    { image: poolImage, eyebrow: "The garden", title: "Pool & Jacuzzi", meta: "Private to your party", detail: "Beside the covered pavilion", href: "/experiences", cta: "See experiences" },
    { image: patioImage, eyebrow: "Outdoors", title: "The patios", meta: "On two floors", detail: "Outdoor furniture and dining", href: "/gallery", cta: "See the gallery" },
  ];

  return (
    <>
      <LodgingJsonLd property={property} image={poster.url} images={[poolImage.url, livingImage.url, bedroomImage.url]} rooms={option?.units.length} />
      <CinemaOpening hero={block(content, "home.hero")} intro={intro} image={poster} video={hero.video} />
      <Manifesto block={residence} aside={intro.body} highlights={amenities.filter((a) => a.featured).slice(0, 5).map((a) => a.name)} />
      <CollectionSlides label="The residence" slides={slides} />
      <Courtyard
        days={{ image: daysImage, eyebrow: experiences.eyebrow ?? "Days at Jay Jordans", title: experiences.title ?? "Slow mornings, long afternoons by the water." }}
        place={{ image: placeImage, eyebrow: location.title ?? "On the Akuapem ridge, above the city.", title: property.locality, caption: "The house and the hills beyond" }}
      />
      <FloorSpread
        lede="Bedrooms on the ground and second floors, a fully equipped kitchen on each, and the living room upstairs — every space yours for the length of your stay."
        floors={[
          { image: groundImage, name: "Ground floor", features: `${ground} en-suite bedrooms · kitchen`, number: "01" },
          { image: secondImage, name: "Second floor", features: `${second} en-suite bedrooms · living room · kitchen`, number: "02" },
        ]}
      />
      <NightPanel image={nightImage} />
      <StayCards
        spaces={[
          { image: bedroomImage, tag: "En-suite", where: "Ground & second floors", name: "The bedrooms", specs: "Flat-screen TV · wardrobe · room-darkening curtains" },
          { image: livingImage, tag: "Second floor", where: "Shared by your party", name: "The living room", specs: "Air conditioning · sound system · board games" },
          { image: kitchenImage, tag: "One on each floor", where: "Cook together", name: "The kitchens", specs: "Oven · microwave · toaster · kettle · blender" },
        ]}
      />
      <ThingsToDo atHouse={AT_THE_HOUSE} around={AROUND_ABURI} />
      <ContactPanel title={cta.title ?? "Your stay begins here."} body={cta.body} maxGuests={maxGuests} />
    </>
  );
}
