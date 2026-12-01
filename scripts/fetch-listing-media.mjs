// One-off helper: downloads the property's own listing photographs (supplied by the client
// as the visual reference) into public/media/property at a web-appropriate size.
// Usage: node scripts/fetch-listing-media.mjs <manifest.json>
// The manifest is an array of { src, alt } objects captured from the listing photo tour.
// NOTE: client must confirm reuse rights and supply high-resolution originals before launch.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const MAX_WIDTH = 1920;
const outDir = path.resolve("public/media/property");

function slugFor(alt, index) {
  if (!alt) return `cover-${index + 1}`;
  return alt.toLowerCase().replace(/image\s*/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath) throw new Error("Pass the manifest path");
  const items = JSON.parse(await readFile(manifestPath, "utf8"));
  await mkdir(outDir, { recursive: true });
  const written = [];
  for (const [i, item] of items.entries()) {
    const name = `${slugFor(item.alt, i)}.jpg`;
    const res = await fetch(`${item.src}?im_w=${MAX_WIDTH}`);
    if (!res.ok) {
      console.error(`skip ${name}: HTTP ${res.status}`);
      continue;
    }
    await writeFile(path.join(outDir, name), Buffer.from(await res.arrayBuffer()));
    written.push({ file: name, alt: item.alt || "" });
  }
  await writeFile(path.join(outDir, "_manifest.json"), JSON.stringify(written, null, 2));
  console.log(`saved ${written.length} images to ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
