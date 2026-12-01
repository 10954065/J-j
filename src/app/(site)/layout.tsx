import { Suspense } from "react";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Wordmark } from "@/components/site/Wordmark";
import Link from "next/link";

/** Static stand-in shown for a moment on request-time routes while the interactive header streams in. */
function HeaderShell() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-paper/90 text-ink shadow-[0_1px_0_rgba(20,23,21,0.08)] backdrop-blur-md">
      <div className="container-x flex h-18 items-center justify-between md:h-20">
        <Link href="/">
          <Wordmark /><span className="sr-only"> Apartments — home</span>
        </Link>
      </div>
    </header>
  );
}

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProvider>
      <a href="#main" className="sr-only z-[70] rounded bg-ink px-4 py-2 text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Suspense fallback={<HeaderShell />}>
        <SiteHeader />
      </Suspense>
      <main id="main">{children}</main>
      <Suspense>
        <SiteFooter />
      </Suspense>
    </MotionProvider>
  );
}
