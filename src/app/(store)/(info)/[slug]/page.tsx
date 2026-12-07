import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInstitutionalPage, institutionalPages } from "@/content/pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return institutionalPages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getInstitutionalPage((await params).slug);
  return page ? { title: page.title, description: page.description, alternates: { canonical: `/${page.slug}` } } : {};
}

export default async function InstitutionalPage({ params }: { params: Promise<{ slug: string }> }) {
  const page = getInstitutionalPage((await params).slug);
  if (!page) notFound();
  return (
    <article className="container-page max-w-3xl pt-10 sm:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{page.title}</h1>
      <p className="mt-4 text-lg text-muted">{page.description}</p>
      <div className="mt-10 space-y-10">
        {page.sections.map((s, i) => (
          <section key={i}>
            {s.heading && <h2 className="mb-3 text-xl font-semibold">{s.heading}</h2>}
            <div className="space-y-4 text-[16px] leading-relaxed text-ink/80">
              {s.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
