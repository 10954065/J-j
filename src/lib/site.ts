import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  accommodationOptions,
  accommodationUnits,
  amenities,
  faqs,
  galleryCategories,
  mediaAssets,
  optionMedia,
  optionUnits,
  policies,
  pricingRules,
  properties,
  siteContent,
} from "@/db/schema";

/** All public content is cached under this tag; admin mutations call updateTag(SITE_TAG). */
export const SITE_TAG = "site";

export type Media = {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  kind: "image" | "video";
  posterUrl: string | null;
  mobileUrl: string | null;
  caption: string | null;
  featured: boolean;
  categorySlug: string | null;
};

const mediaColumns = {
  id: mediaAssets.id,
  url: mediaAssets.url,
  alt: mediaAssets.alt,
  width: mediaAssets.width,
  height: mediaAssets.height,
  kind: mediaAssets.kind,
  posterUrl: mediaAssets.posterUrl,
  mobileUrl: mediaAssets.mobileUrl,
  caption: mediaAssets.caption,
  featured: mediaAssets.featured,
  categorySlug: galleryCategories.slug,
};

export async function getProperty() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const [property] = await db.select().from(properties).limit(1);
  if (!property) throw new Error("Property has not been seeded");
  return property;
}

export async function getContent(): Promise<Record<string, Record<string, string>>> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const rows = await db.select().from(siteContent);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** Reads one copy block, tolerating missing keys so a deleted block never breaks a page. */
export function block(content: Record<string, Record<string, string>>, key: string): Record<string, string> {
  return content[key] ?? {};
}

export async function getGallery(): Promise<{ categories: { slug: string; name: string }[]; media: Media[] }> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const [categories, media] = await Promise.all([
    db.select({ slug: galleryCategories.slug, name: galleryCategories.name }).from(galleryCategories).orderBy(asc(galleryCategories.sortOrder)),
    db
      .select(mediaColumns)
      .from(mediaAssets)
      .leftJoin(galleryCategories, eq(galleryCategories.id, mediaAssets.categoryId))
      .where(eq(mediaAssets.inGallery, true))
      .orderBy(asc(galleryCategories.sortOrder), asc(mediaAssets.sortOrder)),
  ]);
  return { categories, media };
}

export async function getHeroMedia(): Promise<{ video: Media | null; images: Media[] }> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const featured = await db
    .select(mediaColumns)
    .from(mediaAssets)
    .leftJoin(galleryCategories, eq(galleryCategories.id, mediaAssets.categoryId))
    .where(eq(mediaAssets.featured, true))
    .orderBy(asc(mediaAssets.sortOrder));
  return { video: featured.find((m) => m.kind === "video") ?? null, images: featured.filter((m) => m.kind === "image") };
}

export async function getAmenities() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return db.select().from(amenities).orderBy(asc(amenities.sortOrder));
}

export async function getFaqs() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  return db.select().from(faqs).where(eq(faqs.active, true)).orderBy(asc(faqs.sortOrder));
}

export async function getPolicy(slug: string) {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const [policy] = await db.select().from(policies).where(eq(policies.slug, slug)).limit(1);
  return policy ?? null;
}

export type OptionSummary = Awaited<ReturnType<typeof getOptions>>[number];

export async function getOptions() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");
  const options = await db
    .select()
    .from(accommodationOptions)
    .where(eq(accommodationOptions.active, true))
    .orderBy(asc(accommodationOptions.sortOrder));
  if (options.length === 0) return [];
  const ids = options.map((o) => o.id);
  const [units, media, rates] = await Promise.all([
    db
      .select({ optionId: optionUnits.optionId, unit: accommodationUnits })
      .from(optionUnits)
      .innerJoin(accommodationUnits, eq(accommodationUnits.id, optionUnits.unitId))
      .where(and(inArray(optionUnits.optionId, ids), eq(accommodationUnits.active, true)))
      .orderBy(asc(accommodationUnits.sortOrder)),
    db
      .select({ optionId: optionMedia.optionId, media: mediaColumns })
      .from(optionMedia)
      .innerJoin(mediaAssets, eq(mediaAssets.id, optionMedia.mediaId))
      .leftJoin(galleryCategories, eq(galleryCategories.id, mediaAssets.categoryId))
      .where(inArray(optionMedia.optionId, ids))
      .orderBy(asc(optionMedia.sortOrder)),
    db
      .select({ optionId: pricingRules.optionId, rate: pricingRules.nightlyRate, kind: pricingRules.kind, active: pricingRules.active })
      .from(pricingRules)
      .where(inArray(pricingRules.optionId, ids)),
  ]);
  return options.map((option) => {
    const optionMediaList = media.filter((m) => m.optionId === option.id).map((m) => m.media);
    const baseRates = rates
      .filter((r) => r.optionId === option.id && r.active && r.kind !== "length_of_stay" && r.rate !== null)
      .map((r) => r.rate as number);
    return {
      ...option,
      units: units.filter((u) => u.optionId === option.id).map((u) => u.unit),
      media: optionMediaList,
      cover: optionMediaList.find((m) => m.id === option.coverMediaId) ?? optionMediaList[0] ?? null,
      /** Lowest configured nightly rate, or null when rates are not yet published. */
      fromRate: baseRates.length ? Math.min(...baseRates) : null,
    };
  });
}

export async function getOption(slug: string): Promise<OptionSummary | null> {
  const options = await getOptions();
  return options.find((o) => o.slug === slug) ?? null;
}
