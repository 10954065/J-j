import Link from "next/link";
import { getProperty } from "@/lib/site";
import { safeExternalUrl, stayEnquiryMessage, telLink, whatsappLink } from "@/lib/contact";
import { Wordmark } from "./Wordmark";

const linkClass = "text-[0.875rem] transition-colors hover:text-sage";

export async function SiteFooter() {
  const property = await getProperty();
  const whatsapp = whatsappLink(property.whatsapp, stayEnquiryMessage());
  const tel = telLink(property.phone);
  const instagram = safeExternalUrl(property.instagramUrl);

  return (
    <footer className="bg-paper text-ink">
      <div className="container-x grid gap-14 py-20 md:grid-cols-12 md:items-start md:py-24">
        <Link href="/" className="justify-self-start md:col-span-3">
          <Wordmark />
          <span className="sr-only"> Apartments — home</span>
        </Link>
        <p className="font-display text-[2rem] leading-[1.25] tracking-[-0.01em] md:col-span-4 md:col-start-5">
          A private house in the hills.
          <br />
          Booked directly with our team.
        </p>
        <div className="grid grid-cols-2 gap-x-10 gap-y-4 md:col-span-4 md:col-start-9">
          <Link className={linkClass} href="/reserve">Reserve a stay</Link>
          <Link className={linkClass} href="/residence">The residence</Link>
          <Link className={linkClass} href="/experiences">Experiences</Link>
          <Link className={linkClass} href="/gallery">Gallery</Link>
          <Link className={linkClass} href="/location">Finding us</Link>
          <Link className={linkClass} href="/contact">Get in touch</Link>
          <Link className={linkClass} href="/booking/lookup">Find my booking</Link>
          {instagram && (
            <a className={linkClass} href={instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
          {whatsapp && (
            <a className={linkClass} href={whatsapp} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          )}
          {tel && (
            <a className={linkClass} href={tel}>
              {property.phone}
            </a>
          )}
          {property.email && (
            <a className="col-span-2 mt-3 text-lg transition-colors hover:text-sage" href={`mailto:${property.email}`}>
              {property.email}
            </a>
          )}
        </div>
      </div>

      <div className="container-x">
        <div className="flex flex-col gap-5 border-t border-ink/12 py-7 text-[0.75rem] text-muted md:flex-row md:items-center md:justify-between">
          <p>
            © Jay Jordans Apartments · {property.locality}, {property.region}
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-7 gap-y-2">
            <Link className="hover:text-ink" href="/faq">Questions</Link>
            <Link className="hover:text-ink" href="/legal/cancellation">Cancellation</Link>
            <Link className="hover:text-ink" href="/legal/terms">Terms</Link>
            <Link className="hover:text-ink" href="/legal/privacy">Privacy</Link>
          </nav>
          <a href="#main" className="flex h-9 w-9 items-center justify-center self-start ring-1 ring-ink/20 transition-colors hover:bg-ink hover:text-ivory md:self-auto">
            <span className="sr-only">Back to top</span>
            <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
