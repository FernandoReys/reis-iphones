"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { subscribeNewsletter } from "@/features/newsletter/actions";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  if (state?.ok) {
    return (
      <p className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm text-white" role="status">
        <Check className="size-4 text-emerald-400" /> Inscrição confirmada. Obrigado!
      </p>
    );
  }
  return (
    <form action={action} className="w-full max-w-md">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">Seu e-mail</label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="seu@email.com"
          className="h-12 flex-1 rounded-full border border-white/15 bg-white/10 px-5 text-sm text-white placeholder:text-white/50 focus:border-white/40 focus:outline-none"
        />
        <Button type="submit" loading={pending} size="md" className="h-12">
          Quero receber
        </Button>
      </div>
      {state && !state.ok && <p className="mt-2 text-sm text-red-300" role="alert">{state.error}</p>}
    </form>
  );
}
