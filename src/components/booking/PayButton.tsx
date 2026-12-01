"use client";

import { useState } from "react";
import { track } from "@/lib/track";

/** Starts a Paystack checkout for this reservation. The outcome is verified server-side on return. */
export function PayButton({ reference, kind, label }: { reference: string; kind: "deposit" | "full" | "balance"; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/bookings/${reference}/pay`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Payment could not be started.");
      track("payment_start", { kind });
      window.location.assign(data.redirect);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment could not be started.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={pay} disabled={busy} className="h-13 w-full bg-ochre px-6 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-ink hover:text-ivory disabled:opacity-60">
        {busy ? "Opening secure checkout…" : label}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
