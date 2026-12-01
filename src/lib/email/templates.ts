import type { PricingSnapshot } from "@/db/schema";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";

export type TemplateName =
  | "reservation_request"
  | "reservation_awaiting_payment"
  | "reservation_confirmed"
  | "payment_received"
  | "payment_failed"
  | "reservation_cancelled"
  | "refund_update"
  | "checkin_reminder"
  | "admin_new_reservation"
  | "admin_new_enquiry";

export interface StayContext {
  reference: string;
  guestName: string;
  optionName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  rooms: number;
  currency: string;
  pricing: PricingSnapshot | null;
  amountPaid: number;
  totalAmount: number | null;
  statusLabel: string;
  manageUrl: string;
  checkInTime: string;
  checkOutTime: string;
  contact: { email: string | null; phone: string | null; whatsapp: string | null };
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

const COLORS = { ink: "#141715", ivory: "#f5f1e8", paper: "#fbf9f4", muted: "#5c605b", line: "#e2dccf" };

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:${COLORS.paper};font-family:Helvetica,Arial,sans-serif;color:${COLORS.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.paper}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${COLORS.line}">
<tr><td style="background:${COLORS.ink};padding:28px 32px;color:${COLORS.ivory}">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:-0.3px">Jay <em>Jordans</em></div>
<div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;opacity:.75;margin-top:4px">Aburi · Ghana</div></td></tr>
<tr><td style="padding:32px">
<h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:28px;line-height:1.2;margin:0 0 16px">${escapeHtml(title)}</h1>
${bodyHtml}
</td></tr></table>
<p style="font-size:11px;color:${COLORS.muted};margin:16px 0 0">Jay Jordans Apartments · Aburi, Eastern Region, Ghana</p>
</td></tr></table></body></html>`;
}

const p = (html: string) => `<p style="font-size:15px;line-height:1.6;margin:0 0 14px;color:${COLORS.ink}">${html}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:${COLORS.ink};color:${COLORS.ivory};padding:13px 22px;text-decoration:none;font-size:14px;font-weight:bold">${escapeHtml(label)}</a></p>`;

function row(label: string, value: string, strong = false): string {
  return `<tr><td style="padding:8px 0;border-bottom:1px solid ${COLORS.line};font-size:14px;color:${COLORS.muted}">${escapeHtml(label)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid ${COLORS.line};font-size:14px;${strong ? "font-weight:bold;" : ""}">${escapeHtml(value)}</td></tr>`;
}

function staySummary(s: StayContext): string {
  const money = (n: number) => formatMoney(n, s.currency);
  const lines = [
    row("Reference", s.reference, true),
    row("Status", s.statusLabel),
    row("Accommodation", s.optionName),
    row("Arrive", `${formatStayDate(s.checkIn)} · from ${s.checkInTime}`),
    row("Depart", `${formatStayDate(s.checkOut)} · by ${s.checkOutTime}`),
    row("Guests", `${s.guests} · ${s.rooms} bedroom${s.rooms === 1 ? "" : "s"} prepared`),
  ];
  if (s.pricing) {
    lines.push(row(`Accommodation (${s.nights} night${s.nights === 1 ? "" : "s"})`, money(s.pricing.accommodation)));
    for (const d of s.pricing.discounts) lines.push(row(d.name, `− ${money(d.amount)}`));
    for (const f of s.pricing.fees) lines.push(row(f.name, money(f.amount)));
    for (const t of s.pricing.taxes) lines.push(row(t.name, money(t.amount)));
    lines.push(row("Total", money(s.pricing.total), true));
    lines.push(row("Paid", money(s.amountPaid)));
  } else {
    lines.push(row("Price", "Confirmed personally by our team"));
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0">${lines.join("")}</table>`;
}

function contactBlock(s: StayContext): string {
  const parts = [s.contact.email && `email ${escapeHtml(s.contact.email)}`, s.contact.phone && `call ${escapeHtml(s.contact.phone)}`, s.contact.whatsapp && `WhatsApp ${escapeHtml(s.contact.whatsapp)}`].filter(Boolean);
  return parts.length ? p(`Questions? Reply to this email, or ${parts.join(", ")}.`) : p("Questions? Simply reply to this email.");
}

function textSummary(s: StayContext): string {
  return [
    `Reference: ${s.reference}`,
    `Status: ${s.statusLabel}`,
    `${s.optionName}: ${s.checkIn} to ${s.checkOut} (${s.nights} nights), ${s.guests} guests`,
    s.pricing ? `Total: ${formatMoney(s.pricing.total, s.currency)} · Paid: ${formatMoney(s.amountPaid, s.currency)}` : "Price: confirmed personally by our team",
    `View your booking: ${s.manageUrl}`,
  ].join("\n");
}

type StayTemplate = Exclude<TemplateName, "admin_new_enquiry">;

const COPY: Record<StayTemplate, { subject: (s: StayContext) => string; title: string; intro: (s: StayContext) => string }> = {
  reservation_request: {
    subject: (s) => `Reservation request received — ${s.reference}`,
    title: "We have your request",
    intro: (s) => `Thank you, ${escapeHtml(s.guestName)}. Your dates are held while our team reviews your request — we will confirm personally. Nothing has been charged.`,
  },
  reservation_awaiting_payment: {
    subject: (s) => `Complete your reservation — ${s.reference}`,
    title: "Your dates are on hold",
    intro: (s) => `Thank you, ${escapeHtml(s.guestName)}. We are holding your dates briefly while you complete payment. If payment is not completed the hold is released automatically.`,
  },
  reservation_confirmed: {
    subject: (s) => `Confirmed: your stay at Jay Jordans — ${s.reference}`,
    title: "Your stay is confirmed",
    intro: (s) => `${escapeHtml(s.guestName)}, we look forward to welcoming you to Aburi. Directions and arrival details will follow before your stay.`,
  },
  payment_received: {
    subject: (s) => `Payment received — ${s.reference}`,
    title: "Payment received",
    intro: () => "Thank you — your payment has been verified and recorded against your reservation.",
  },
  payment_failed: {
    subject: (s) => `Payment not completed — ${s.reference}`,
    title: "Your payment did not go through",
    intro: () => "No money has been taken for this attempt. You can try again from your booking page while your dates are still held, or contact us and we will help.",
  },
  reservation_cancelled: {
    subject: (s) => `Reservation cancelled — ${s.reference}`,
    title: "Your reservation has been cancelled",
    intro: () => "This reservation has been cancelled. If a refund applies under the cancellation policy, we will update you as it is processed.",
  },
  refund_update: {
    subject: (s) => `Refund update — ${s.reference}`,
    title: "Refund update",
    intro: () => "We have processed a refund for your reservation. Depending on your bank or mobile-money provider it may take several working days to appear.",
  },
  checkin_reminder: {
    subject: (s) => `See you soon in Aburi — ${s.reference}`,
    title: "Your stay is coming up",
    intro: (s) => `${escapeHtml(s.guestName)}, check-in is from ${escapeHtml(s.checkInTime)}. Our staff are on site 24 hours to welcome you. Let us know your expected arrival time if you have not already.`,
  },
  admin_new_reservation: {
    subject: (s) => `New reservation ${s.reference} — ${s.checkIn} to ${s.checkOut}`,
    title: "New reservation",
    intro: (s) => `${escapeHtml(s.guestName)} has made a reservation (${escapeHtml(s.statusLabel)}). Review it in the dashboard.`,
  },
};

export function renderStayEmail(name: StayTemplate, s: StayContext): RenderedEmail {
  const copy = COPY[name];
  const isAdmin = name === "admin_new_reservation";
  const html = layout(copy.title, `${p(copy.intro(s))}${staySummary(s)}${isAdmin ? "" : button(s.manageUrl, "View your booking")}${isAdmin ? "" : contactBlock(s)}`);
  return { subject: copy.subject(s), html, text: `${copy.title}\n\n${copy.intro(s).replace(/<[^>]+>/g, "")}\n\n${textSummary(s)}` };
}

export function renderEnquiryEmail(e: { name: string; email: string; phone: string | null; message: string; dates: string | null; guests: number | null }): RenderedEmail {
  const html = layout(
    "New enquiry",
    `${p(`<strong>${escapeHtml(e.name)}</strong> &lt;${escapeHtml(e.email)}&gt;${e.phone ? ` · ${escapeHtml(e.phone)}` : ""}`)}${e.dates ? p(`Dates: ${escapeHtml(e.dates)}`) : ""}${e.guests ? p(`Guests: ${e.guests}`) : ""}${p(escapeHtml(e.message).replace(/\n/g, "<br>"))}`,
  );
  return { subject: `New enquiry from ${e.name}`, html, text: `${e.name} <${e.email}>\n${e.dates ?? ""}\n\n${e.message}` };
}
