import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/utils/cn";

const styles = {
  info: { box: "bg-brand-soft text-ink", icon: Info, iconClass: "text-brand" },
  success: { box: "bg-success-soft text-ink", icon: CheckCircle2, iconClass: "text-success" },
  error: { box: "bg-red-50 text-ink", icon: AlertCircle, iconClass: "text-danger" },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof styles;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const s = styles[tone];
  const Icon = s.icon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-2xl p-4 text-sm", s.box, className)}>
      <Icon className={cn("mt-0.5 size-5 shrink-0", s.iconClass)} aria-hidden />
      <div className="space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-muted">{children}</div>}
      </div>
    </div>
  );
}
