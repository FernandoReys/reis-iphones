import Link from "next/link";
import type { Product } from "@/types/catalog";
import { cheapestVariant, discountPercent, effectivePrice, isInStock } from "@/features/catalog/pricing";
import { Badge } from "@/components/ui/badge";
import { Price } from "./price";
import { ProductVisual } from "./product-visual";
import { cn } from "@/utils/cn";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const variant = cheapestVariant(product);
  const inStock = isInStock(product);
  const colors = [...new Map(product.variants.filter((v) => v.is_active).map((v) => [v.color_name, v.color_hex]))];
  const conditions = new Set(product.variants.filter((v) => v.is_active).map((v) => v.condition));
  const image = product.images[0];
  const discount = variant ? discountPercent(variant) : 0;

  return (
    <Link
      href={`/produtos/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-[4/5] bg-gradient-to-b from-ice to-white">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          <ProductVisual
            imageUrl={image?.url}
            alt={image?.alt || product.name}
            color={variant?.color_hex ?? "#d1d5db"}
            style={product.art_style}
            priority={priority}
          />
        </div>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_new_release && <Badge tone="dark">Lançamento</Badge>}
          {discount > 0 && <Badge tone="success">-{discount}%</Badge>}
          {conditions.has("used") && <Badge tone="neutral" className="bg-white/90 backdrop-blur">Seminovo disponível</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div>
          <h3 className="text-[15px] font-semibold text-ink sm:text-base">{product.name}</h3>
          <div className="mt-2 flex items-center gap-1.5" aria-label={`${colors.length} cores`}>
            {colors.slice(0, 6).map(([name, hex]) => (
              <span
                key={name}
                title={name}
                className="size-3.5 rounded-full ring-1 ring-black/10"
                style={{ backgroundColor: hex }}
              />
            ))}
            {colors.length > 6 && <span className="text-xs text-muted">+{colors.length - 6}</span>}
          </div>
        </div>
        <div className="mt-auto">
          {variant ? (
            <Price
              priceCents={effectivePrice(variant)}
              originalCents={variant.promo_price_cents ? variant.price_cents : null}
              prefix="a partir de"
              size="sm"
            />
          ) : null}
          <p className={cn("mt-2 text-xs font-medium", inStock ? "text-success" : "text-muted")}>
            {inStock ? "Em estoque" : "Esgotado no momento"}
          </p>
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
