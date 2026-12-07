import { cn } from "@/utils/cn";

const tones = {
  neutral: "bg-ink/5 text-ink",
  info: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  warning: "bg-amber-50 text-warning",
  danger: "bg-red-50 text-danger",
  dark: "bg-ink text-white",
} as const;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: keyof typeof tones;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
