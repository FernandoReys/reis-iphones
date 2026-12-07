"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfile } from "@/features/account/actions";
import { profileSchema, type ProfileInput } from "@/features/account/schemas";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/field";
import { formatPhone } from "@/utils/format";

function formatCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function ProfileForm({ email, defaults }: { email: string; defaults: ProfileInput }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { ...defaults, phone: formatPhone(defaults.phone ?? ""), cpf: formatCpf(defaults.cpf ?? "") },
  });

  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => start(async () => {
      const r = await updateProfile(v);
      setMsg(r.ok ? { ok: true, text: "Dados salvos." } : { ok: false, text: r.error });
    }))}>
      {msg && <Alert className="sm:col-span-2" tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
      <Field className="sm:col-span-2" label="E-mail" htmlFor="email" hint="Para trocar o e-mail, fale com a loja.">
        <Input id="email" value={email} disabled readOnly />
      </Field>
      <Field className="sm:col-span-2" label="Nome completo" htmlFor="fullName" error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" {...register("fullName")} />
      </Field>
      <Field label="Celular" htmlFor="phone" error={errors.phone?.message}>
        <Input id="phone" type="tel" autoComplete="tel-national" {...register("phone", { onChange: (e) => (e.target.value = formatPhone(e.target.value)) })} />
      </Field>
      <Field label="CPF (para nota fiscal)" htmlFor="cpf" error={errors.cpf?.message}>
        <Input id="cpf" inputMode="numeric" {...register("cpf", { onChange: (e) => (e.target.value = formatCpf(e.target.value)) })} />
      </Field>
      <div className="sm:col-span-2"><Button type="submit" loading={pending}>Salvar alterações</Button></div>
    </form>
  );
}
