import Link from "next/link";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-display text-4xl leading-tight">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-graphite">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-2xl bg-paper p-5 ring-1 ring-ink/10 md:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="font-display text-2xl">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="eyebrow text-muted">{label}</p>
      <p className="mt-3 font-display text-4xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl bg-paper p-5 ring-1 ring-ink/10 transition hover:ring-ink/30">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl bg-paper p-5 ring-1 ring-ink/10">{body}</div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  awaiting_payment: "bg-orange-100 text-orange-900",
  confirmed: "bg-emerald-100 text-emerald-900",
  checked_in: "bg-sky-100 text-sky-900",
  checked_out: "bg-stone/60 text-ink",
  cancelled: "bg-rose-100 text-rose-900",
  expired: "bg-stone/40 text-muted",
  refunded: "bg-violet-100 text-violet-900",
  success: "bg-emerald-100 text-emerald-900",
  failed: "bg-rose-100 text-rose-900",
  skipped: "bg-stone/40 text-muted",
  sent: "bg-emerald-100 text-emerald-900",
  new: "bg-amber-100 text-amber-900",
};

export function Badge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] ?? "bg-sand text-ink"}`}>
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-sand/60 p-6 text-center text-sm text-muted">{children}</p>;
}

const control = "mt-1.5 w-full rounded-lg bg-white px-3 text-sm ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre";

export function Input({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <input className={`${control} h-10`} {...props} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <textarea className={`${control} py-2`} {...props} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, options, hint, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; options: { value: string; label: string }[] }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <select className={`${control} h-10`} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-ink" {...props} />
      {label}
    </label>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl ring-1 ring-ink/10">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-sand/70 text-xs uppercase tracking-wider text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/8 bg-paper">{children}</tbody>
      </table>
    </div>
  );
}

export const linkButton = "inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition";
export const primaryLink = `${linkButton} bg-ink text-ivory hover:bg-forest`;
export const secondaryLink = `${linkButton} bg-paper text-ink ring-1 ring-ink/20 hover:bg-sand`;
