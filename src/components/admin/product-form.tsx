"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Plus, Trash2 } from "lucide-react";
import { deleteProduct, saveProduct } from "@/features/admin/actions";
import { productSchema, type ProductFormData, type ProductFormInput } from "@/features/admin/schemas";
import type { Category, Product } from "@/types/catalog";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { slugify } from "@/utils/format";
import { cn } from "@/utils/cn";

const STORAGES = [64, 128, 256, 512, 1024, 2048];

type VariantInput = ProductFormInput["variants"][number];

function toForm(product: Product | null): ProductFormInput {
  if (!product) {
    return {
      name: "", slug: "", model: "", category_id: "", description: "", status: "draft", art_style: "standard",
      is_featured: false, is_new_release: false, is_on_sale: false, seo_title: "", seo_description: "", specs: [],
      variants: [emptyVariant()],
    };
  }
  return {
    name: product.name, slug: product.slug, model: product.model, category_id: product.category_id ?? "",
    description: product.description, status: product.status, art_style: product.art_style,
    is_featured: product.is_featured, is_new_release: product.is_new_release, is_on_sale: product.is_on_sale,
    seo_title: product.seo_title ?? "", seo_description: product.seo_description ?? "", specs: product.specs,
    variants: product.variants.map((v) => ({
      id: v.id, sku: v.sku, color_name: v.color_name, color_hex: v.color_hex, storage_gb: v.storage_gb,
      condition: v.condition, conservation: v.conservation ?? "", battery_health: v.battery_health ?? "",
      price: v.price_cents / 100, promo_price: v.promo_price_cents ? v.promo_price_cents / 100 : "",
      stock: v.stock, warranty_months: v.warranty_months, is_active: v.is_active,
    })),
  };
}

function emptyVariant(base?: Partial<VariantInput>): VariantInput {
  return {
    id: "", sku: "", color_name: "", color_hex: "#d1d5db", storage_gb: 128, condition: "new", conservation: "",
    battery_health: "", price: "" as unknown as number, promo_price: "", stock: 0, warranty_months: 12, is_active: true,
    ...base,
  };
}

