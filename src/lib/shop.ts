import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

type ShopProductRow = Database["public"]["Functions"]["shop_products_list"]["Returns"][number];
type ShopCartRow = Database["public"]["Functions"]["shop_cart_snapshot"]["Returns"][number];

export type ShopCategory = Database["public"]["Tables"]["shop_categories"]["Row"];

export type ShopProduct = Omit<ShopProductRow, "description" | "image_path"> & {
  description: string | null;
  image_path: string | null;
  image_url: string | null;
};

export type ShopCartItem = Omit<ShopCartRow, "description" | "image_path"> & {
  description: string | null;
  image_path: string | null;
  image_url: string | null;
};

async function signProductImages<T extends { image_path: string | null }>(rows: T[]) {
  const paths = [...new Set(rows.flatMap((row) => row.image_path ? [row.image_path] : []))];
  if (paths.length === 0) return rows.map((row) => ({ ...row, image_url: null }));

  const { data, error } = await supabase.storage
    .from("marketplace-products")
    .createSignedUrls(paths, 60 * 60);
  if (error) throw error;

  const urls = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return rows.map((row) => ({
    ...row,
    image_url: row.image_path ? urls.get(row.image_path) ?? null : null,
  }));
}

export async function getShopCategories() {
  const { data, error } = await supabase
    .from("shop_categories")
    .select("id,name,icon_key,sort_order,is_active,created_at,updated_at,created_by,updated_by")
    .order("sort_order")
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function getShopProducts(categoryId: string | null = null): Promise<ShopProduct[]> {
  const { data, error } = categoryId
    ? await supabase.rpc("shop_products_list", { _category_id: categoryId })
    : await supabase.rpc("shop_products_list");
  if (error) throw error;
  return signProductImages((data ?? []) as ShopProductRow[]) as Promise<ShopProduct[]>;
}

export async function getShopCart(): Promise<ShopCartItem[]> {
  const { data, error } = await supabase.rpc("shop_cart_snapshot");
  if (error) throw error;
  return signProductImages((data ?? []) as ShopCartRow[]) as Promise<ShopCartItem[]>;
}

export async function addShopCartItem(productId: string) {
  const { error } = await supabase.rpc("shop_cart_add", {
    _product_id: productId,
    _quantity: 1,
  });
  if (error) throw error;
}

export async function setShopCartQuantity(cartItemId: string, quantity: number) {
  const { error } = await supabase.rpc("shop_cart_set_quantity", {
    _cart_item_id: cartItemId,
    _quantity: quantity,
  });
  if (error) throw error;
}

export async function removeShopCartItem(cartItemId: string) {
  const { error } = await supabase.rpc("shop_cart_remove", { _cart_item_id: cartItemId });
  if (error) throw error;
}

export async function saveShopCategory(input: {
  id: string;
  name: string;
  iconKey: string;
  sortOrder: number;
  active: boolean;
}) {
  const { data, error } = await supabase.rpc("admin_shop_category_save", {
    _id: input.id,
    _name: input.name,
    _icon_key: input.iconKey,
    _sort_order: input.sortOrder,
    _is_active: input.active,
  });
  if (error) throw error;
  return data;
}

export async function saveShopProduct(input: {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  pricePaise: string;
  imagePath: string;
  available: boolean;
}) {
  const paise = BigInt(input.pricePaise);
  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("price_out_of_range");
  const { data, error } = await supabase.rpc("admin_shop_product_save", {
    _id: input.id,
    _category_id: input.categoryId,
    _name: input.name,
    _description: input.description,
    _price_paise: Number(paise),
    _image_path: input.imagePath,
    _is_available: input.available,
  });
  if (error) throw error;
  return data;
}

export function parseRupeesToPaise(value: string): string | null {
  const match = /^(?:0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;

  const [whole = "0", fraction = ""] = value.trim().split(".");
  try {
    const paise = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0") || "0");
    return paise <= BigInt(Number.MAX_SAFE_INTEGER) ? paise.toString() : null;
  } catch {
    return null;
  }
}

export function formatShopPrice(paiseValue: string | number | bigint) {
  try {
    const paise = BigInt(paiseValue);
    if (paise < 0n) return "—";
    const rupees = paise / 100n;
    const remainder = (paise % 100n).toString().padStart(2, "0");
    return `₹${new Intl.NumberFormat("en-IN").format(rupees)}${remainder === "00" ? "" : `.${remainder}`}`;
  } catch {
    return "—";
  }
}