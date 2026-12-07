"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { createCoupon, deleteCoupon, toggleCoupon } from "@/features/admin/actions";
import type { CouponFormInput } from "@/features/admin/schemas";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/field";
import { Table } from "./ui";
import { formatDate, formatPrice } from "@/utils/format";

export interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_subtotal_cents: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

export function CouponManager({ coupons }: { coupons: CouponRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(coupons.length === 0);
  const [pending, start] = useTransition();
  const { register, handleSubmit, reset, watch } = useForm<CouponFormInput>({ defaultValues: { discount_type: "percent" } });
  const type = watch("discount_type");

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
      {showForm ? (
        <Card className="p-5 sm:p-7">
          <h2 className="mb-4 font-semibold">Novo cupom</h2>
          {/* Valida no servidor (createCoupon) com o schema completo. */}
          <form className="grid gap-4 sm:grid-cols-4" onSubmit={handleSubmit((v) => run(() => createCoupon(v), () => { reset({ discount_type: "percent" }); setShowForm(false); }))}>
            <Field label="Código" htmlFor="code"><Input id="code" className="uppercase" required {...register("code")} /></Field>
            <Field label="Tipo" htmlFor="discount_type">
              <Select id="discount_type" {...register("discount_type")}>
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
              </Select>
            </Field>
            <Field label={type === "percent" ? "Desconto (%)" : "Desconto (R$)"} htmlFor="discount_value"><Input id="discount_value" inputMode="decimal" required {...register("discount_value")} /></Field>
            <Field label="Compra mínima (R$)" htmlFor="min_subtotal"><Input id="min_subtotal" inputMode="decimal" placeholder="0" {...register("min_subtotal")} /></Field>
            <Field label="Limite de usos" htmlFor="max_uses"><Input id="max_uses" inputMode="numeric" placeholder="Ilimitado" {...register("max_uses")} /></Field>
            <Field label="Início" htmlFor="starts_at"><Input id="starts_at" type="datetime-local" {...register("starts_at")} /></Field>
            <Field label="Fim" htmlFor="ends_at"><Input id="ends_at" type="datetime-local" {...register("ends_at")} /></Field>
            <Field label="Descrição interna" htmlFor="description"><Input id="description" {...register("description")} /></Field>
            <div className="flex gap-2 sm:col-span-4">
              <Button type="submit" loading={pending}>Criar cupom</Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Button>
            </div>
          </form>
        </Card>
      ) : (
        <Button variant="outline" onClick={() => setShowForm(true)}><Plus className="size-4" /> Novo cupom</Button>
      )}

      {coupons.length > 0 && (
        <Table>
          <thead><tr><th>Código</th><th>Desconto</th><th>Mínimo</th><th>Usos</th><th>Validade</th><th>Status</th><th /></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><span className="font-mono font-medium">{c.code}</span>{c.description && <p className="text-xs text-muted">{c.description}</p>}</td>
                <td>{c.discount_type === "percent" ? `${c.discount_value}%` : formatPrice(c.discount_value)}</td>
                <td className="text-muted">{c.min_subtotal_cents ? formatPrice(c.min_subtotal_cents) : "—"}</td>
                <td className="tabular-nums">{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ""}</td>
                <td className="text-xs text-muted">{c.starts_at ? formatDate(c.starts_at) : "—"} até {c.ends_at ? formatDate(c.ends_at) : "—"}</td>
                <td>
                  <button onClick={() => run(() => toggleCoupon(c.id, !c.is_active))} disabled={pending}>
                    <Badge tone={c.is_active ? "success" : "neutral"}>{c.is_active ? "Ativo" : "Inativo"}</Badge>
                  </button>
                </td>
                <td className="text-right">
                  <button aria-label={`Excluir ${c.code}`} className="text-muted hover:text-danger" disabled={pending} onClick={() => window.confirm(`Excluir o cupom ${c.code}?`) && run(() => deleteCoupon(c.id))}>
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