export function ProductForm({ product, categories }: { product: Product | null; categories: Category[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const form = useForm<ProductFormInput, unknown, ProductFormData>({ resolver: zodResolver(productSchema), defaultValues: toForm(product) });
  const { register, control, handleSubmit, watch, setValue, getValues, formState: { errors } } = form;
  const variants = useFieldArray({ control, name: "variants" });
  const specs = useFieldArray({ control, name: "specs" });

  const autoSku = (i: number) => {
    const v = getValues(`variants.${i}`);
    const slug = getValues("slug") || slugify(getValues("name"));
    if (!slug || !v.color_name) return;
    const sku = [`RI`, slug.toUpperCase(), v.storage_gb, slugify(v.color_name).toUpperCase().slice(0, 6), v.condition === "new" ? "N" : `S${v.conservation ? "-" + String(v.conservation).slice(0, 2).toUpperCase() : ""}`].join("-");
    setValue(`variants.${i}.sku`, sku, { shouldValidate: true });
  };

  // Envia os valores crus do formulário: o servidor valida e converte (ex.: reais para centavos).
  const onSubmit = () =>
    start(async () => {
      setError(null);
      setSaved(false);
      const r = await saveProduct(getValues(), product?.id);
      if (!r.ok) {
        setError(r.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setSaved(true);
      if (!product) router.replace(`/admin/produtos/${r.data.id}`);
      else router.refresh();
    });

  const remove = () =>
    start(async () => {
      if (!product || !window.confirm(`Excluir "${product.name}" e todas as variações? Esta ação não pode ser desfeita.`)) return;
      const r = await deleteProduct(product.id);
      if (r.ok) router.replace("/admin/produtos");
      else setError(r.error);
    });

  const variantErrors = errors.variants;

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, () => setError("Revise os campos destacados."))} className="space-y-6">
      {error && <Alert tone="error">{error}</Alert>}
      {saved && <Alert tone="success">Produto salvo. As alterações já aparecem na loja.</Alert>}

      <Card className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
        <h2 className="font-semibold sm:col-span-2">Informações</h2>
        <Field label="Nome" htmlFor="name" error={errors.name?.message}>
          <Input id="name" {...register("name", { onBlur: (e) => !getValues("slug") && setValue("slug", slugify(e.target.value)) })} />
        </Field>
        <Field label="URL amigável (slug)" htmlFor="slug" error={errors.slug?.message} hint="Ex.: iphone-16-pro">
          <Input id="slug" {...register("slug")} />
        </Field>
        <Field label="Modelo" htmlFor="model" error={errors.model?.message} hint="Usado no filtro de modelo.">
          <Input id="model" {...register("model")} />
        </Field>
        <Field label="Categoria" htmlFor="category_id">
          <Select id="category_id" {...register("category_id")}>
            <option value="">Sem categoria</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field className="sm:col-span-2" label="Descrição" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={5} {...register("description")} />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" {...register("status")}>
            <option value="draft">Rascunho (oculto na loja)</option>
            <option value="active">Ativo (visível na loja)</option>
          </Select>
        </Field>
        <Field label="Ilustração (quando não há fotos)" htmlFor="art_style">
          <Select id="art_style" {...register("art_style")}>
            <option value="standard">Câmera dupla</option>
            <option value="pro">Câmera tripla</option>
            <option value="air">Barra de câmera</option>
          </Select>
        </Field>
        <div className="flex flex-wrap gap-5 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" {...register("is_featured")} /> Destaque na página inicial</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" {...register("is_new_release")} /> Lançamento</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" {...register("is_on_sale")} /> Destaque de promoção</label>
        </div>
      </Card>

      <Card className="p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Variações, preços e estoque</h2>
            <p className="text-sm text-muted">Cada combinação de cor, capacidade e condição tem preço e estoque próprios.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => variants.append(emptyVariant())}><Plus className="size-4" /> Variação</Button>
        </div>
        {typeof variantErrors?.message === "string" && <p className="mb-3 text-sm text-danger">{variantErrors.message}</p>}
        <div className="space-y-3">
          {variants.fields.map((field, i) => {
            const cond = watch(`variants.${i}.condition`);
            const e = variantErrors?.[i];
            return (
              <div key={field.id} className={cn("rounded-2xl border p-4", e ? "border-danger/40" : "border-line")}>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
                  <Field className="col-span-2" label="Cor" htmlFor={`v${i}-color`} error={e?.color_name?.message}>
                    <div className="flex gap-2">
                      <input type="color" aria-label="Amostra da cor" className="h-12 w-12 shrink-0 cursor-pointer rounded-xl border border-line bg-white p-1" {...register(`variants.${i}.color_hex`)} />
                      <Input id={`v${i}-color`} placeholder="Ex.: Azul-profundo" {...register(`variants.${i}.color_name`, { onBlur: () => !getValues(`variants.${i}.sku`) && autoSku(i) })} />
                    </div>
                  </Field>
                  <Field label="Capacidade" htmlFor={`v${i}-storage`}>
                    <Select id={`v${i}-storage`} {...register(`variants.${i}.storage_gb`)}>
                      {STORAGES.map((s) => <option key={s} value={s}>{s >= 1024 ? `${s / 1024} TB` : `${s} GB`}</option>)}
                    </Select>
                  </Field>
                  <Field label="Condição" htmlFor={`v${i}-cond`}>
                    <Select id={`v${i}-cond`} {...register(`variants.${i}.condition`)}>
                      <option value="new">Novo</option>
                      <option value="used">Seminovo</option>
                    </Select>
                  </Field>
                  {cond === "used" ? (
                    <>
                      <Field label="Conservação" htmlFor={`v${i}-cons`} error={e?.conservation?.message}>
                        <Select id={`v${i}-cons`} {...register(`variants.${i}.conservation`)}>
                          <option value="">Selecione</option>
                          <option value="excellent">Excelente</option>
                          <option value="very_good">Muito bom</option>
                          <option value="good">Bom</option>
                        </Select>
                      </Field>
                      <Field label="Bateria (%)" htmlFor={`v${i}-bat`} error={e?.battery_health?.message}>
                        <Input id={`v${i}-bat`} inputMode="numeric" placeholder="Opcional" {...register(`variants.${i}.battery_health`)} />
                      </Field>
                    </>
                  ) : <div className="hidden md:col-span-2 md:block" />}
                  <Field label="Preço (R$)" htmlFor={`v${i}-price`} error={e?.price?.message}>
                    <Input id={`v${i}-price`} inputMode="decimal" placeholder="0,00" {...register(`variants.${i}.price`, { setValueAs: (v) => (typeof v === "string" ? v.replace(",", ".") : v) })} />
                  </Field>
                  <Field label="Promoção (R$)" htmlFor={`v${i}-promo`} error={e?.promo_price?.message}>
                    <Input id={`v${i}-promo`} inputMode="decimal" placeholder="Opcional" {...register(`variants.${i}.promo_price`, { setValueAs: (v) => (typeof v === "string" ? v.replace(",", ".") : v) })} />
                  </Field>
                  <Field label="Estoque" htmlFor={`v${i}-stock`} error={e?.stock?.message}>
                    <Input id={`v${i}-stock`} inputMode="numeric" {...register(`variants.${i}.stock`)} />
                  </Field>
                  <Field label="Garantia (meses)" htmlFor={`v${i}-war`} error={e?.warranty_months?.message}>
                    <Input id={`v${i}-war`} inputMode="numeric" {...register(`variants.${i}.warranty_months`)} />
                  </Field>
                  <Field className="col-span-2" label="SKU" htmlFor={`v${i}-sku`} error={e?.sku?.message}>
                    <div className="flex gap-2">
                      <Input id={`v${i}-sku`} {...register(`variants.${i}.sku`)} />
                      <Button variant="ghost" size="sm" className="h-12" onClick={() => autoSku(i)}>Gerar</Button>
                    </div>
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" {...register(`variants.${i}.is_active`)} /> Ativa na loja</label>
                  <button type="button" onClick={() => variants.insert(i + 1, emptyVariant({ ...getValues(`variants.${i}`), id: "", sku: "" }))} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink"><Copy className="size-3.5" /> Duplicar</button>
                  {variants.fields.length > 1 && (
                    <button type="button" onClick={() => variants.remove(i)} className="flex items-center gap-1.5 text-sm text-muted hover:text-danger"><Trash2 className="size-3.5" /> Remover</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5 sm:p-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Especificações extras</h2>
            <p className="text-sm text-muted">Somente dados conferidos (ex.: “Itens inclusos: cabo USB-C”). Não preencha o que não puder confirmar.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => specs.append({ label: "", value: "" })}><Plus className="size-4" /> Linha</Button>
        </div>
        <div className="space-y-2">
          {specs.fields.map((f, i) => (
            <div key={f.id} className="flex gap-2">
              <Input placeholder="Nome" aria-label="Nome da especificação" className="w-1/3" {...register(`specs.${i}.label`)} />
              <Input placeholder="Valor" aria-label="Valor da especificação" {...register(`specs.${i}.value`)} />
              <Button variant="ghost" size="icon" className="size-12" aria-label="Remover" onClick={() => specs.remove(i)}><Trash2 className="size-4" /></Button>
            </div>
          ))}
          {!specs.fields.length && <p className="text-sm text-muted">Nenhuma especificação extra.</p>}
        </div>
      </Card>

      <Card className="grid gap-4 p-5 sm:p-7">
        <h2 className="font-semibold">SEO</h2>
        <Field label="Título para buscadores" htmlFor="seo_title" error={errors.seo_title?.message} hint="Até 70 caracteres. Vazio usa o nome do produto.">
          <Input id="seo_title" maxLength={70} {...register("seo_title")} />
        </Field>
        <Field label="Descrição para buscadores" htmlFor="seo_description" error={errors.seo_description?.message} hint="Até 170 caracteres.">
          <Textarea id="seo_description" maxLength={170} rows={2} {...register("seo_description")} />
        </Field>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-ice/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Button type="submit" loading={pending}>{product ? "Salvar alterações" : "Criar produto"}</Button>
        {product && <Button variant="ghost" className="ml-auto text-danger" onClick={remove} disabled={pending}><Trash2 className="size-4" /> Excluir produto</Button>}
      </div>
    </form>
  );
}
