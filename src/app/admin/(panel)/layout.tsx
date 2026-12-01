import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminNav, type NavItem } from "@/components/admin/AdminNav";
import { can, ROLE_LABELS, type Permission } from "@/lib/auth/permissions";
import { audit, currentUser, destroySession } from "@/lib/auth/session";

const NAV: (NavItem & { permission: Permission })[] = [
  { href: "/admin", label: "Overview", permission: "dashboard.view" },
  { href: "/admin/reservations", label: "Reservations", permission: "reservations.view" },
  { href: "/admin/calendar", label: "Calendar & blocks", permission: "calendar.view" },
  { href: "/admin/guests", label: "Guests", permission: "guests.view" },
  { href: "/admin/enquiries", label: "Enquiries", permission: "enquiries.view" },
  { href: "/admin/pricing", label: "Pricing & offers", permission: "pricing.manage" },
  { href: "/admin/settings", label: "Booking settings", permission: "settings.manage" },
  { href: "/admin/content", label: "Content & policies", permission: "content.manage" },
  { href: "/admin/media", label: "Media library", permission: "media.manage" },
  { href: "/admin/integrations", label: "Calendar sync", permission: "integrations.manage" },
  { href: "/admin/reports", label: "Reports", permission: "reports.view" },
  { href: "/admin/users", label: "Team", permission: "users.manage" },
  { href: "/admin/audit", label: "Audit log", permission: "audit.view" },
];

async function logout() {
  "use server";
  const user = await currentUser();
  await audit(user, "auth.logout", "user", user?.id ?? null);
  await destroySession();
  redirect("/admin/login");
}

async function Frame({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  const items = NAV.filter((item) => can(user.role, item.permission)).map(({ href, label }) => ({ href, label }));
  return (
    <div className="lg:flex">
      <AdminNav items={items} userName={user.name} roleLabel={ROLE_LABELS[user.role]} logout={logout} />
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-10 text-sm text-muted">Loading…</p>}>
      <Frame>
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
      </Frame>
    </Suspense>
  );
}
