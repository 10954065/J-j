import Image from "next/image";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { galleryCategories, mediaAssets } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Checkbox, Input, PageHeader, Select } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { deleteMedia, updateMedia, uploadMedia } from "./actions";

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  await requirePermission("media.manage");
  const params = await searchParams;
  const category = typeof params.c === "string" && /^[0-9a-f-]{36}$/.test(params.c) ? params.c : "";
  const categories = await db.select().from(galleryCategories).orderBy(asc(galleryCategories.sortOrder));
  const media = await db
    .select()
    .from(mediaAssets)
    .where(category ? eq(mediaAssets.categoryId, category) : undefined)
    .orderBy(asc(mediaAssets.sortOrder));
  const catOptions = [{ value: "", label: "Uncategorised" }, ...categories.map((c) => ({ value: c.id, label: c.name }))];

  return (
    <>
      <PageHeader title="Media library" description="Photographs and video used across the website. Featured images lead the homepage; a featured video becomes the homepage film (with the first featured image as its poster)." />
      <Card title="Upload" className="mb-6">
        <ActionForm action={uploadMedia} className="grid gap-3 md:grid-cols-3" resetOnSuccess>
          <label className="block text-sm md:col-span-3">
            <span className="font-medium">File</span>
            <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" required className="mt-1.5 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-4 file:py-2 file:text-ivory" />
            <span className="mt-1 block text-xs text-muted">Images up to 15 MB (use originals at least 2400 px wide). Video MP4/WebM up to 100 MB — compress the hero film to about 8–15 MB.</span>
          </label>
          <Input label="Alt text (required)" name="alt" required placeholder="What the photograph shows" />
          <Input label="Caption" name="caption" />
          <Select label="Category" name="categoryId" options={catOptions} />
          <Input label="Source / rights note" name="sourceNote" placeholder="e.g. Photographer, licence" />
          <div className="flex items-end"><Checkbox label="Featured" name="featured" /></div>
          <div className="md:col-span-3"><SubmitButton>Upload</SubmitButton></div>
        </ActionForm>
      </Card>

      <nav className="mb-4 flex flex-wrap gap-2 text-sm" aria-label="Filter by category">
        <a href="?" className={`rounded-full px-3 py-1 ${!category ? "bg-ink text-ivory" : "bg-sand"}`}>All</a>
        {categories.map((c) => (
          <a key={c.id} href={`?c=${c.id}`} className={`rounded-full px-3 py-1 ${category === c.id ? "bg-ink text-ivory" : "bg-sand"}`}>{c.name}</a>
        ))}
      </nav>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {media.map((m) => (
          <li key={m.id} className="overflow-hidden rounded-2xl bg-paper ring-1 ring-ink/10">
            <div className="relative aspect-[4/3] bg-sand">
              {m.kind === "image" ? (
                <Image src={m.url} alt={m.alt} fill sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
              ) : (
                <video src={m.url} muted playsInline controls className="h-full w-full object-cover" />
              )}
              {m.featured && <span className="absolute left-2 top-2 rounded bg-ochre px-2 py-0.5 text-xs font-semibold text-ink">Featured</span>}
            </div>
            <div className="p-4">
              <ActionForm action={updateMedia} className="space-y-2">
                <input type="hidden" name="id" value={m.id} />
                <Input label="Alt text" name="alt" defaultValue={m.alt} required />
                <Input label="Caption" name="caption" defaultValue={m.caption ?? ""} />
                <div className="grid grid-cols-2 gap-2">
                  <Select label="Category" name="categoryId" defaultValue={m.categoryId ?? ""} options={catOptions} />
                  <Input label="Order" name="sortOrder" type="number" defaultValue={m.sortOrder} />
                </div>
                <Input label="Source / rights" name="sourceNote" defaultValue={m.sourceNote ?? ""} />
                <div className="flex gap-4">
                  <Checkbox label="Featured" name="featured" defaultChecked={m.featured} />
                  <Checkbox label="In gallery" name="inGallery" defaultChecked={m.inGallery} />
                </div>
                <SubmitButton variant="secondary">Save</SubmitButton>
              </ActionForm>
              <ActionForm action={deleteMedia} confirm="Remove this file from the website?" className="mt-2">
                <input type="hidden" name="id" value={m.id} />
                <SubmitButton variant="danger">Remove</SubmitButton>
              </ActionForm>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
