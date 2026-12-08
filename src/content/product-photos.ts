import type { ProductImage } from "@/types/catalog";

/**
 * Fotos reais dos aparelhos (public/images/iphones), por produto e cor.
 * Usadas quando o produto não tem imagens cadastradas pelo painel.
 * Cores sem foto aqui ficam com estoque zerado no catálogo de exemplo
 * ("available": false em supabase/seed/catalog.source.json).
 */
const PHOTOS: Record<string, Record<string, string>> = {
  "iphone-17-pro-max": {
    "Laranja-cósmico": "iphone17promax-laranja.jpg",
  },
  "iphone-17-pro": {
    "Laranja-cósmico": "iphone17pro-laranja.jpg",
  },
  "iphone-air": {
    "Preto-espacial": "iphoneair-preto.jpg",
    "Branco-nuvem": "iphoneair-branco.jpg",
  },
  "iphone-16-pro": {
    "Titânio-preto": "iphone16pro-preto.jpg",
    "Titânio-branco": "iphone16pro-branco.jpg",
    "Titânio-natural": "iphone16pro-natural.jpg",
    "Titânio-deserto": "iphone16pro-desert.jpg",
  },
  "iphone-16": {
    Preto: "iphone16-preto.jpg",
    Branco: "iphone16-branco.jpg",
    Rosa: "iphone16-rosa.jpg",
    "Verde-acinzentado": "iphone16-verde.jpg",
    Ultramarino: "iphone16-azul.jpg",
  },
  "iphone-15": {
    Preto: "iphone15-preto.jpg",
    Azul: "iphone15-azul.jpg",
    Verde: "iphone15-verde.jpg",
    Amarelo: "iphone15-amarelo.jpg",
    Rosa: "iphone15-rosa.jpg",
  },
  "iphone-13": {
    "Meia-noite": "iphone13-preto.jpg",
    Estelar: "iphone13-estelar.jpg",
    Azul: "iphone13-azul.jpg",
    Rosa: "iphone13-rosa.jpg",
    Verde: "iphone13-verde.jpg",
  },
};

export function localProductPhotos(slug: string, name: string): ProductImage[] {
  const photos = PHOTOS[slug];
  if (!photos) return [];
  return Object.entries(photos).map(([color, file], i) => ({
    id: `local:${slug}:${i}`,
    url: `/images/iphones/${file}`,
    alt: `${name} ${color}`,
    color_name: color,
    sort_order: i,
  }));
}
