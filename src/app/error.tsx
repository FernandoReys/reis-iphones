"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Algo deu errado</h1>
      <p className="mt-3 text-muted">Tivemos um problema ao carregar esta página. Tente novamente em instantes.</p>
      {error.digest && <p className="mt-2 text-xs text-muted">Código: {error.digest}</p>}
      <Button className="mt-8" onClick={reset}>Tentar novamente</Button>
    </div>
  );
}
