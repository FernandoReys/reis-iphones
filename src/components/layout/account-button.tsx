"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/utils/cn";

export function AccountButton({ className }: { className?: string }) {
  const session = useSession();
  const loggedIn = session.status === "authenticated";
  return (
    <Link
      href={loggedIn ? "/conta" : "/entrar"}
      aria-label={loggedIn ? "Minha conta" : "Entrar ou criar conta"}
      className={cn("relative grid size-10 place-items-center rounded-full text-ink transition hover:bg-ink/5", className)}
    >
      <UserRound className="size-[21px]" strokeWidth={1.8} />
      {loggedIn && <span className="absolute right-2 top-2 size-2 rounded-full bg-success ring-2 ring-white" />}
    </Link>
  );
}
