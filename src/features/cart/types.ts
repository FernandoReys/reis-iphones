export interface CartLine {
  variantId: string;
  quantity: number;
}

export interface CartItemView {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  artStyle: "standard" | "pro" | "air";
  imageUrl: string | null;
  colorName: string;
  colorHex: string;
  storageGb: number;
  condition: "new" | "used";
  label: string;
  unitPriceCents: number;
  originalPriceCents: number;
  quantity: number;
  stock: number;
  available: boolean;
}

export const MAX_QTY_PER_ITEM = 10;
