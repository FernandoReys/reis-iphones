"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, SlidersHorizontal, X } from "lucide-react";
import type { CatalogFilters, FacetOptions } from "@/features/catalog/filters";
import { filtersToSearchParams, sortOptions, type SortOption } from "@/features/catalog/filters";
import { formatStorage } from "@/utils/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

function toggle<T>(arr: T[] | undefined, value: T) {
  const list = arr ?? [];
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition active:scale-95",
        active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink/30",
      )}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line/80 py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-sm font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

function FilterPanel({ value, facets, onChange }: { value: CatalogFilters; facets: FacetOptions; onChange: (f: CatalogFilters) => void }) {
  // O componente é recriado (key) quando a faixa de preço da URL muda.
  const [min, setMin] = useState(value.precoMin ? String(value.precoMin) : "");
  const [max, setMax] = useState(value.precoMax ? String(value.precoMax) : "");

  return (
    <div>
      <Group title="Condição">
        <div className="flex flex-wrap gap-2">
          <Chip active={!!value.condicao?.includes("new")} onClick={() => onChange({ ...value, condicao: toggle(value.condicao, "new") })}>Novo</Chip>
          <Chip active={!!value.condicao?.includes("used")} onClick={() => onChange({ ...value, condicao: toggle(value.condicao, "used") })}>Seminovo</Chip>
        </div>
      </Group>
      <Group title="Modelo">
        <div className="flex flex-wrap gap-2">
          {facets.modelos.map((m) => (
            <Chip key={m} active={!!value.modelo?.includes(m)} onClick={() => onChange({ ...value, modelo: toggle(value.modelo, m) })}>{m}</Chip>
          ))}
        </div>
      </Group>
      <Group title="Armazenamento">
        <div className="flex flex-wrap gap-2">
          {facets.armazenamentos.map((s) => (
            <Chip key={s} active={!!value.armazenamento?.includes(s)} onClick={() => onChange({ ...value, armazenamento: toggle(value.armazenamento, s) })}>{formatStorage(s)}</Chip>
          ))}
        </div>
      </Group>
      <Group title="Cor">
        <div className="flex flex-wrap gap-2">
          {facets.cores.map((c) => {
            const active = !!value.cor?.includes(c.name);
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={active}
                onClick={() => onChange({ ...value, cor: toggle(value.cor, c.name) })}
                className={cn("relative grid size-9 place-items-center rounded-full ring-1 ring-black/10 transition active:scale-90", active && "ring-2 ring-ink ring-offset-2")}
                style={{ backgroundColor: c.hex }}
              >
                {active && <Check className="size-4 mix-blend-difference text-white" />}
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Preço (R$)">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onChange({ ...value, precoMin: Number(min) || undefined, precoMax: Number(max) || undefined });
          }}
        >
          <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder="Mínimo" aria-label="Preço mínimo" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-brand focus:outline-none" />
          <span className="text-muted">–</span>
          <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder={facets.precoMax ? String(facets.precoMax) : "Máximo"} aria-label="Preço máximo" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-brand focus:outline-none" />
          <Button type="submit" size="sm" variant="dark">OK</Button>
        </form>
      </Group>
      <Group title="Disponibilidade">
        <div className="flex flex-wrap gap-2">
          <Chip active={!!value.disponivel} onClick={() => onChange({ ...value, disponivel: !value.disponivel })}>Somente em estoque</Chip>
          <Chip active={!!value.ofertas} onClick={() => onChange({ ...value, ofertas: !value.ofertas })}>Em oferta</Chip>
        </div>
      </Group>
    </div>
  );
}

export function CatalogFilters({ value, facets, total }: { value: CatalogFilters; facets: FacetOptions; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [sheet, setSheet] = useState(false);

  const apply = (next: CatalogFilters) => {
    const qs = filtersToSearchParams(next).toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const activeCount =
    (value.condicao?.length ?? 0) + (value.modelo?.length ?? 0) + (value.armazenamento?.length ?? 0) + (value.cor?.length ?? 0) +
    (value.precoMin || value.precoMax ? 1 : 0) + (value.disponivel ? 1 : 0) + (value.ofertas ? 1 : 0);

  const clear = () => apply({ q: value.q, categoria: value.categoria, ordem: value.ordem });

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 flex items-center gap-2 border-b border-line/70 bg-ice/90 px-4 py-3 backdrop-blur lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setSheet(true)}>
          <SlidersHorizontal className="size-4" /> Filtrar{activeCount ? ` (${activeCount})` : ""}
        </Button>
        <SortSelect value={value.ordem ?? "relevancia"} onChange={(ordem) => apply({ ...value, ordem })} className="ml-auto" />
      </div>

      <div className="hidden items-center justify-between lg:col-start-2 lg:row-start-1 lg:flex">
        <p className={cn("text-sm text-muted transition", pending && "opacity-50")} aria-live="polite">
          {total} {total === 1 ? "produto encontrado" : "produtos encontrados"}
        </p>
        <SortSelect value={value.ordem ?? "relevancia"} onChange={(ordem) => apply({ ...value, ordem })} />
      </div>

      <aside className="hidden lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block" aria-label="Filtros">
        <div className="sticky top-32 rounded-3xl bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Filtros</h2>
            {activeCount > 0 && (
              <button onClick={clear} className="text-sm text-brand hover:underline">Limpar</button>
            )}
          </div>
          <FilterPanel key={`${value.precoMin}-${value.precoMax}`} value={value} facets={facets} onChange={apply} />
        </div>
      </aside>

      <AnimatePresence>
        {sheet && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Fechar filtros" className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filtros"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[1.75rem] bg-white"
            >
              <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line" />
              <div className="flex items-center justify-between px-5 py-3">
                <h2 className="text-lg font-semibold">Filtros</h2>
                <button onClick={() => setSheet(false)} aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><X className="size-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 pb-4">
                <FilterPanel key={`${value.precoMin}-${value.precoMax}`} value={value} facets={facets} onChange={apply} />
              </div>
              <div className="flex gap-3 border-t border-line p-4 pb-safe">
                <Button variant="outline" className="flex-1" onClick={clear} disabled={!activeCount}>Limpar</Button>
                <Button className="flex-[2]" onClick={() => setSheet(false)} loading={pending}>
                  Ver {total} {total === 1 ? "produto" : "produtos"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function SortSelect({ value, onChange, className }: { value: SortOption; onChange: (v: SortOption) => void; className?: string }) {
  return (
    <label className={cn("flex items-center gap-2 text-sm text-muted", className)}>
      <span className="hidden sm:inline">Ordenar por</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
        aria-label="Ordenar produtos"
        className="h-9 rounded-full border border-line bg-white px-3.5 text-sm font-medium text-ink focus:border-brand focus:outline-none"
      >
        {sortOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
