import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const BUCKET = "marketplace-products";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function sniffImage(bytes: Uint8Array): { ext: "png" | "jpg" | "webp"; mime: string } | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export const uploadShopProductImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      productId: z.string().uuid(),
      base64: z.string().max(2_900_000).nullable(),
    }).strict().parse(input),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    const { data: isSuperAdmin, error: roleError } = await context.supabase.rpc("is_super_admin", {
      _user_id: context.userId,
    });
    if (roleError || !isSuperAdmin) {
      return { ok: false, message: "Only a Super Admin can change product photos." };
    }

    const { data: product, error } = await context.supabase
      .from("shop_products")
      .select("id,image_path")
      .eq("id", data.productId)
      .maybeSingle();
    if (error || !product) return { ok: false, message: "You are not allowed to change this product photo." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.base64 === null) {
      const { error: saveError } = await context.supabase.rpc("admin_shop_product_set_image", {
        _id: data.productId,
        _image_path: "",
      });
      if (saveError) return { ok: false, message: "The product photo could not be removed." };
      if (product.image_path) await supabaseAdmin.storage.from(BUCKET).remove([product.image_path]);
      return { ok: true };
    }

    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(data.base64), (character) => character.charCodeAt(0));
    } catch {
      return { ok: false, message: "The selected photo could not be read." };
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) return { ok: false, message: "Photo must be 2 MB or smaller." };
    const image = sniffImage(bytes);
    if (!image) return { ok: false, message: "Only PNG, JPG or WebP photos are allowed." };

    const path = `products/${data.productId}/${crypto.randomUUID()}.${image.ext}`;
    const upload = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, {
      contentType: image.mime,
      upsert: false,
    });
    if (upload.error) return { ok: false, message: "Photo upload failed. Please try again." };

    const { error: saveError } = await context.supabase.rpc("admin_shop_product_set_image", {
      _id: data.productId,
      _image_path: path,
    });
    if (saveError) {
      await supabaseAdmin.storage.from(BUCKET).remove([path]);
      return { ok: false, message: "The photo could not be attached to this product." };
    }
    if (product.image_path) await supabaseAdmin.storage.from(BUCKET).remove([product.image_path]);
    return { ok: true };
  });