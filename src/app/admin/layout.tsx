import type { Metadata } from "next";

/** Admin screens are always live, authenticated data — opt them out of instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Jay Jordans Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-ivory text-ink">{children}</div>;
}
