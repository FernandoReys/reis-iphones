"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/features/account/auth-actions";
import {
  forgotSchema,
  resetSchema,
  signInSchema,
  signUpSchema,
  type ForgotInput,
  type ResetInput,
  type SignInInput,
  type SignUpInput,
} from "@/features/account/schemas";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/field";

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} className="pr-12" {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar senha" : "Mostrar senha"} className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-ink">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [error, setError] = useState<string | null>(linkError ? "O link expirou ou já foi usado. Entre ou peça um novo." : null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) => start(async () => {
        setError(null);
        const r = await signIn(v, next);
        if (r && !r.ok) setError(r.error);
      }))}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label="Senha" htmlFor="password" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <div className="text-right">
        <Link href="/recuperar-senha" className="text-sm text-brand">Esqueci minha senha</Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Entrar</Button>
    </form>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  if (sent) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-12 text-brand" strokeWidth={1.5} />
        <p className="mt-4 font-semibold">Confirme seu e-mail</p>
        <p className="mt-2 text-sm text-muted">Enviamos um link de confirmação. Depois de clicar nele, sua conta estará pronta.</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) => start(async () => {
        setError(null);
        const r = await signUp(v, next);
        if (r && !r.ok) setError(r.error);
        else if (r?.ok) setSent(true);
      }))}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="Nome completo" htmlFor="fullName" error={errors.fullName?.message}>
        <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} {...register("fullName")} />
      </Field>
      <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label="Senha" htmlFor="password" error={errors.password?.message} hint="Mínimo de 8 caracteres, com letras e números.">
        <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <Field label="Confirme a senha" htmlFor="confirm" error={errors.confirm?.message}>
        <PasswordInput id="confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
      </Field>
      <p className="text-xs text-muted">
        Ao criar a conta você concorda com os <Link href="/termos" className="underline">termos</Link> e a <Link href="/privacidade" className="underline">política de privacidade</Link>.
      </p>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Criar conta</Button>
    </form>
  );
}

export function ForgotForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema) });

  if (done) {
    return <Alert tone="success" title="Verifique seu e-mail">Se existir uma conta com esse e-mail, você receberá um link para criar uma nova senha.</Alert>;
  }
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => start(async () => {
      const r = await requestPasswordReset(v);
      if (r.ok) setDone(true);
      else setError(r.error);
    }))}>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="E-mail da conta" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" {...register("email")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Enviar link</Button>
    </form>
  );
}

export function ResetForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ResetInput>({ resolver: zodResolver(resetSchema) });
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => start(async () => {
      const r = await updatePassword(v);
      if (r && !r.ok) setError(r.error);
    }))}>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="Nova senha" htmlFor="password" error={errors.password?.message} hint="Mínimo de 8 caracteres, com letras e números.">
        <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label="Confirme a nova senha" htmlFor="confirm" error={errors.confirm?.message}>
        <PasswordInput id="confirm" autoComplete="new-password" {...register("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Salvar nova senha</Button>
    </form>
  );
}
