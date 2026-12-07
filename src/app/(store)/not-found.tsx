import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="text-sm font-medium text-brand">Erro 404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Página não encontrada</h1>
      <p className="mt-4 max-w-md text-muted">O link pode estar desatualizado ou o produto não está mais disponível.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/produtos">Ver iPhones</ButtonLink>
        <ButtonLink href="/" variant="outline">Início</ButtonLink>
      </div>
    </div>
  );
}
