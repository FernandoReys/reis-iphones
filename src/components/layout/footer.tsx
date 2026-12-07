import Link from "next/link";
import { Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { storeConfig, whatsappLink } from "@/config/store";
import { LogoMark } from "./logo";

const columns = [
  {
    title: "Comprar",
    links: [
      { href: "/produtos", label: "Todos os iPhones" },
      { href: "/produtos?condicao=new", label: "iPhones novos" },
      { href: "/produtos?condicao=used", label: "Seminovos revisados" },
      { href: "/produtos?ofertas=1", label: "Ofertas" },
    ],
  },
  {
    title: "Ajuda",
    links: [
      { href: "/como-comprar", label: "Como comprar" },
      { href: "/garantia", label: "Garantia" },
      { href: "/trocas-e-devolucoes", label: "Trocas e devoluções" },
      { href: "/contato", label: "Contato" },
    ],
  },
  {
    title: "Sua conta",
    links: [
      { href: "/conta", label: "Minha conta" },
      { href: "/conta/pedidos", label: "Meus pedidos" },
      { href: "/carrinho", label: "Carrinho" },
    ],
  },
  {
    title: "Institucional",
    links: [
      { href: "/sobre", label: "Sobre a Reis iPhones" },
      { href: "/privacidade", label: "Privacidade" },
      { href: "/termos", label: "Termos de uso" },
    ],
  },
];

export function Footer() {
  const wa = whatsappLink("Olá! Vim pelo site da Reis iPhones.");
  return (
    <footer className="mt-24 border-t border-line bg-white pb-24 lg:pb-0">
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[1.2fr_2fr]">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight">Reis iPhones</span>
          </div>
          <p className="max-w-sm text-sm text-muted">{storeConfig.tagline}</p>
          <ul className="space-y-2.5 text-sm text-muted">
            {storeConfig.address && (
              <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" /> {storeConfig.address}</li>
            )}
            {storeConfig.hours && (
              <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" /> {storeConfig.hours}</li>
            )}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="flex gap-2 hover:text-ink">
                  <MessageCircle className="mt-0.5 size-4 shrink-0" /> WhatsApp
                </a>
              </li>
            )}
            {storeConfig.email && (
              <li>
                <a href={`mailto:${storeConfig.email}`} className="flex gap-2 hover:text-ink">
                  <Mail className="mt-0.5 size-4 shrink-0" /> {storeConfig.email}
                </a>
              </li>
            )}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-ink">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-muted transition hover:text-ink">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} Reis iPhones{storeConfig.cnpj ? ` · CNPJ ${storeConfig.cnpj}` : ""}. Pagamento
            presencial: Pix, cartão ou dinheiro.
          </p>
          <p>iPhone é marca registrada da Apple Inc. A Reis iPhones é uma revenda independente.</p>
        </div>
      </div>
    </footer>
  );
}
