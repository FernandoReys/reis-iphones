import type { MetadataRoute } from "next";
import { storeConfig } from "@/config/store";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/conta", "/checkout", "/carrinho", "/pedido", "/api", "/auth", "/entrar", "/cadastro"],
    },
    sitemap: `${storeConfig.url}/sitemap.xml`,
    host: storeConfig.url,
  };
}
