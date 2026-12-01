"use client";

import { useActionState, useEffect } from "react";
import { track } from "@/lib/track";
import { submitEnquiry, type EnquiryState } from "./actions";

const input = "mt-2 h-12 w-full rounded-xl bg-paper px-4 ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre aria-[invalid=true]:ring-danger";

export function ContactForm() {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, { status: "idle", message: null });
  useEffect(() => {
    if (state.status === "sent") track("contact_submit", {});
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <p role="status" className="rounded-2xl bg-sand p-8 font-display text-2xl leading-snug">
        {state.message}
      </p>
    );
  }
  const err = (name: string) => state.fieldErrors?.[name];
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`c-${name}`} className="text-sm font-medium">
        {label}
      </label>
      <input id={`c-${name}`} name={name} className={input} aria-invalid={Boolean(err(name))} aria-describedby={err(name) ? `c-${name}-err` : undefined} {...props} />
      {err(name) && (
        <p id={`c-${name}-err`} className="mt-1.5 text-xs text-danger">
          {err(name)}
        </p>
      )}
    </div>
  );

  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      {field("name", "Your name", { autoComplete: "name", required: true })}
      {field("email", "Email", { type: "email", autoComplete: "email", required: true })}
      {field("phone", "Phone / WhatsApp (optional)", { type: "tel", autoComplete: "tel" })}
      {field("guests", "Guests (optional)", { type: "number", min: 1, max: 50, inputMode: "numeric" })}
      {field("checkIn", "Arrive (optional)", { type: "date" })}
      {field("checkOut", "Depart (optional)", { type: "date" })}
      <div className="sm:col-span-2">
        <label htmlFor="c-message" className="text-sm font-medium">
          Message
        </label>
        <textarea id="c-message" name="message" rows={6} required aria-invalid={Boolean(err("message"))} className="mt-2 w-full rounded-xl bg-paper p-4 ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre aria-[invalid=true]:ring-danger" />
        {err("message") && <p className="mt-1.5 text-xs text-danger">{err("message")}</p>}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute left-[-9999px]" />
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm text-danger sm:col-span-2">
          {state.message}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="h-13 rounded-full bg-ink px-8 text-sm font-semibold text-ivory transition hover:bg-forest disabled:opacity-60">
          {pending ? "Sending…" : "Send message"}
        </button>
        <p className="mt-3 text-xs text-muted">We use your details only to reply to this enquiry.</p>
      </div>
    </form>
  );
}
