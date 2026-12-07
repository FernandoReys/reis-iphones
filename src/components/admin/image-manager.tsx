"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { deleteProductImage, moveProductImage, uploadProductImage } from "@/features/admin/actions";
import type { ProductImage } from "@/types/catalog";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";

export function ImageManager({ productId, images, colors }: { productId: string; images: ProductImage[]; colors: string[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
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
    <Card className="p-5 sm:p-7">
      <h2 className="font-semibold">Imagens</h2>
      <p className="mb-4 text-sm text-muted">JPG, PNG, WEBP ou AVIF até 5 MB. Vincule a uma cor para trocar a foto ao escolher a cor na loja.</p>
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      <form
        className="grid gap-3 sm:grid-cols-[1fr_180px_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          fd.set("productId", productId);
          run(async () => {
            const r = await uploadProductImage(fd);
            if (r.ok && fileRef.current) fileRef.current.value = "";
            return r;
          });
        }}
      >
        <input ref={fileRef} name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required className="h-12 rounded-xl border border-line bg-white px-3 py-2.5 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ice file:px-3 file:py-1 file:text-sm" />
        <Select name="colorName" aria-label="Cor da imagem">
          <option value="">Todas as cores</option>
          {colors.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Input name="alt" placeholder="Texto alternativo (acessibilidade)" maxLength={160} />
        <Button type="submit" loading={pending} className="h-12"><ImagePlus className="size-4" /> Enviar</Button>
      </form>

      {images.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="relative aspect-square bg-ice">
                <Image src={img.url} alt={img.alt} fill sizes="160px" className="object-contain p-2" />
              </div>
              <div className="flex items-center justify-between gap-1 p-2">
                <span className="truncate text-xs text-muted">{img.color_name ?? "Todas"}</span>
                <div className="flex">
                  <button type="button" aria-label="Mover para a esquerda" disabled={i === 0 || pending} onClick={() => run(() => moveProductImage(img.id, -1))} className="grid size-7 place-items-center rounded-full hover:bg-ice disabled:opacity-30"><ArrowUp className="size-3.5 -rotate-90" /></button>
                  <button type="button" aria-label="Mover para a direita" disabled={i === images.length - 1 || pending} onClick={() => run(() => moveProductImage(img.id, 1))} className="grid size-7 place-items-center rounded-full hover:bg-ice disabled:opacity-30"><ArrowDown className="size-3.5 -rotate-90" /></button>
                  <button type="button" aria-label="Excluir imagem" disabled={pending} onClick={() => window.confirm("Excluir esta imagem?") && run(() => deleteProductImage(img.id))} className="grid size-7 place-items-center rounded-full text-danger hover:bg-red-50"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">Sem imagens: a loja mostra uma ilustração na cor de cada variação.</p>
      )}
    </Card>
  );
}
