"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteAddress, saveAddress, setDefaultAddress } from "@/features/account/actions";
import { addressFormSchema, type AddressFormInput } from "@/features/account/schemas";
import { UF } from "@/features/checkout/schema";
import { getShippingQuote } from "@/features/cart/actions";
import type { Address } from "@/types/order";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, EmptyState } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/field";
import { formatCep } from "@/utils/format";

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Address | "new" | null>(addresses.length ? null : "new");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Erro");
      router.refresh();
    });

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {addresses.length === 0 && editing !== "new" && (
        <EmptyState icon={<MapPin className="size-6" />} title="Nenhum endereço salvo" />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {addresses.map((a) => (
          <Card key={a.id} className="flex flex-col p-5">
            <div className="flex items-center gap-2">
              <p className="font-semibold">{a.label}</p>
              {a.is_default && <Badge tone="info">Padrão</Badge>}
            </div>
            <p className="mt-2 text-sm text-muted">
              {a.recipient}<br />{a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""}<br />{a.district}, {a.city}/{a.state} · {formatCep(a.cep)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditing(a)}><Pencil className="size-3.5" /> Editar</Button>
              {!a.is_default && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setDefaultAddress(a.id))}><Star className="size-3.5" /> Tornar padrão</Button>}
              <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => run(() => deleteAddress(a.id))}><Trash2 className="size-3.5" /> Excluir</Button>
            </div>
          </Card>
        ))}
      </div>
      {editing ? (
        <AddressForm
          key={editing === "new" ? "new" : editing.id}
          address={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      ) : (
        <Button variant="outline" onClick={() => setEditing("new")}><Plus className="size-4" /> Adicionar endereço</Button>
      )}
    </div>
  );
}

function AddressForm({ address, onCancel, onSaved }: { address: Address | null; onCancel: () => void; onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<AddressFormInput>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: address
      ? { ...address, cep: formatCep(address.cep), complement: address.complement ?? "", state: address.state as (typeof UF)[number], isDefault: address.is_default }
      : { label: "Casa", isDefault: false },
  });

  const autofill = async (cep: string) => {
    if (cep.replace(/\D/g, "").length !== 8) return;
    const r = await getShippingQuote(cep, []);
    if (!r.ok) return;
    const a = r.data.address;
    if (a.street) setValue("street", a.street);
    if (a.district) setValue("district", a.district);
    setValue("city", a.city);
    setValue("state", a.state as (typeof UF)[number]);
  };

  return (
    <Card className="p-5 sm:p-7">
      <h3 className="mb-5 font-semibold">{address ? "Editar endereço" : "Novo endereço"}</h3>
      <form noValidate className="grid gap-4 sm:grid-cols-6" onSubmit={handleSubmit((v) => start(async () => {
        const r = await saveAddress(v, address?.id);
        if (r.ok) onSaved();
        else setError(r.error);
      }))}>
        {error && <Alert tone="error" className="sm:col-span-6">{error}</Alert>}
        <Field className="sm:col-span-2" label="Nome do endereço" htmlFor="label" error={errors.label?.message}><Input id="label" placeholder="Casa, Trabalho" {...register("label")} /></Field>
        <Field className="sm:col-span-4" label="Quem recebe" htmlFor="recipient" error={errors.recipient?.message}><Input id="recipient" autoComplete="name" {...register("recipient")} /></Field>
        <Field className="sm:col-span-2" label="CEP" htmlFor="cep" error={errors.cep?.message}>
          <Input id="cep" inputMode="numeric" autoComplete="postal-code" {...register("cep", { onChange: (e) => { e.target.value = formatCep(e.target.value); void autofill(e.target.value); } })} />
        </Field>
        <Field className="sm:col-span-4" label="Rua" htmlFor="street" error={errors.street?.message}><Input id="street" autoComplete="address-line1" {...register("street")} /></Field>
        <Field className="sm:col-span-2" label="Número" htmlFor="number" error={errors.number?.message}><Input id="number" {...register("number")} /></Field>
        <Field className="sm:col-span-4" label="Complemento" htmlFor="complement"><Input id="complement" placeholder="Opcional" {...register("complement")} /></Field>
        <Field className="sm:col-span-3" label="Bairro" htmlFor="district" error={errors.district?.message}><Input id="district" {...register("district")} /></Field>
        <Field className="sm:col-span-2" label="Cidade" htmlFor="city" error={errors.city?.message}><Input id="city" {...register("city")} /></Field>
        <Field className="sm:col-span-1" label="UF" htmlFor="state" error={errors.state?.message}>
          <Select id="state" {...register("state")}><option value="">UF</option>{UF.map((u) => <option key={u}>{u}</option>)}</Select>
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-6"><input type="checkbox" className="size-4 accent-brand" {...register("isDefault")} /> Usar como endereço padrão</label>
        <div className="flex gap-2 sm:col-span-6">
          <Button type="submit" loading={pending}>Salvar endereço</Button>
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        </div>
      </form>
    </Card>
  );
}
