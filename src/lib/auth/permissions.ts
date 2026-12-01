export type Role = "super_admin" | "property_manager" | "reservation_manager" | "content_manager";

export const PERMISSIONS = [
  "dashboard.view",
  "reservations.view",
  "reservations.manage",
  "payments.record",
  "payments.refund",
  "calendar.view",
  "calendar.manage",
  "pricing.manage",
  "settings.manage",
  "content.manage",
  "media.manage",
  "guests.view",
  "enquiries.view",
  "integrations.manage",
  "reports.view",
  "users.manage",
  "audit.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL = new Set<Permission>(PERMISSIONS);

/** Role → permission matrix. Enforced on the server for every admin page and action. */
export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  super_admin: ALL,
  property_manager: new Set(PERMISSIONS.filter((p) => p !== "users.manage")),
  reservation_manager: new Set<Permission>([
    "dashboard.view",
    "reservations.view",
    "reservations.manage",
    "payments.record",
    "calendar.view",
    "calendar.manage",
    "guests.view",
    "enquiries.view",
  ]),
  content_manager: new Set<Permission>(["dashboard.view", "content.manage", "media.manage", "enquiries.view"]),
};

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super administrator",
  property_manager: "Property manager",
  reservation_manager: "Reservation manager",
  content_manager: "Content manager",
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
