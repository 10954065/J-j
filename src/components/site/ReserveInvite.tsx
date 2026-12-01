import Link from "next/link";
import { RevealImage } from "@/components/motion/RevealImage";
import { Reveal } from "@/components/motion/Reveal";
import { stayEnquiryMessage, whatsappLink } from "@/lib/contact";
import type { Media } from "@/lib/site";
import { SectionHeading } from "./Section";
import { StayPlanner } from "./StayPlanner";

type Props = {
  image: Media;
  title: string;
  body?: string;
  maxGuests: number;
  whatsappNumber: string | null;
};

const pill = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors duration-300";

/** Closing invitation: a frosted-glass reservation card over the night photograph. */
export function ReserveInvite({ image, title, body, maxGuests, whatsappNumber }: Props) {
  const whatsapp = whatsappLink(whatsappNumber, stayEnquiryMessage());

  return (
    <section className="relative isolate overflow-hidden bg-ink text-ivory">
      <div aria-hidden className="absolute inset-0 -z-10">
        <RevealImage src={image.url} alt="" sizes="100vw" parallax={8} className="h-full" />
        <div className="absolute inset-0 bg-linear-to-r from-ink/80 via-ink/45 to-ink/15" />
      </div>

      <div className="container-x py-24 md:py-40">
        <Reveal className="max-w-3xl">
          <div className="rounded-[1.75rem] bg-ink/35 p-6 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] ring-1 ring-ivory/15 backdrop-blur-xl backdrop-saturate-150 md:p-10">
            <SectionHeading tone="dark" title={title} body={body} />
            <div className="mt-8 md:mt-10">
              <StayPlanner maxGuests={maxGuests} compact />
            </div>
            <div className="mt-8 flex flex-col gap-4 border-t border-ivory/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ivory/80">Prefer to talk it through first?</p>
              <div className="flex flex-wrap gap-3">
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${pill} bg-ivory text-ink hover:bg-ochre`}>
                    WhatsApp us
                  </a>
                )}
                <Link href="/contact" className={`${pill} ring-1 ring-ivory/30 hover:bg-ivory/10`}>
                  Send an enquiry
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
