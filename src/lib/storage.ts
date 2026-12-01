import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { imageSize } from "image-size";
import { env } from "@/env";

export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const MAX_IMAGE = 15 * 1024 * 1024;
const MAX_VIDEO = 100 * 1024 * 1024;

export class UploadError extends Error {}

export interface StoredFile {
  url: string;
  kind: "image" | "video";
  width: number | null;
  height: number | null;
}

/** Checks the declared type against the file's magic bytes so a renamed script cannot pass as an image. */
function sniff(bytes: Buffer): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (bytes.subarray(4, 12).toString().startsWith("ftypavif")) return "image/avif";
  if (bytes.subarray(4, 8).toString() === "ftyp") return "video/mp4";
  if (bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "video/webm";
  return null;
}

/**
 * Stores an uploaded media file: Vercel Blob in production, ./public/uploads in local development.
 * Files get random names; user-supplied names are never used in paths.
 */
export async function storeMedia(file: File): Promise<StoredFile> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniff(bytes);
  const isImage = Boolean(type && IMAGE_TYPES[type]);
  const isVideo = Boolean(type && VIDEO_TYPES[type]);
  if (!type || (!isImage && !isVideo)) throw new UploadError("Upload a JPEG, PNG, WebP or AVIF image, or an MP4/WebM video.");
  if (bytes.length > (isImage ? MAX_IMAGE : MAX_VIDEO)) throw new UploadError(isImage ? "Images must be under 15 MB." : "Videos must be under 100 MB.");

  let width: number | null = null;
  let height: number | null = null;
  if (isImage) {
    const size = imageSize(bytes);
    width = size.width ?? null;
    height = size.height ?? null;
  }
  const name = `media/${randomBytes(12).toString("hex")}.${IMAGE_TYPES[type] ?? VIDEO_TYPES[type]}`;

  if (env().BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, bytes, { access: "public", contentType: type, token: env().BLOB_READ_WRITE_TOKEN });
    return { url: blob.url, kind: isImage ? "image" : "video", width, height };
  }
  if (process.env.NODE_ENV === "production") throw new UploadError("Media storage is not configured (BLOB_READ_WRITE_TOKEN).");
  const dir = path.join(process.cwd(), "public", "uploads", "media");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(process.cwd(), "public", "uploads", name), bytes);
  return { url: `/uploads/${name}`, kind: isImage ? "image" : "video", width, height };
}
