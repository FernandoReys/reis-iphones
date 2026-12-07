import { cn } from "@/utils/cn";

/**
 * Entrada suave ao rolar a página, feita só com CSS (scroll-driven animations).
 * Em navegadores sem suporte o conteúdo aparece normalmente: nada fica escondido
 * para buscadores ou leitores de tela.
 */
export function Reveal({ children, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return <div className={cn("reveal", className)}>{children}</div>;
}
