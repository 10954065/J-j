import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/site/Markdown";
import { getPolicy } from "@/lib/site";

const SLUGS = ["cancellation", "terms", "privacy"] as const;

export function generateStaticParams() {
  return SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const policy = await getPolicy((await params).slug);
  return policy ? { title: policy.title, alternates: { canonical: `/legal/${policy.slug}` } } : {};
}

export default async function PolicyPage({ params }: PageProps<"/legal/[slug]">) {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  if (!policy) notFound();
  return (
    <article className="container-x max-w-3xl pb-28 pt-36 md:pt-48">
      <p className="eyebrow text-ochre-deep">Policies · version {policy.version}</p>
      <h1 className="mt-6 font-display text-headline">{policy.title}</h1>
      {policy.draft && (
        <p role="note" className="mt-8 border-l-2 border-ochre-deep bg-sand px-5 py-4 text-sm text-ink">
          This document is a draft awaiting review and may change before it takes effect.
        </p>
      )}
      <div className="rule mt-12" />
      <div className="mt-12">
        <Markdown source={policy.body} />
      </div>
    </article>
  );
}
