import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { storeConfig } from "@/config/store";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(storeConfig.url),
  title: {
    default: "Reis iPhones | iPhones novos e seminovos com garantia",
    template: "%s | Reis iPhones",
  },
  description:
    "Reserve seu iPhone novo ou seminovo revisado na Reis iPhones. Preço e estoque atualizados, garantia e pagamento presencial por Pix, cartão ou dinheiro.",
  applicationName: storeConfig.name,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: storeConfig.name,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
