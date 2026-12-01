import { asc } from "drizzle-orm";
import { db } from "@/db";
import { faqs, policies, siteContent } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Checkbox, Input, PageHeader, TextArea } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { deleteFaq, saveFaq, savePolicy, updateBlock } from "./actions";

const BLOCK_LABELS: Record<string, string> = {
  "home.hero": "Homepage — hero",
  "home.intro": "Homepage — introduction",
  "home.residence": "Homepage — how a stay works",
  "home.experiences": "Homepage — experiences",
  "home.location": "Homepage — Aburi",
  "home.cta": "Homepage — reservation call to action",
  "experiences.intro": "Experiences page — introduction",
  "location.intro": "Location page — introduction",
  "location.nearby": "Location page — nearby places",
  "contact.intro": "Contact page — introduction",
};

export default async function ContentPage() {
  await requirePermission("content.manage");
  const [blocks, faqRows, policyRows] = await Promise.all([
    db.select().from(siteContent).orderBy(asc(siteContent.key)),
    db.select().from(faqs).orderBy(asc(faqs.sortOrder)),
    db.select().from(policies).orderBy(asc(policies.slug)),
  ]);

  return (
    <>
      <PageHeader title="Content & policies" description="Edit the words on the website. Changes appear immediately. Keep copy specific and accurate to the property." />

      <h2 className="mb-4 font-display text-3xl">Page copy</h2>
      <div className="grid gap-6 xl:grid-cols-2">
        {blocks.map((block) => (
          <Card key={block.key} title={BLOCK_LABELS[block.key] ?? block.key}>
            <ActionForm action={updateBlock} className="space-y-3">
              <input type="hidden" name="key" value={block.key} />
              {Object.entries(block.value).map(([field, value]) =>
                value.length > 80 || field === "body" ? (
                  <TextArea key={field} label={field} name={`f_${field}`} defaultValue={value} rows={4} />
                ) : (
                  <Input key={field} label={field} name={`f_${field}`} defaultValue={value} />
                ),
              )}
              <SubmitButton variant="secondary">Save</SubmitButton>
            </ActionForm>
          </Card>
        ))}
      </div>

      <h2 className="mb-4 mt-12 font-display text-3xl">Frequently asked questions</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {faqRows.map((f) => (
          <Card key={f.id}>
            <ActionForm action={saveFaq} className="space-y-3">
              <input type="hidden" name="id" value={f.id} />
              <Input label="Question" name="question" defaultValue={f.question} />
              <TextArea label="Answer" name="answer" defaultValue={f.answer} rows={3} />
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-24"><Input label="Order" name="sortOrder" type="number" defaultValue={f.sortOrder} /></div>
                <Checkbox label="Published" name="active" defaultChecked={f.active} />
              </div>
              <SubmitButton variant="secondary">Save</SubmitButton>
            </ActionForm>
            <ActionForm action={deleteFaq} confirm="Delete this question?" className="mt-2">
              <input type="hidden" name="id" value={f.id} />
              <SubmitButton variant="danger">Delete</SubmitButton>
            </ActionForm>
          </Card>
        ))}
        <Card title="Add a question">
          <ActionForm action={saveFaq} className="space-y-3" resetOnSuccess>
            <Input label="Question" name="question" />
            <TextArea label="Answer" name="answer" rows={3} />
            <input type="hidden" name="sortOrder" value={faqRows.length} />
            <Checkbox label="Published" name="active" defaultChecked />
            <SubmitButton>Add question</SubmitButton>
          </ActionForm>
        </Card>
      </div>

      <h2 className="mb-4 mt-12 font-display text-3xl">Policies</h2>
      <p className="mb-4 max-w-3xl text-sm text-graphite">
        Each save creates a new version. Every reservation records the version the guest accepted. Use <code>## Heading</code>, <code>- bullet</code> and <code>**bold**</code> for formatting. Templates marked draft must be reviewed by the client (and ideally a legal adviser) before launch.
      </p>
      <div className="space-y-6">
        {policyRows.map((p) => (
          <Card key={p.slug} title={`${p.title} · v${p.version}`}>
            <ActionForm action={savePolicy} className="space-y-3">
              <input type="hidden" name="slug" value={p.slug} />
              <Input label="Title" name="title" defaultValue={p.title} />
              <TextArea label="Text" name="body" defaultValue={p.body} rows={14} className="font-mono" />
              <Checkbox label="Draft — show 'awaiting review' notice on the website" name="draft" defaultChecked={p.draft} />
              <SubmitButton>Save new version</SubmitButton>
            </ActionForm>
          </Card>
        ))}
      </div>
    </>
  );
}
