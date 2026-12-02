import type { properties } from "@/db/schema";
import { AT_THE_HOUSE } from "@/lib/activities";

type Property = typeof properties.$inferSelect;

const AMENITIES = ["Swimming pool", "Hot tub", "Free parking", "Wi-Fi", "Air conditioning", "Kitchen", "24-hour security", "Bicycles", "Board games"];

/**
 * schema.org LodgingBusiness plus WebSite, so search engines can match the house to searches such
 * as "villa in Aburi" and show its name, location and amenities. Deliberately omits ratings/reviews
 * (none are collected on this site); geo coordinates appear only once they are set in the admin.
 * Serialised with `<` escaped to prevent script-context injection from admin-edited fields.
 */
export function LodgingJsonLd({ property, image, images = [], rooms }: { property: Property; image: string; images?: string[]; rooms?: number }) {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const abs = (path: string) => new URL(path, site).toString();
  const geo =
    property.latitude && property.longitude
      ? { geo: { "@type": "GeoCoordinates", latitude: Number(property.latitude), longitude: Number(property.longitude) } }
      : {};
  const mapQuery = property.latitude && property.longitude ? `${property.latitude},${property.longitude}` : property.mapQuery;

  const lodging = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${abs("/")}#lodging`,
    name: property.name,
    alternateName: ["Jay Jordans", "Jay Jordans Villa Aburi"],
    description: `A private villa and apartments in ${property.locality}, ${property.region}, Ghana, with en-suite bedrooms, a pool and Jacuzzi, quad biking, bikes, board games and two full kitchens. Booked directly with the owners' team.`,
    url: abs("/"),
    logo: abs("/icons/icon-512.png"),
    image: [image, ...images].map(abs),
    address: {
      "@type": "PostalAddress",
      ...(property.addressLine ? { streetAddress: property.addressLine } : {}),
      addressLocality: property.locality,
      addressRegion: property.region,
      addressCountry: "GH",
    },
    ...geo,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`,
    containedInPlace: { "@type": "Place", name: `${property.locality}, ${property.region}, Ghana` },
    checkinTime: property.checkInTime,
    checkoutTime: property.checkOutTime,
    currenciesAccepted: property.currency,
    ...(rooms ? { numberOfRooms: rooms } : {}),
    ...(property.phone ? { telephone: property.phone } : {}),
    ...(property.email ? { email: property.email } : {}),
    amenityFeature: AMENITIES.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })),
    keywords: ["villa in Aburi", "apartments in Aburi", "Aburi accommodation", "holiday home in Aburi", ...AT_THE_HOUSE.map((a) => a.name)].join(", "),
    sameAs: [property.instagramUrl, property.airbnbUrl].filter(Boolean),
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${abs("/")}#website`,
    name: property.name,
    alternateName: "Jay Jordans",
    url: abs("/"),
    about: { "@id": `${abs("/")}#lodging` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lodging).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, "\\u003c") }} />
    </>
  );
}
