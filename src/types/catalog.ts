export type ProductCondition = "new" | "used";
export type ConservationGrade = "excellent" | "very_good" | "good";
export type ArtStyle = "standard" | "pro" | "air";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  color_name: string;
  color_hex: string;
  storage_gb: number;
  condition: ProductCondition;
  conservation: ConservationGrade | null;
  battery_health: number | null;
  price_cents: number;
  promo_price_cents: number | null;
  stock: number;
  warranty_months: number;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  color_name: string | null;
  sort_order: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  category: Pick<Category, "id" | "name" | "slug"> | null;
  name: string;
  slug: string;
  model: string;
  description: string;
  specs: ProductSpec[];
  art_style: ArtStyle;
  is_featured: boolean;
  is_new_release: boolean;
  is_on_sale: boolean;
  status: "active" | "draft";
  sales_count: number;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface Review {
  id: string;
  product_id: string;
  rating: number;
  title: string | null;
  comment: string;
  author_name: string;
  created_at: string;
  product?: { name: string; slug: string } | null;
}
