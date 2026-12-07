"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { OrderStatus, PaymentMethod } from "@/types/order";
import {
  categorySchema,
  couponSchema,
  productSchema,
  type CategoryFormInput,
  type CouponFormInput,
  type ProductFormInput,
} from "./schemas";

/** Toda ação administrativa revalida o papel no servidor. O banco confere de novo via RLS. */
async function adminClient() {
  const user = await getCurrentUser();
  if (!user?.isAdmin) return null;
  return { user, supabase: await createClient() };
}

const denied = { ok: false as const, error: "Acesso restrito a administradores." };
const uuid = z.uuid();

function refreshCatalog(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/produtos/${slug}`);
}

function dbError(error: { code?: string; message: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "Já existe um registro com este identificador (slug, SKU ou código).";
  if (error.code === "23503") return "Este registro está em uso por outros dados.";
  return fallback;
}

// ---------------------------------------------------------------------------
// Produtos
// ---------------------------------------------------------------------------
export async function saveProduct(input: ProductFormInput, productId?: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revise os campos.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  if (productId && !uuid.safeParse(productId).success) return { ok: false, error: "Produto inválido." };
  const { variants, ...product } = parsed.data;
  const { supabase } = ctx;

  const { data: saved, error } = productId
    ? await supabase.from("products").update(product).eq("id", productId).select("id").single()
    : await supabase.from("products").insert(product).select("id").single();
  if (error || !saved) return { ok: false, error: dbError(error, "Não foi possível salvar o produto.") };
  const id = saved.id as string;

  // Sincroniza variações: atualiza as existentes, cria as novas e remove as excluídas.
  const { data: existing } = await supabase.from("product_variants").select("id").eq("product_id", id);
  const keep = new Set(variants.filter((v) => v.id).map((v) => v.id));
  const toDelete = (existing ?? []).map((v) => v.id as string).filter((vid) => !keep.has(vid));
  if (toDelete.length) {
    const { error: delErr } = await supabase.from("product_variants").delete().in("id", toDelete);
    if (delErr) return { ok: false, error: dbError(delErr, "Não foi possível remover variações.") };
  }

  for (const v of variants) {
    const row = {
      product_id: id,
      sku: v.sku,
      color_name: v.color_name,
      color_hex: v.color_hex,
      storage_gb: v.storage_gb,
      condition: v.condition,
      conservation: v.conservation,
      battery_health: v.battery_health,
      price_cents: v.price,
      promo_price_cents: v.promo_price,
      stock: v.stock,
      warranty_months: v.warranty_months,
      is_active: v.is_active,
    };
    const { error: vErr } = v.id
      ? await supabase.from("product_variants").update(row).eq("id", v.id).eq("product_id", id)
      : await supabase.from("product_variants").insert(row);
    if (vErr) return { ok: false, error: `Variação ${v.sku}: ${dbError(vErr, "não foi possível salvar.")}` };
  }

  refreshCatalog(product.slug);
  revalidatePath("/admin/produtos");
  return { ok: true, data: { id } };
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(productId).success) return { ok: false, error: "Produto inválido." };
  const { supabase } = ctx;
  const { data: images } = await supabase.from("product_images").select("storage_path").eq("product_id", productId);
  const { error } = await supabase.from("products").delete().eq("id", productId);
  if (error) return { ok: false, error: dbError(error, "Não foi possível excluir.") };
  const paths = (images ?? []).map((i) => i.storage_path as string).filter(Boolean);
  if (paths.length) await supabase.storage.from("product-images").remove(paths);
  refreshCatalog();
  revalidatePath("/admin/produtos");
  return { ok: true };
}

export async function updateVariantStock(variantId: string, stock: number, priceReais?: number): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = z.object({ id: z.uuid(), stock: z.number().int().min(0).max(100000), price: z.number().positive().max(1_000_000).optional() })
    .safeParse({ id: variantId, stock, price: priceReais });
  if (!parsed.success) return { ok: false, error: "Valores inválidos." };
  const update: Record<string, number> = { stock: parsed.data.stock };
  if (parsed.data.price) update.price_cents = Math.round(parsed.data.price * 100);
  const { error } = await ctx.supabase.from("product_variants").update(update).eq("id", parsed.data.id);
  if (error) return { ok: false, error: error.code === "23514" ? "O preço promocional ficaria maior que o preço. Ajuste no produto." : "Não foi possível atualizar." };
  refreshCatalog();
  revalidatePath("/admin/produtos");
  return { ok: true };
}

const MAX_IMAGE = 5 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function uploadProductImage(formData: FormData): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const productId = String(formData.get("productId") ?? "");
  const colorName = String(formData.get("colorName") ?? "") || null;
  const alt = String(formData.get("alt") ?? "").slice(0, 160);
  const file = formData.get("file");
  if (!uuid.safeParse(productId).success) return { ok: false, error: "Produto inválido." };
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Selecione uma imagem." };
  if (file.size > MAX_IMAGE) return { ok: false, error: "A imagem deve ter até 5 MB." };
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { ok: false, error: "Use JPG, PNG, WEBP ou AVIF." };

  const { supabase } = ctx;
  const path = `${productId}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (upErr) return { ok: false, error: "Falha ao enviar a imagem." };
  const { data: pub } = supabase.storage.from("product-images").getPublicUrl(path);

  const { count } = await supabase.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  const { error } = await supabase.from("product_images").insert({
    product_id: productId,
    url: pub.publicUrl,
    storage_path: path,
    alt,
    color_name: colorName,
    sort_order: count ?? 0,
  });
  if (error) {
    await supabase.storage.from("product-images").remove([path]);
    return { ok: false, error: "Falha ao registrar a imagem." };
  }
  refreshCatalog();
  revalidatePath(`/admin/produtos/${productId}`);
  return { ok: true };
}

