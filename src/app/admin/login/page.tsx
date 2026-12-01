"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4 text-ivory">
      <div className="w-full max-w-sm">
        <p className="font-display text-4xl">
          Jay <em>Jordans</em>
        </p>
        <p className="mt-1 text-[0.6rem] uppercase tracking-[0.3em] text-ivory/60">Property management</p>
        <form action={action} className="mt-10 space-y-4">
          <label className="block text-sm">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="username" className="mt-1.5 h-12 w-full rounded-lg bg-ivory/10 px-4 text-ivory ring-1 ring-ivory/20 focus:outline-none focus:ring-2 focus:ring-ochre" />
          </label>
          <label className="block text-sm">
            <span>Password</span>
            <input name="password" type="password" required autoComplete="current-password" className="mt-1.5 h-12 w-full rounded-lg bg-ivory/10 px-4 text-ivory ring-1 ring-ivory/20 focus:outline-none focus:ring-2 focus:ring-ochre" />
          </label>
          {state.error && (
            <p role="alert" className="text-sm text-ochre">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="h-12 w-full rounded-lg bg-ochre text-sm font-semibold text-ink hover:bg-ivory disabled:opacity-60">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
