import Link from "next/link";
import { Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { storeConfig, whatsappLink } from "@/config/store";
import { LogoMark } from "./logo";
import { NewsletterForm } from "@/components/home/newsletter-form";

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
    <footer className="relative mt-24 overflow-hidden bg-[#02030a] pb-24 text-white lg:pb-0">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[420px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(37_99_235/0.18),transparent)]" />
      {/* Ofertas por e-mail: primeira faixa do rodapé, no mesmo escuro do topo do site */}
      <div className="container-page relative flex flex-col gap-6 border-b border-white/10 py-12 lg:flex-row lg:items-center lg:justify-between lg:py-14">
        <div>
          <p className="text-sm font-medium text-blue-400">Novidades por e-mail</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Ofertas antes de todo mundo</h2>
          <p className="mt-2 max-w-md text-white/60">Receba por e-mail quando chegarem lançamentos e seminovos com preço especial. Sem spam.</p>
        </div>
        <NewsletterForm />
      </div>
      <div className="container-page relative grid gap-12 py-14 lg:grid-cols-[1.2fr_2fr]">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <LogoMark className="rounded-[9px] ring-1 ring-white/15" />
            <span className="text-lg font-semibold tracking-tight">Reis iPhones</span>
          </div>
          <p className="max-w-sm text-sm text-white/55">{storeConfig.tagline}</p>
          <ul className="space-y-2.5 text-sm text-white/55">
            {storeConfig.address && (
              <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" /> {storeConfig.address}</li>
            )}
            {storeConfig.hours && (
              <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" /> {storeConfig.hours}</li>
            )}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="flex gap-2 hover:text-white">
                  <MessageCircle className="mt-0.5 size-4 shrink-0" /> WhatsApp
                </a>
              </li>
            )}
            {storeConfig.email && (
              <li>
                <a href={`mailto:${storeConfig.email}`} className="flex gap-2 hover:text-white">
                  <Mail className="mt-0.5 size-4 shrink-0" /> {storeConfig.email}
                </a>
              </li>
            )}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-white">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-white/55 transition hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/55 sm:flex-row sm:justify-between">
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
