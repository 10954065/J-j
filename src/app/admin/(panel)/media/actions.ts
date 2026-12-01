"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { bool, fail, ok, optional, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { SITE_TAG } from "@/lib/site";
import { storeMedia, UploadError } from "@/lib/storage";

export async function uploadMedia(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("media.manage");
  const file = formData.get("file");
  const alt = str(formData, "alt");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a file to upload.");
  if (alt.length < 5) return fail("Describe the image for visitors using screen readers (alt text).");
  try {
    const stored = await storeMedia(file);
    const [row] = await db
      .insert(mediaAssets)
      .values({
        kind: stored.kind,
        url: stored.url,
        width: stored.width,
        height: stored.height,
        alt,
        caption: optional(formData, "caption"),
        categoryId: optional(formData, "categoryId"),
        featured: bool(formData, "featured"),
        inGallery: stored.kind === "image",
        sourceNote: optional(formData, "sourceNote") ?? `Uploaded by ${user.name}`,
      })
      .returning({ id: mediaAssets.id });
    await audit(user, "media.upload", "media_asset", row.id, { kind: stored.kind });
    updateTag(SITE_TAG);
    return ok(stored.kind === "video" && bool(formData, "featured") ? "Video uploaded and set as the homepage film." : "Uploaded.");
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message);
    throw error;
  }
}

export async function updateMedia(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("media.manage");
  const id = str(formData, "id");
  const alt = str(formData, "alt");
  if (alt.length < 5) return fail("Alt text is required.");
  await db
    .update(mediaAssets)
    .set({
      alt,
      caption: optional(formData, "caption"),
      categoryId: optional(formData, "categoryId"),
      featured: bool(formData, "featured"),
      inGallery: bool(formData, "inGallery"),
      sortOrder: Number(str(formData, "sortOrder")) || 0,
      sourceNote: optional(formData, "sourceNote"),
    })
    .where(eq(mediaAssets.id, id));
  await audit(user, "media.update", "media_asset", id);
  updateTag(SITE_TAG);
  return ok("Saved.");
}

export async function deleteMedia(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("media.manage");
  const id = str(formData, "id");
  const [row] = await db.delete(mediaAssets).where(eq(mediaAssets.id, id)).returning({ url: mediaAssets.url });
  if (!row) return fail("Not found.");
  await audit(user, "media.delete", "media_asset", id, { url: row.url });
  updateTag(SITE_TAG);
  return ok("Removed from the website.");
}
