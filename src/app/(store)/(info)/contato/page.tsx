import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { storeConfig, whatsappLink } from "@/config/store";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contato",
  description: "Fale com a Reis iPhones pelo WhatsApp, e-mail ou visite a loja.",
  alternates: { canonical: "/contato" },
};

export default function ContactPage() {
  const wa = whatsappLink("Olá! Vim pelo site da Reis iPhones.");
  const items = [
    wa && { icon: MessageCircle, title: "WhatsApp", text: "Resposta rápida em horário comercial.", href: wa, cta: "Abrir conversa" },
    storeConfig.email && { icon: Mail, title: "E-mail", text: storeConfig.email, href: `mailto:${storeConfig.email}`, cta: "Enviar e-mail" },
    storeConfig.address && { icon: MapPin, title: "Loja", text: storeConfig.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeConfig.address)}`, cta: "Ver no mapa" },
    storeConfig.hours && { icon: Clock, title: "Horário", text: storeConfig.hours },
  ].filter(Boolean) as { icon: typeof Mail; title: string; text: string; href?: string; cta?: string }[];

  return (
    <div className="container-page max-w-4xl pt-10 sm:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Fale com a gente</h1>
      <p className="mt-4 text-lg text-muted">Tire dúvidas sobre modelos, estado dos seminovos, retirada e pagamento.</p>
      {items.length ? (
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {items.map((i) => (
            <Card key={i.title} className="p-6">
              <i.icon className="size-6 text-brand" />
              <h2 className="mt-4 font-semibold">{i.title}</h2>
              <p className="mt-1 text-muted">{i.text}</p>
              {i.href && (
                <a href={i.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-medium text-brand">{i.cta}</a>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <p className="mt-10 rounded-3xl bg-white p-6 text-muted shadow-soft">Os canais de contato serão exibidos aqui assim que forem configurados.</p>
      )}
    </div>
  );
}
