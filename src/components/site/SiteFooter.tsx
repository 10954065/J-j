import Link from "next/link";
import { getProperty } from "@/lib/site";
import { safeExternalUrl, stayEnquiryMessage, telLink, whatsappLink } from "@/lib/contact";
import { Wordmark } from "./Wordmark";

export async function SiteFooter() {
  const property = await getProperty();
  const whatsapp = whatsappLink(property.whatsapp, stayEnquiryMessage());
  const tel = telLink(property.phone);
  const instagram = safeExternalUrl(property.instagramUrl);

  return (
    <footer className="relative overflow-hidden bg-ink text-ivory/80">
      <div className="container-x grid gap-14 py-20 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5">
          <Wordmark className="text-ivory" />
          <p className="mt-6 max-w-sm text-sm leading-relaxed">
            A private hillside residence in {property.locality}, {property.region}, {property.country}. Book directly with our own team.
          </p>
        </div>

        <div className="md:col-span-3">
          <h2 className="eyebrow text-ochre">Stay</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="hover:text-ivory" href="/residence">The Residence</Link></li>
            <li><Link className="hover:text-ivory" href="/experiences">Experiences & amenities</Link></li>
            <li><Link className="hover:text-ivory" href="/gallery">Gallery</Link></li>
            <li><Link className="hover:text-ivory" href="/reserve">Reserve</Link></li>
            <li><Link className="hover:text-ivory" href="/booking/lookup">Find my booking</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h2 className="eyebrow text-ochre">Contact</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li>Check-in from {property.checkInTime} · Check-out by {property.checkOutTime}</li>
            {property.email && <li><a className="hover:text-ivory" href={`mailto:${property.email}`}>{property.email}</a></li>}
            {tel && <li><a className="hover:text-ivory" href={tel}>{property.phone}</a></li>}
            {whatsapp && <li><a className="hover:text-ivory" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>}
            {instagram && <li><a className="hover:text-ivory" href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
            <li><Link className="hover:text-ivory" href="/contact">Send an enquiry</Link></li>
          </ul>
        </div>
      </div>

      <div className="container-x flex flex-col gap-4 border-t border-ivory/10 py-8 text-xs text-ivory/55 md:flex-row md:items-center md:justify-between">
        <p>© Jay Jordans Apartments</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link className="hover:text-ivory" href="/faq">Questions</Link>
          <Link className="hover:text-ivory" href="/legal/cancellation">Cancellation</Link>
          <Link className="hover:text-ivory" href="/legal/terms">Terms</Link>
          <Link className="hover:text-ivory" href="/legal/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
