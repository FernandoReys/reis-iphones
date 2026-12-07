import type { Metadata } from "next";
import { CartPage } from "@/components/cart/cart-page";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default function Page() {
  return (
    <div className="container-page pt-8 sm:pt-12">
      <h1 className="mb-8 text-3xl font-semibold tracking-tight sm:text-4xl">Carrinho</h1>
      <CartPage />
    </div>
  );
}
