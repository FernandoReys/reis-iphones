"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReview } from "@/features/reviews/actions";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Input, Textarea } from "@/components/ui/field";
import { cn } from "@/utils/cn";

export function ReviewForm({ productId, productSlug }: { productId: string; productSlug: string }) {
  const session = useSession();
  const [state, action, pending] = useActionState(submitReview, null);
  const [rating, setRating] = useState(0);

  if (session.status === "loading") return null;
  if (session.status === "anonymous") {
    return (
      <p className="text-sm text-muted">
        Comprou este iPhone? <Link href={`/entrar?next=/produtos/${productSlug}`} className="font-medium text-brand">Entre na sua conta</Link> para avaliar.
      </p>
    );
  }
  if (state?.ok) return <Alert tone="success" title="Obrigado pela avaliação!">Ela já aparece para outros clientes.</Alert>;

  return (
    <form action={action} className="space-y-4 rounded-3xl bg-white p-6 shadow-soft">
      <p className="font-semibold">Avaliar este produto</p>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="productSlug" value={productSlug} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Nota">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} estrela${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="p-1 transition active:scale-90">
            <Star className={cn("size-7", n <= rating ? "fill-amber-400 text-amber-400" : "text-line")} />
          </button>
        ))}
      </div>
      <Input name="title" placeholder="Título (opcional)" maxLength={80} aria-label="Título" />
      <Textarea name="comment" placeholder="Como está sendo a experiência com o aparelho?" required minLength={10} maxLength={1000} aria-label="Comentário" />
      {state && !state.ok && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" loading={pending} disabled={!rating}>Enviar avaliação</Button>
    </form>
  );
}
