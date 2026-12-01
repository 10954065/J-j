import type { PricingSnapshot } from "@/db/schema";
import { formatMoney } from "@/lib/booking/money";

type Props = {
  snapshot: PricingSnapshot | null;
  nights: number;
  depositLabel?: string | null;
  unpricedMessage?: string;
};

/** Transparent, line-by-line price breakdown. Shows no figure at all when rates are not configured. */
export function PriceSummary({ snapshot, nights, depositLabel, unpricedMessage }: Props) {
  if (!snapshot) {
    return (
      <p className="text-sm leading-relaxed text-graphite">
        {unpricedMessage ?? "Rates for these dates are confirmed personally by our team."} Submitting is a free reservation request — nothing is charged.
      </p>
    );
  }
  const money = (n: number) => formatMoney(n, snapshot.currency);
  const nightly = new Set(snapshot.nights.map((n) => n.rate));
  return (
    <dl className="divide-y divide-ink/10 text-sm">
      <div className="flex justify-between gap-4 py-2.5">
        <dt className="text-graphite">
          {nightly.size === 1 ? `${money(snapshot.nights[0].rate)} × ${nights} night${nights === 1 ? "" : "s"}` : `${nights} nights`}
        </dt>
        <dd>{money(snapshot.accommodation)}</dd>
      </div>
      {snapshot.discounts.map((d) => (
        <div key={d.name} className="flex justify-between gap-4 py-2.5 text-success">
          <dt>{d.name}</dt>
          <dd>− {money(d.amount)}</dd>
        </div>
      ))}
      {[...snapshot.fees, ...snapshot.taxes].map((f) => (
        <div key={f.name} className="flex justify-between gap-4 py-2.5">
          <dt className="text-graphite">{f.name}</dt>
          <dd>{money(f.amount)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 py-3 text-base font-semibold">
        <dt>Total</dt>
        <dd>{money(snapshot.total)}</dd>
      </div>
      {depositLabel && snapshot.depositDue < snapshot.total && (
        <div className="flex justify-between gap-4 py-2.5 text-ochre-deep">
          <dt>{depositLabel}</dt>
          <dd>{money(snapshot.depositDue)}</dd>
        </div>
      )}
    </dl>
  );
}
