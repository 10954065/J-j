import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isValidWebhookSignature } from "@/lib/payments/paystack";
import { can, PERMISSIONS, ROLE_PERMISSIONS } from "@/lib/auth/permissions";
import { escapeHtml } from "@/lib/email/templates";
import { safeExternalUrl, whatsappLink } from "@/lib/contact";

describe("Paystack webhook signature", () => {
  const key = "sk_test_example_key";
  const body = JSON.stringify({ event: "charge.success", data: { reference: "JJ-ABC123-1" } });
  const signature = createHmac("sha512", key).update(body).digest("hex");

  it("accepts the HMAC-SHA512 of the exact raw body", () => {
    expect(isValidWebhookSignature(body, signature, key)).toBe(true);
  });

  it("rejects a tampered body, wrong key or missing signature", () => {
    expect(isValidWebhookSignature(body.replace("ABC", "XYZ"), signature, key)).toBe(false);
    expect(isValidWebhookSignature(body, signature, "sk_test_other")).toBe(false);
    expect(isValidWebhookSignature(body, null, key)).toBe(false);
    expect(isValidWebhookSignature(body, "short", key)).toBe(false);
  });
});

describe("role permissions", () => {
  it("gives super administrators everything", () => {
    expect(PERMISSIONS.every((p) => can("super_admin", p))).toBe(true);
  });

  it("keeps team management with super administrators only", () => {
    expect(can("property_manager", "users.manage")).toBe(false);
    expect(can("reservation_manager", "users.manage")).toBe(false);
  });

  it("limits content managers to content", () => {
    expect(can("content_manager", "content.manage")).toBe(true);
    expect(can("content_manager", "reservations.view")).toBe(false);
    expect(can("content_manager", "pricing.manage")).toBe(false);
    expect(can("content_manager", "guests.view")).toBe(false);
  });

  it("lets reservation managers operate bookings but not pricing or refunds", () => {
    expect(can("reservation_manager", "reservations.manage")).toBe(true);
    expect(can("reservation_manager", "payments.record")).toBe(true);
    expect(can("reservation_manager", "pricing.manage")).toBe(false);
    expect(can("reservation_manager", "payments.refund")).toBe(false);
    expect(ROLE_PERMISSIONS.reservation_manager.has("settings.manage")).toBe(false);
  });
});

describe("output safety", () => {
  it("escapes HTML in email templates", () => {
    expect(escapeHtml(`<script>alert("x")</script>&'`)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;");
  });

  it("only allows http(s) links from editable fields", () => {
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,hi")).toBeNull();
    expect(safeExternalUrl("https://www.instagram.com/jayjordansapt/")).toBe("https://www.instagram.com/jayjordansapt/");
  });

  it("builds WhatsApp links only from real numbers", () => {
    expect(whatsappLink(null, "hi")).toBeNull();
    expect(whatsappLink("+233 (20) 000-0000", "Hello & welcome")).toBe("https://wa.me/233200000000?text=Hello%20%26%20welcome");
  });
});
