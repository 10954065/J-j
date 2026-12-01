"use client";

import { useActionState } from "react";
import { lookupBooking, type LookupState } from "./actions";

export function LookupForm({ initialReference }: { initialReference: string }) {
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupBooking, { error: null });
  return (
    <form action={action} className="mt-10 space-y-5">
      <div>
        <label htmlFor="ref" className="text-sm font-medium">Reservation reference</label>
        <input id="ref" name="reference" defaultValue={initialReference} required placeholder="JJ-XXXXXX" autoCapitalize="characters" className="mt-2 h-12 w-full rounded-xl bg-paper px-4 uppercase ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre" />
      </div>
      <div>
        <label htmlFor="email" className="text-sm font-medium">Email address</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="mt-2 h-12 w-full rounded-xl bg-paper px-4 ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre" />
      </div>
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <button type="submit" disabled={pending} className="h-12 rounded-full bg-ink px-8 text-sm font-semibold text-ivory hover:bg-forest disabled:opacity-60">
        {pending ? "Checking…" : "Find my booking"}
      </button>
    </form>
  );
}
