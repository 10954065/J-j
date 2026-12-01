/** Builds a wa.me link with a prefilled message. Returns null when no WhatsApp number is configured. */
export function whatsappLink(number: string | null | undefined, message: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Prefilled enquiry text. Contains only stay details the visitor chose — never personal data. */
export function stayEnquiryMessage(stay?: { checkIn?: string; checkOut?: string; guests?: number }): string {
  const parts = ["Hello Jay Jordans, I'd like to ask about a stay"];
  if (stay?.checkIn && stay.checkOut) parts.push(`from ${stay.checkIn} to ${stay.checkOut}`);
  if (stay?.guests) parts.push(`for ${stay.guests} guest${stay.guests === 1 ? "" : "s"}`);
  return `${parts.join(" ")}.`;
}

export function telLink(phone: string | null | undefined): string | null {
  const cleaned = (phone ?? "").replace(/[^\d+]/g, "");
  return cleaned.length >= 8 ? `tel:${cleaned}` : null;
}

/** Only allow http(s) URLs from admin-editable fields into hrefs. */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
