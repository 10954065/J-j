import type { properties } from "@/db/schema";

type Property = typeof properties.$inferSelect;

/**
 * schema.org LodgingBusiness. Deliberately omits ratings/reviews (none are collected on this
 * site) and geo coordinates (not yet verified). Serialised with `<` escaped to prevent
 * script-context injection from admin-edited fields.
 */
export function LodgingJsonLd({ property, image }: { property: Property; image: string }) {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const data = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: property.name,
    url: site,
    image: new URL(image, site).toString(),
    address: {
      "@type": "PostalAddress",
      ...(property.addressLine ? { streetAddress: property.addressLine } : {}),
      addressLocality: property.locality,
      addressRegion: property.region,
      addressCountry: "GH",
    },
    checkinTime: property.checkInTime,
    checkoutTime: property.checkOutTime,
    currenciesAccepted: property.currency,
    ...(property.phone ? { telephone: property.phone } : {}),
    ...(property.email ? { email: property.email } : {}),
    amenityFeature: ["Swimming pool", "Hot tub", "Free parking", "Wi-Fi", "Air conditioning", "Kitchen"].map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    })),
    sameAs: [property.instagramUrl].filter(Boolean),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
