import Link from "next/link";
import { cn } from "@/utils/cn";

/** Cabeçalho escuro de página, no mesmo tom do topo da loja e do rodapé. */
export function PageHero({
  eyebrow,
  title,
  description,
  crumbs = [],
  children,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  crumbs?: { href?: string; label: string }[];
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden bg-[#02030a] text-white", className)}>
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-32 h-[420px] w-[680px] rounded-full bg-[radial-gradient(closest-side,rgb(37_99_235/0.22),transparent)]" />
      <div className="container-page relative pb-14 pt-8 sm:pb-16 sm:pt-12">
        {crumbs.length > 0 && (
          <nav aria-label="Trilha" className="mb-8 flex flex-wrap items-center gap-1.5 text-sm text-white/50">
            <Link href="/" className="transition hover:text-white">Início</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-1.5">
                <span aria-hidden>/</span>
                {c.href ? <Link href={c.href} className="transition hover:text-white">{c.label}</Link> : <span className="text-white/80">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <p className="text-sm font-medium text-blue-400">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.025em] sm:text-6xl">{title}</h1>
        {description && <p className="mt-5 max-w-2xl text-pretty text-lg text-white/65">{description}</p>}
        {children}
      </div>
    </section>
  );
}

/** Números de destaque dentro do PageHero. */
export function HeroStats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
      {items.map((s) => (
        <div key={s.label} className="bg-[#02030a]/90 px-5 py-4">
          <dt className="text-xs text-white/50">{s.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
