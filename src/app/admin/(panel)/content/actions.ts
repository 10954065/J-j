"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { faqs, policies, siteContent } from "@/db/schema";
import { fail, ok, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { SITE_TAG } from "@/lib/site";

const MAX_FIELD = 2000;

/** Saves one copy block. Only existing field names are accepted, so the form cannot inject keys. */
export async function updateBlock(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const key = str(formData, "key");
  const [existing] = await db.select().from(siteContent).where(eq(siteContent.key, key));
  if (!existing) return fail("Unknown content block.");
  const value: Record<string, string> = {};
  for (const field of Object.keys(existing.value)) {
    const v = str(formData, `f_${field}`);
    if (v.length > MAX_FIELD) return fail(`"${field}" is too long.`);
    value[field] = v;
  }
  await db.update(siteContent).set({ value, updatedAt: new Date(), updatedBy: user.id }).where(eq(siteContent.key, key));
  await audit(user, "content.update", "site_content", key);
  updateTag(SITE_TAG);
  return ok("Saved — the website is updated.");
}

export async function saveFaq(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const id = str(formData, "id");
  const question = str(formData, "question");
  const answer = str(formData, "answer");
  if (question.length < 5 || answer.length < 5) return fail("Write a question and an answer.");
  if (question.length > 300 || answer.length > 3000) return fail("That question or answer is too long.");
  const values = { question, answer, sortOrder: Number(str(formData, "sortOrder")) || 0, active: formData.get("active") === "on" };
  if (id) await db.update(faqs).set(values).where(eq(faqs.id, id));
  else await db.insert(faqs).values(values);
  await audit(user, id ? "faq.update" : "faq.create", "faq", id || null, { question });
  updateTag(SITE_TAG);
  return ok("Question saved.");
}

export async function deleteFaq(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const id = str(formData, "id");
  await db.delete(faqs).where(eq(faqs.id, id));
  await audit(user, "faq.delete", "faq", id);
  updateTag(SITE_TAG);
  return ok("Question removed.");
}

/** Policies are versioned: every save bumps the version that new reservations record. */
export async function savePolicy(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("content.manage");
  const slug = str(formData, "slug");
  const title = str(formData, "title");
  const body = str(formData, "body");
  if (!title || body.length < 20) return fail("Add a title and the policy text.");
  if (body.length > 30_000) return fail("The policy text is too long.");
  const draft = formData.get("draft") === "on";
  const version = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  const [row] = await db.update(policies).set({ title, body, draft, version, updatedAt: new Date() }).where(eq(policies.slug, slug)).returning({ slug: policies.slug });
  if (!row) return fail("Unknown policy.");
  await audit(user, "policy.update", "policy", slug, { version, draft });
  updateTag(SITE_TAG);
  return ok(`Saved as version ${version}.`);
}
