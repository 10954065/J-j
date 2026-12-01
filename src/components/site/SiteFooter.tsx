import Link from "next/link";
import { getProperty } from "@/lib/site";
import { safeExternalUrl, stayEnquiryMessage, telLink, whatsappLink } from "@/lib/contact";
import { Wordmark } from "./Wordmark";

const linkClass = "transition-colors hover:text-ink";

export async function SiteFooter() {
  const property = await getProperty();
  const whatsapp = whatsappLink(property.whatsapp, stayEnquiryMessage());
  const tel = telLink(property.phone);
  const instagram = safeExternalUrl(property.instagramUrl);

  return (
    <footer className="bg-sand text-graphite">
      <div className="container-x flex flex-col items-center border-b border-ink/10 py-20 text-center md:py-28">
        <Link href="/" className="text-ink">
          <Wordmark size="lg" />
          <span className="sr-only"> Apartments — home</span>
        </Link>
        <p className="mt-8 max-w-md font-display text-xl italic leading-snug text-graphite md:text-2xl">
          A private hillside residence in {property.locality}, {property.region}, {property.country}.
        </p>
        <Link href="/reserve" className="btn btn-ink mt-10">
          Reserve your stay
        </Link>
      </div>

      <div className="container-x grid gap-12 py-16 text-sm sm:grid-cols-3">
        <div>
          <h2 className="eyebrow text-ochre-deep">Stay</h2>
          <ul className="mt-5 space-y-3">
            <li><Link className={linkClass} href="/residence">The Residence</Link></li>
            <li><Link className={linkClass} href="/experiences">Experiences & amenities</Link></li>
            <li><Link className={linkClass} href="/gallery">Gallery</Link></li>
            <li><Link className={linkClass} href="/booking/lookup">Find my booking</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-ochre-deep">Contact</h2>
          <ul className="mt-5 space-y-3">
            {property.email && <li><a className={linkClass} href={`mailto:${property.email}`}>{property.email}</a></li>}
            {tel && <li><a className={linkClass} href={tel}>{property.phone}</a></li>}
            {whatsapp && <li><a className={linkClass} href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>}
            {instagram && <li><a className={linkClass} href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>}
            <li><Link className={linkClass} href="/contact">Send an enquiry</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-ochre-deep">The house</h2>
          <ul className="mt-5 space-y-3">
            <li>Check-in from {property.checkInTime}</li>
            <li>Check-out by {property.checkOutTime}</li>
            <li><Link className={linkClass} href="/location">Finding us in {property.locality}</Link></li>
          </ul>
        </div>
      </div>

      <div className="container-x flex flex-col gap-4 border-t border-ink/10 py-8 text-xs text-muted md:flex-row md:items-center md:justify-between">
        <p>© Jay Jordans Apartments</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 uppercase tracking-[0.18em]">
          <Link className={linkClass} href="/faq">Questions</Link>
          <Link className={linkClass} href="/legal/cancellation">Cancellation</Link>
          <Link className={linkClass} href="/legal/terms">Terms</Link>
          <Link className={linkClass} href="/legal/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
