import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center bg-ink px-[max(1rem,6vw)] text-ivory">
      <p className="eyebrow text-ochre">Page not found</p>
      <h1 className="mt-5 max-w-3xl font-display text-headline">This path doesn&apos;t lead anywhere in the hills.</h1>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/" className="inline-flex h-12 items-center rounded-full bg-ivory px-7 text-sm font-semibold text-ink hover:bg-ochre">
          Return home
        </Link>
        <Link href="/reserve" className="inline-flex h-12 items-center rounded-full px-7 text-sm font-semibold ring-1 ring-ivory/30 hover:bg-ivory/10">
          Check availability
        </Link>
      </div>
    </main>
  );
}
