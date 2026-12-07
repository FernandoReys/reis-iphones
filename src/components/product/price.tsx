import { formatPrice } from "@/utils/format";
import { installmentPlan } from "@/features/catalog/pricing";
import { cn } from "@/utils/cn";

export function Price({
  priceCents,
  originalCents,
  size = "md",
  showInstallments = true,
  prefix,
  className,
}: {
  priceCents: number;
  originalCents?: number | null;
  size?: "sm" | "md" | "lg";
  showInstallments?: boolean;
  prefix?: string;
  className?: string;
}) {
  const plan = installmentPlan(priceCents);
  const hasDiscount = originalCents && originalCents > priceCents;
  return (
    <div className={cn("space-y-0.5", className)}>
      {hasDiscount && (
        <p className={cn("text-muted line-through", size === "lg" ? "text-sm" : "text-xs")}>
          {formatPrice(originalCents)}
        </p>
      )}
      <p
        className={cn(
          "font-semibold tracking-tight text-ink tabular-nums",
          size === "sm" && "text-base",
          size === "md" && "text-xl",
          size === "lg" && "text-3xl sm:text-4xl",
        )}
      >
        {prefix && <span className="mr-1 text-sm font-normal text-muted">{prefix}</span>}
        {formatPrice(priceCents)}
      </p>
      {showInstallments && plan.count > 1 && (
        <p className={cn("text-muted", size === "lg" ? "text-sm" : "text-xs")}>
          ou {plan.count}x de {formatPrice(plan.valueCents)} sem juros no cartão
        </p>
      )}
    </div>
  );
}
