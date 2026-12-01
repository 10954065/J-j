"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export type NavItem = { href: string; label: string };

export function AdminNav({ items, userName, roleLabel, logout }: { items: NavItem[]; userName: string; roleLabel: string; logout: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <>
      <div className="flex items-center justify-between bg-ink px-4 py-3 text-ivory lg:hidden">
        <Link href="/admin" className="font-display text-xl">Jay <em>Jordans</em> · Admin</Link>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="admin-nav" className="h-10 rounded-lg px-3 text-sm ring-1 ring-ivory/30">
          Menu
        </button>
      </div>
      <aside id="admin-nav" className={`${open ? "block" : "hidden"} bg-ink text-ivory lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-64 lg:shrink-0`}>
        <div className="flex h-full flex-col p-5">
          <Link href="/admin" className="hidden font-display text-2xl lg:block">
            Jay <em>Jordans</em>
          </Link>
          <p className="mt-1 hidden text-[0.6rem] uppercase tracking-[0.3em] text-ivory/60 lg:block">Property management</p>
          <nav aria-label="Admin" className="mt-6 flex flex-1 flex-col gap-0.5 overflow-y-auto">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active(item.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm transition ${active(item.href) ? "bg-ivory/12 text-ivory" : "text-ivory/70 hover:bg-ivory/6 hover:text-ivory"}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 border-t border-ivory/10 pt-4 text-sm">
            <p className="font-medium">{userName}</p>
            <p className="text-xs text-ivory/60">{roleLabel}</p>
            <div className="mt-3 flex gap-3">
              <Link href="/" className="text-xs text-ivory/70 underline-offset-4 hover:underline">View site</Link>
              <form action={logout}>
                <button type="submit" className="text-xs text-ivory/70 underline-offset-4 hover:underline">Sign out</button>
              </form>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
