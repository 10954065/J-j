import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Checkbox, Input, PageHeader, Select } from "@/components/admin/ui";
import { ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { createUser, resetPassword, updateUser } from "./actions";

const roleOptions = (Object.entries(ROLE_LABELS) as [Role, string][]).map(([value, label]) => ({ value, label }));

export default async function UsersPage() {
  const me = await requirePermission("users.manage");
  const team = await db.select().from(users).orderBy(asc(users.name));
  return (
    <>
      <PageHeader
        title="Team"
        description="Super administrators manage everything. Property managers handle all operations except the team. Reservation managers handle bookings, calendar and guests. Content managers edit copy and media."
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {team.map((u) => (
            <Card key={u.id} title={`${u.name}${u.id === me.id ? " (you)" : ""}`}>
              <p className="-mt-2 mb-4 text-sm text-muted">
                {u.email} · last sign-in {u.lastLoginAt ? u.lastLoginAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" }) : "never"}
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <ActionForm action={updateUser} className="space-y-3">
                  <input type="hidden" name="id" value={u.id} />
                  <Select label="Role" name="role" defaultValue={u.role} options={roleOptions} />
                  <Checkbox label="Active" name="active" defaultChecked={u.active} />
                  <SubmitButton variant="secondary">Save</SubmitButton>
                </ActionForm>
                <ActionForm action={resetPassword} className="space-y-3" resetOnSuccess>
                  <input type="hidden" name="id" value={u.id} />
                  <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={12} />
                  <SubmitButton variant="secondary">Set password</SubmitButton>
                </ActionForm>
              </div>
            </Card>
          ))}
        </div>
        <Card title="Add a team member">
          <ActionForm action={createUser} className="space-y-3" resetOnSuccess>
            <Input label="Name" name="name" required />
            <Input label="Email" name="email" type="email" required />
            <Select label="Role" name="role" defaultValue="reservation_manager" options={roleOptions} />
            <Input label="Temporary password" name="password" type="password" autoComplete="new-password" minLength={12} required hint="At least 12 characters" />
            <SubmitButton>Create account</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
