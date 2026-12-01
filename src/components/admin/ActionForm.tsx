"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/admin/result";

type Props = {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  children: ReactNode;
  className?: string;
  /** Clear inputs after a successful submit (for "add" forms). */
  resetOnSuccess?: boolean;
  confirm?: string;
};

const IDLE: ActionResult = { ok: false, message: null };

/** Form bound to a server action, with inline, screen-reader-announced feedback. */
export function ActionForm({ action, children, className, resetOnSuccess, confirm }: Props) {
  const [state, formAction] = useActionState(action, IDLE);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={`mt-3 text-sm ${state.ok ? "text-success" : "text-danger"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}

export function SubmitButton({ children, variant = "primary", className = "" }: { children: ReactNode; variant?: "primary" | "secondary" | "danger"; className?: string }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-ink text-ivory hover:bg-forest",
    secondary: "bg-paper text-ink ring-1 ring-ink/20 hover:bg-sand",
    danger: "bg-danger text-ivory hover:bg-danger/85",
  }[variant];
  return (
    <button type="submit" disabled={pending} className={`inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition disabled:opacity-60 ${styles} ${className}`}>
      {pending ? "Saving…" : children}
    </button>
  );
}
