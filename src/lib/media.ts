import type { Media } from "./site";

/** Picks the first n images of a category, preferring featured ones, without repeats. */
export function pickMedia(all: Media[], category: string, n: number, exclude: Set<string> = new Set()): Media[] {
  const pool = all.filter((m) => m.kind === "image" && m.categorySlug === category && !exclude.has(m.id));
  const ordered = [...pool.filter((m) => m.featured), ...pool.filter((m) => !m.featured)];
  const picked = ordered.slice(0, n);
  for (const m of picked) exclude.add(m.id);
  return picked;
}
