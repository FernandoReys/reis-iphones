/** Aceita apenas caminhos internos ("/conta"), nunca URLs externas ("//site", "https://"). */
export function safeNext(next: string | null | undefined, fallback = "/conta") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
