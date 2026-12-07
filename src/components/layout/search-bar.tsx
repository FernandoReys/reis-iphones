"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { cn } from "@/utils/cn";

export function SearchBar({ className, autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");

  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        router.push(q ? `/produtos?q=${encodeURIComponent(q)}` : "/produtos");
        onDone?.();
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar iPhone, cor ou capacidade"
        aria-label="Buscar produtos"
        autoFocus={autoFocus}
        maxLength={80}
        className="h-11 w-full rounded-full border border-transparent bg-ink/[0.045] pl-10 pr-4 text-sm text-ink transition placeholder:text-muted focus:border-brand/40 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
      />
    </form>
  );
}