export async function deleteProductImage(imageId: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(imageId).success) return { ok: false, error: "Imagem inválida." };
  const { supabase } = ctx;
  const { data: img } = await supabase.from("product_images").select("storage_path, product_id").eq("id", imageId).maybeSingle();
  const { error } = await supabase.from("product_images").delete().eq("id", imageId);
  if (error) return { ok: false, error: "Não foi possível excluir a imagem." };
  if (img?.storage_path) await supabase.storage.from("product-images").remove([img.storage_path]);
  refreshCatalog();
  if (img?.product_id) revalidatePath(`/admin/produtos/${img.product_id}`);
  return { ok: true };
}

export async function moveProductImage(imageId: string, direction: -1 | 1): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(imageId).success) return { ok: false, error: "Imagem inválida." };
  const { supabase } = ctx;
  const { data: img } = await supabase.from("product_images").select("product_id").eq("id", imageId).maybeSingle();
  if (!img) return { ok: false, error: "Imagem não encontrada." };
  const { data: all } = await supabase.from("product_images").select("id").eq("product_id", img.product_id).order("sort_order").order("created_at");
  const ids = (all ?? []).map((r) => r.id as string);
  const i = ids.indexOf(imageId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((id, idx) => supabase.from("product_images").update({ sort_order: idx }).eq("id", id)));
  refreshCatalog();
  revalidatePath(`/admin/produtos/${img.product_id}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------
const statusEnum = z.enum(["pending", "confirmed", "ready_for_pickup", "shipped", "delivered", "canceled"]);

export async function updateOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = z.object({ id: z.uuid(), status: statusEnum, note: z.string().max(300).optional() }).safeParse({ id: orderId, status, note });
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { error } = await ctx.supabase.rpc("admin_update_order_status", {
    p_order_id: parsed.data.id,
    p_status: parsed.data.status,
    p_note: parsed.data.note ?? null,
  });
  if (error) return { ok: false, error: error.message || "Não foi possível atualizar o pedido." };
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  refreshCatalog();
  return { ok: true };
}

export async function registerInStorePayment(orderId: string, method: PaymentMethod): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = z.object({ id: z.uuid(), method: z.enum(["pix_in_store", "card_in_store", "cash_in_store"]) }).safeParse({ id: orderId, method });
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { error } = await ctx.supabase.rpc("admin_register_in_store_payment", { p_order_id: parsed.data.id, p_method: parsed.data.method });
  if (error) return { ok: false, error: error.message || "Não foi possível registrar o pagamento." };
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/admin");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Cupons
// ---------------------------------------------------------------------------
export async function createCoupon(input: CouponFormInput): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revise os campos." };
  const { min_subtotal, ...c } = parsed.data;
  const { error } = await ctx.supabase.from("coupons").insert({ ...c, min_subtotal_cents: min_subtotal });
  if (error) return { ok: false, error: dbError(error, "Não foi possível criar o cupom.") };
  revalidatePath("/admin/cupons");
  return { ok: true };
}

export async function toggleCoupon(id: string, active: boolean): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(id).success) return { ok: false, error: "Cupom inválido." };
  const { error } = await ctx.supabase.from("coupons").update({ is_active: active }).eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar." };
  revalidatePath("/admin/cupons");
  return { ok: true };
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(id).success) return { ok: false, error: "Cupom inválido." };
  const { error } = await ctx.supabase.from("coupons").delete().eq("id", id);
  if (error) return { ok: false, error: dbError(error, "Não foi possível excluir.") };
  revalidatePath("/admin/cupons");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------
export async function saveCategory(input: CategoryFormInput, id?: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revise os campos." };
  if (id && !uuid.safeParse(id).success) return { ok: false, error: "Categoria inválida." };
  const { error } = id
    ? await ctx.supabase.from("categories").update(parsed.data).eq("id", id)
    : await ctx.supabase.from("categories").insert(parsed.data);
  if (error) return { ok: false, error: dbError(error, "Não foi possível salvar.") };
  refreshCatalog();
  revalidatePath("/admin/categorias");
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const ctx = await adminClient();
  if (!ctx) return denied;
  if (!uuid.safeParse(id).success) return { ok: false, error: "Categoria inválida." };
  const { error } = await ctx.supabase.from("categories").delete().eq("id", id);
  if (error) return { ok: false, error: dbError(error, "Não foi possível excluir.") };
  refreshCatalog();
  revalidatePath("/admin/categorias");
  return { ok: true };
}
