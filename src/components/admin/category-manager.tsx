"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Pencil, Trash2 } from "lucide-react";
import { deleteCategory, saveCategory } from "@/features/admin/actions";
import type { CategoryFormInput } from "@/features/admin/schemas";
import type { Category } from "@/types/catalog";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Table } from "./ui";
import { slugify } from "@/utils/format";

export function CategoryManager({ categories }: { categories: (Category & { products: number })[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, setValue, getValues } = useForm<CategoryFormInput>({ defaultValues: { sort_order: categories.length + 1 } });

  const edit = (c: Category | null) => {
    setEditing(c);
    reset(c ? { name: c.name, slug: c.slug, description: c.description ?? "", sort_order: c.sort_order } : { name: "", slug: "", description: "", sort_order: categories.length + 1 });
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Erro");
      else after?.();
      router.refresh();
    });

  return (
    <div className="space-y-6">
      {error && <Alert tone="error">{error}</Alert>}
      <Card className="p-5 sm:p-7">
        <h2 className="mb-4 font-semibold">{editing ? `Editar “${editing.name}”` : "Nova categoria"}</h2>
        <form className="grid gap-4 sm:grid-cols-4" onSubmit={handleSubmit((v) => run(() => saveCategory(v, editing?.id), () => edit(null)))}>
          <Field label="Nome" htmlFor="name"><Input id="name" required {...register("name", { onBlur: (e) => !getValues("slug") && setValue("slug", slugify(e.target.value)) })} /></Field>
          <Field label="Slug" htmlFor="slug"><Input id="slug" required {...register("slug")} /></Field>
          <Field label="Ordem" htmlFor="sort_order"><Input id="sort_order" inputMode="numeric" {...register("sort_order")} /></Field>
          <Field label="Descrição" htmlFor="description"><Input id="description" {...register("description")} /></Field>
          <div className="flex gap-2 sm:col-span-4">
            <Button type="submit" loading={pending}>{editing ? "Salvar" : "Criar categoria"}</Button>
            {editing && <Button variant="ghost" onClick={() => edit(null)}>Cancelar</Button>}
          </div>
        </form>
      </Card>
      <Table>
        <thead><tr><th>Ordem</th><th>Categoria</th><th>Slug</th><th>Produtos</th><th /></tr></thead>
        <tbody>
          {categories.map((c) => (
            <tr key={c.id}>
              <td className="text-muted">{c.sort_order}</td>
              <td className="font-medium">{c.name}</td>
              <td className="font-mono text-xs text-muted">{c.slug}</td>
              <td>{c.products}</td>
              <td className="space-x-3 text-right">
                <button aria-label={`Editar ${c.name}`} onClick={() => edit(c)} className="text-muted hover:text-ink"><Pencil className="size-4" /></button>
                <button aria-label={`Excluir ${c.name}`} disabled={pending} onClick={() => window.confirm(`Excluir a categoria ${c.name}? Os produtos ficam sem categoria.`) && run(() => deleteCategory(c.id))} className="text-muted hover:text-danger"><Trash2 className="size-4" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
