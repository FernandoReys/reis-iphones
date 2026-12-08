"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ShieldCheck, ShoppingBag, Store, Truck, Zap } from "lucide-react";
import type { Product } from "@/types/catalog";
import {
  conditionKey,
  conditionKeyLabel,
  defaultVariant,
  optionAvailability,
  selectAttribute,
  selectionOf,
} from "@/features/catalog/variant-selection";
import { discountPercent, effectivePrice } from "@/features/catalog/pricing";
import { conservationDescription } from "@/lib/labels";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Price } from "./price";
import { DeviceArt } from "./device-art";
import { formatPrice, formatStorage } from "@/utils/format";
import { cn } from "@/utils/cn";
import { storeConfig } from "@/config/store";

export function ProductExperience({ product }: { product: Product }) {
  const router = useRouter();
  const { add, lines } = useCart();
  const variants = useMemo(() => product.variants.filter((v) => v.is_active), [product.variants]);
  const [variant, setVariant] = useState(() => defaultVariant(variants));
  const [imageIndex, setImageIndex] = useState(0);
  const [added, setAdded] = useState(false);

  const colors = useMemo(() => [...new Map(variants.map((v) => [v.color_name, v.color_hex]))], [variants]);
  const storages = useMemo(() => [...new Set(variants.map((v) => v.storage_gb))].sort((a, b) => a - b), [variants]);
  const conditions = useMemo(() => {
    const order = ["new", "used:excellent", "used:very_good", "used:good"];
    return [...new Set(variants.map(conditionKey))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }, [variants]);

  if (!variant) {
    return <p className="rounded-3xl bg-white p-8 text-muted shadow-soft">Este produto está sem variações disponíveis no momento.</p>;
  }

  const sel = selectionOf(variant);
  const avail = optionAvailability(variants, sel);
  const price = effectivePrice(variant);
  const inCart = lines.find((l) => l.variantId === variant.id)?.quantity ?? 0;
  const canAdd = variant.stock > 0 && inCart < Math.min(variant.stock, 10);
  const discount = discountPercent(variant);

  const colorImages = product.images.filter((i) => !i.color_name || i.color_name === variant.color_name);
  // Sem foto desta cor: mostra a ilustração na cor certa, nunca a foto de outra cor.
  const gallery = colorImages;
  const current = gallery[Math.min(imageIndex, gallery.length - 1)];

  const change = (c: Partial<typeof sel>) => {
    const next = selectAttribute(variants, sel, c);
    if (next) {
      setVariant(next);
      if (c.color) setImageIndex(0);
    }
  };

  const handleAdd = (goToCart: boolean) => {
    if (!canAdd) return;
    add(variant.id, 1);
    if (goToCart) {
      router.push("/carrinho");
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      {/* Galeria */}
      <div className="lg:sticky lg:top-32 lg:self-start">
        <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-gradient-to-b from-white to-ice shadow-soft">
          <AnimatePresence mode="wait">
            <motion.div
              key={current?.id ?? variant.color_name}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {current ? (
                <Image src={current.url} alt={current.alt || `${product.name} ${variant.color_name}`} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-6" loading="eager" fetchPriority="high" />
              ) : (
                <div className="flex h-full items-center justify-center py-[9%]">
                  <DeviceArt color={variant.color_hex} style={product.art_style} title={`${product.name} na cor ${variant.color_name}`} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="absolute left-4 top-4 flex gap-1.5">
            {product.is_new_release && <Badge tone="dark">Lançamento</Badge>}
            {discount > 0 && <Badge tone="success">-{discount}%</Badge>}
          </div>
        </div>
        {gallery.length > 1 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="tablist" aria-label="Imagens do produto">
            {gallery.map((img, i) => (
              <button
                key={img.id}
                role="tab"
                aria-selected={i === imageIndex}
                aria-label={`Imagem ${i + 1}`}
                onClick={() => setImageIndex(i)}
                className={cn("relative size-20 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-line transition", i === imageIndex && "ring-2 ring-ink")}
              >
                <Image src={img.url} alt="" fill sizes="80px" className="object-contain p-1.5" />
              </button>
            ))}
          </div>
        )}
        {!gallery.length && (
          <p className="mt-3 text-center text-xs text-muted">
            {variant.stock > 0
              ? "Ilustração da cor selecionada. Fotos reais da unidade sob consulta no WhatsApp."
              : "Não temos esta cor no momento."}
          </p>
        )}
      </div>

      {/* Compra */}
      <div>
        <p className="text-sm font-medium text-brand">{product.category?.name}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-[2.6rem] sm:leading-tight">{product.name}</h1>

        <div className="mt-5">
          <Price priceCents={price} originalCents={variant.promo_price_cents ? variant.price_cents : null} size="lg" />
          <p className="mt-1 text-sm text-muted">
            Preço à vista no Pix ou dinheiro. Parcelamento em até {storeConfig.installments.max}x no cartão, pago na loja.
          </p>
        </div>

        <div className="mt-8 space-y-7">
          <div>
            <p className="mb-3 text-sm font-medium">
              Cor: <span className="font-normal text-muted">{variant.color_name}</span>
            </p>
            <div className="flex flex-wrap gap-3">
              {colors.map(([name, hex]) => {
                const active = name === sel.color;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => change({ color: name })}
                    aria-label={`${name}${avail.color(name) ? "" : " (indisponível nesta configuração)"}`}
                    aria-pressed={active}
                    title={name}
                    className={cn(
                      "relative size-10 rounded-full ring-1 ring-black/10 transition hover:scale-105 active:scale-95",
                      active && "ring-2 ring-ink ring-offset-[3px]",
                      !avail.color(name) && "opacity-40",
                    )}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          </div>

          <OptionGroup label="Armazenamento">
            {storages.map((s) => (
              <OptionButton key={s} active={s === sel.storage} dim={!avail.storage(s)} onClick={() => change({ storage: s })}>
                {formatStorage(s)}
              </OptionButton>
            ))}
          </OptionGroup>

          <OptionGroup label="Condição">
            {conditions.map((k) => (
              <OptionButton key={k} active={k === sel.condition} dim={!avail.condition(k)} onClick={() => change({ condition: k })}>
                {conditionKeyLabel(k)}
              </OptionButton>
            ))}
          </OptionGroup>
          {variant.condition === "used" && variant.conservation && (
            <p className="-mt-4 text-sm text-muted">
              {conservationDescription[variant.conservation]}
              {variant.battery_health ? ` Saúde da bateria: ${variant.battery_health}%.` : ""}
            </p>
          )}
        </div>

        <div className="mt-8 rounded-3xl bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <StockLabel stock={variant.stock} />
            <span className="text-xs text-muted">SKU {variant.sku}</span>
          </div>
          <div className="mt-5 hidden gap-3 sm:flex">
            <Button size="lg" className="flex-1" disabled={!canAdd} onClick={() => handleAdd(true)}>
              <Zap className="size-4" /> Comprar agora
            </Button>
            <Button size="lg" variant="outline" className="flex-1" disabled={!canAdd} onClick={() => handleAdd(false)}>
              {added ? <Check className="size-4 text-success" /> : <ShoppingBag className="size-4" />}
              {added ? "Adicionado" : "Adicionar ao carrinho"}
            </Button>
          </div>
          {inCart > 0 && (
            <p className="mt-3 text-sm text-muted">
              Você tem {inCart} {inCart === 1 ? "unidade" : "unidades"} desta configuração no carrinho.
            </p>
          )}
          <ul className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
            <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-ink" /> <span><b className="font-medium">Garantia de {variant.warranty_months} {variant.warranty_months === 1 ? "mês" : "meses"}</b> {variant.condition === "new" ? "para aparelho novo com nota fiscal." : "da loja para este seminovo."}</span></li>
            <li className="flex gap-3"><Store className="size-5 shrink-0 text-ink" /> <span>Reserve agora e <b className="font-medium">pague na retirada</b>, por Pix, cartão ou dinheiro.</span></li>
            <li className="flex gap-3"><Truck className="size-5 shrink-0 text-ink" /> <span>Entrega com pagamento no recebimento em regiões atendidas. Calcule no carrinho.</span></li>
          </ul>
        </div>
      </div>

      {/* Barra de compra fixa no celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pt-3 pb-safe backdrop-blur-xl sm:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{variant.color_name} · {formatStorage(variant.storage_gb)}</p>
            <p className="font-semibold tabular-nums">{formatPrice(price)}</p>
          </div>
          <Button variant="outline" size="icon" className="size-12" aria-label="Adicionar ao carrinho" disabled={!canAdd} onClick={() => handleAdd(false)}>
            {added ? <Check className="size-5 text-success" /> : <ShoppingBag className="size-5" />}
          </Button>
          <Button size="lg" className="h-12 px-6" disabled={!canAdd} onClick={() => handleAdd(true)}>
            {variant.stock > 0 ? "Comprar" : "Esgotado"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function OptionButton({ active, dim, onClick, children }: { active: boolean; dim?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-12 min-w-20 rounded-2xl border px-4 text-sm font-medium transition active:scale-[0.97]",
        active ? "border-ink bg-white text-ink ring-1 ring-ink" : "border-line bg-white text-ink hover:border-ink/40",
        dim && !active && "text-muted line-through decoration-muted/50",
      )}
    >
      {children}
    </button>
  );
}

function StockLabel({ stock }: { stock: number }) {
  if (stock <= 0) return <span className="text-sm font-medium text-danger">Esgotado nesta configuração</span>;
  if (stock <= 2)
    return (
      <span className="flex items-center gap-2 text-sm font-medium text-warning">
        <span className="size-2 rounded-full bg-warning" /> {stock === 1 ? "Última unidade" : `Últimas ${stock} unidades`}
      </span>
    );
  return (
    <span className="flex items-center gap-2 text-sm font-medium text-success">
      <span className="size-2 rounded-full bg-success" /> Em estoque
    </span>
  );
}
