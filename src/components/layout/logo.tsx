import Link from "next/link";
import { cn } from "@/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" fill="#111827" />
      <rect x="10" y="6.5" width="12" height="19" rx="3.2" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16" cy="22.2" r="1" fill="#2563EB" />
      <path d="M13.4 11.2h3.1a1.9 1.9 0 0 1 0 3.8h-3.1v-3.8Zm0 3.8 3.6 3.6" fill="none" stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label="Reis iPhones, página inicial">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-ink">
        Reis <span className="font-normal text-muted">iPhones</span>
      </span>
    </Link>
  );
}
