"use client";

export type TrackedEvent =
  | "booking_search"
  | "availability_check"
  | "reservation_start"
  | "reservation_complete"
  | "payment_start"
  | "whatsapp_click"
  | "contact_submit"
  | "accommodation_view";

/**
 * First-party, cookieless conversion counting. Sends only the event name, path and
 * non-personal properties (e.g. nights, party size). Never throws.
 */
export function track(name: TrackedEvent, props: Record<string, string | number | boolean> = {}): void {
  try {
    const body = JSON.stringify({ name, path: window.location.pathname, props });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    }
  } catch {
    // Analytics must never interfere with the guest's journey.
  }
}
