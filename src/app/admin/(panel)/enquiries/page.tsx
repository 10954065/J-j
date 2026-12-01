import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactEnquiries } from "@/db/schema";
import { Badge, Card, Empty, PageHeader } from "@/components/admin/ui";
import { audit, requirePermission } from "@/lib/auth/session";

const STATUSES = ["new", "responded", "archived"] as const;

async function setStatus(formData: FormData) {
  "use server";
  const user = await requirePermission("enquiries.view");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as (typeof STATUSES)[number];
  if (!STATUSES.includes(status) || !/^[0-9a-f-]{36}$/.test(id)) return;
  await db.update(contactEnquiries).set({ status }).where(eq(contactEnquiries.id, id));
  await audit(user, "enquiry.status", "enquiry", id, { status });
  revalidatePath("/admin/enquiries");
}

export default async function EnquiriesPage() {
  await requirePermission("enquiries.view");
  const rows = await db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt)).limit(200);
  return (
    <>
      <PageHeader title="Enquiries" description="Messages sent through the contact form. Reply from your email; mark them responded to keep the list tidy." />
      {rows.length === 0 ? (
        <Empty>No enquiries yet.</Empty>
      ) : (
        <div className="space-y-4">
          {rows.map((e) => (
            <Card key={e.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {e.name} <Badge status={e.status} />
                  </p>
                  <p className="text-sm">
                    <a href={`mailto:${e.email}`} className="underline-offset-4 hover:underline">{e.email}</a>
                    {e.phone ? ` · ${e.phone}` : ""}
                  </p>
                  <p className="text-xs text-muted">
                    {e.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" })}
                    {e.checkIn ? ` · ${e.checkIn} → ${e.checkOut ?? "?"}` : ""}
                    {e.guests ? ` · ${e.guests} guests` : ""}
                  </p>
                </div>
                <form action={setStatus} className="flex gap-2">
                  <input type="hidden" name="id" value={e.id} />
                  {e.status !== "responded" && (
                    <button name="status" value="responded" className="h-9 rounded-lg px-3 text-sm ring-1 ring-ink/20 hover:bg-sand">Mark responded</button>
                  )}
                  {e.status !== "archived" && (
                    <button name="status" value="archived" className="h-9 rounded-lg px-3 text-sm ring-1 ring-ink/20 hover:bg-sand">Archive</button>
                  )}
                </form>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-graphite">{e.message}</p>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
