import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, ImagePlus, Loader2, Package, Pencil, Plus, RotateCcw, ShoppingBag, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorState } from "@/components/system/ErrorState";
import { ListEmpty, ListSkeleton, StatusChip } from "@/components/people/PeopleUI";
import { PageHeader, PageShell } from "@/components/shared/PageHeader";
import { usePlatformRoles } from "@/hooks/usePlatformRoles";
import { useAuth } from "@/context/AuthContext";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/discovery";
import { userMessage } from "@/lib/user-error";
import {
  formatShopPrice,
  getShopCategories,
  getShopProducts,
  parseRupeesToPaise,
  saveShopCategory,
  saveShopProduct,
  type ShopCategory,
  type ShopProduct,
} from "@/lib/shop";
import { uploadShopProductImage } from "@/lib/shop.functions";

export const Route = createFileRoute("/_admin/admin/catalog")({
  head: () => ({ meta: [
    { title: "Product Catalog — SociyoHub Super Admin" },
    { name: "description", content: "Manage categories, products, prices and availability for the society marketplace." },
    { property: "og:title", content: "Product Catalog — SociyoHub Super Admin" },
    { property: "og:description", content: "Manage products and categories for the society marketplace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AdminShopCatalog,
});

function AdminShopCatalog() {
  const { isSuper } = usePlatformRoles();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [categoryEditor, setCategoryEditor] = useState<ShopCategory | "new" | null>(null);
  const [productEditor, setProductEditor] = useState<ShopProduct | "new" | null>(null);
  const categories = useQuery({ queryKey: ["shop-categories", user?.id], queryFn: getShopCategories });
  const products = useQuery({ queryKey: ["shop-products", user?.id, null], queryFn: () => getShopProducts(null) });
  const setAvailable = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: (product: ShopProduct) => saveShopProduct({
      id: product.id,
      categoryId: product.category_id,
      name: product.name,
      description: product.description ?? "",
      pricePaise: product.price_paise,
      imagePath: product.image_path ?? "",
      available: !product.is_available,
    }),
    onSuccess: () => {
      toast.success("Product availability updated");
      void queryClient.invalidateQueries({ queryKey: ["shop-products"] });
    },
    onError: (error) => toast.error(userMessage(error)),
  });

  if (!isSuper) return <Navigate to="/admin/dashboard" replace />;

  return (
    <PageShell>
      <PageHeader
        title="Product catalog"
        description="Manage the products and categories shown in the Society Marketplace."
        actions={<Button className="min-h-11" onClick={() => setProductEditor("new")} disabled={!categories.data?.some((category) => category.is_active)}><Plus className="mr-1 h-4 w-4" />New product</Button>}
      />

      <section aria-labelledby="shop-categories-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="shop-categories-heading" className="text-base font-semibold">Categories</h2>
            <p className="text-sm text-muted-foreground">Inactive categories are hidden from shoppers.</p>
          </div>
          <Button variant="outline" className="min-h-11" onClick={() => setCategoryEditor("new")}><Plus className="mr-1 h-4 w-4" />New category</Button>
        </div>
        {categories.isLoading ? <ListSkeleton rows={2} /> : categories.isError ? <ErrorState onRetry={() => categories.refetch()} showSupport={false} /> : !categories.data?.length ? (
          <ListEmpty icon={Tag} title="No categories yet">Add a category before creating products.</ListEmpty>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {categories.data.map((category) => (
              <li key={category.id} className="flex flex-wrap items-center gap-3 p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Tag className="h-5 w-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{category.name}</p>
                  <StatusChip tone={category.is_active ? "success" : "muted"}>{category.is_active ? "Active" : "Archived"}</StatusChip>
                </div>
                <Button size="sm" variant="outline" className="min-h-11" onClick={() => setCategoryEditor(category)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => setCategoryEditor({ ...category, is_active: !category.is_active })}
                  aria-label={category.is_active ? `Archive ${category.name}` : `Restore ${category.name}`}
                >
                  {category.is_active ? <Archive className="mr-1 h-4 w-4" /> : <RotateCcw className="mr-1 h-4 w-4" />}
                  {category.is_active ? "Archive" : "Restore"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="shop-products-heading" className="mt-8 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="shop-products-heading" className="text-base font-semibold">Products</h2>
          <span className="text-sm text-muted-foreground">{products.data?.length ?? 0}</span>
        </div>
        {products.isLoading ? <ListSkeleton rows={3} /> : products.isError ? <ErrorState onRetry={() => products.refetch()} showSupport={false} /> : !products.data?.length ? (
          <ListEmpty icon={ShoppingBag} title="No products yet">Products you add will appear here.</ListEmpty>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {products.data.map((product) => {
              const category = categories.data?.find((item) => item.id === product.category_id);
              return (
                <li key={product.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground">
                    {product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" /> : <Package className="h-6 w-6" aria-hidden />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{category?.name ?? "Category unavailable"}</p>
                    <p className="font-semibold tabular-nums">{formatShopPrice(product.price_paise)}</p>
                  </div>
                  <StatusChip tone={product.is_available ? "success" : "muted"}>{product.is_available ? "Available" : "Unavailable"}</StatusChip>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="min-h-11" onClick={() => setProductEditor(product)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>
                    <Button size="sm" variant="ghost" className="min-h-11" disabled={setAvailable.isPending} onClick={() => setAvailable.mutate(product)}>
                      {product.is_available ? "Archive" : "Restore"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {categoryEditor && <CategoryDialog target={categoryEditor} onClose={() => setCategoryEditor(null)} />}
      {productEditor && <ProductDialog target={productEditor} categories={categories.data ?? []} onClose={() => setProductEditor(null)} />}
    </PageShell>
  );
}

function CategoryDialog({ target, onClose }: { target: ShopCategory | "new"; onClose: () => void }) {
  const queryClient = useQueryClient();
  const category = target === "new" ? null : target;
  const [name, setName] = useState(category?.name ?? "");
  const [iconKey, setIconKey] = useState(category?.icon_key ?? "shopping-bag");
  const [sortOrder, setSortOrder] = useState(String(category?.sort_order ?? 0));
  const [active, setActive] = useState(category?.is_active ?? true);
  const save = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: () => saveShopCategory({
      id: category?.id ?? crypto.randomUUID(),
      name: name.trim(),
      iconKey,
      sortOrder: Number(sortOrder),
      active,
    }),
    onSuccess: () => {
      toast.success(category ? "Category updated" : "Category created");
      void queryClient.invalidateQueries({ queryKey: ["shop-categories"] });
      void queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      onClose();
    },
    onError: (error) => toast.error(userMessage(error)),
  });
  const invalid = name.trim().length < 2 || name.trim().length > 80 || !Number.isInteger(Number(sortOrder)) || Number(sortOrder) < 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>Choose a name and a category icon.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label htmlFor="shop-category-name">Category name</Label><Input id="shop-category-name" maxLength={80} className="min-h-11" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="space-y-2"><Label>Icon</Label>
            <Select value={iconKey} onValueChange={setIconKey}><SelectTrigger className="min-h-11"><SelectValue /></SelectTrigger><SelectContent>
              {[["shopping-bag", "Shopping"], ["home", "Home"], ["sparkles", "Gifts"], ["utensils", "Food"], ["heart", "Health"], ["wrench", "Tools"], ["book-open", "Books"], ["shirt", "Clothing"], ["lamp", "Home goods"]].map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent></Select>
          </div>
          <div className="space-y-2"><Label htmlFor="shop-category-order">Display order</Label><Input id="shop-category-order" type="number" min="0" step="1" className="min-h-11" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /></div>
          <div className="flex min-h-11 items-center justify-between gap-4"><Label htmlFor="shop-category-active">Visible to shoppers</Label><Switch id="shop-category-active" checked={active} onCheckedChange={setActive} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={onClose}>Cancel</Button>
          <Button className="min-h-11" disabled={invalid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProductDialog({ target, categories, onClose }: { target: ShopProduct | "new"; categories: ShopCategory[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const upload = useServerFn(uploadShopProductImage);
  const product = target === "new" ? null : target;
  const [savedId, setSavedId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState(product?.category_id ?? categories.find((category) => category.is_active)?.id ?? "");
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? formatPriceInput(product.price_paise) : "");
  const [available, setAvailable] = useState(product?.is_available ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const pricePaise = parseRupeesToPaise(price);
  const invalid = !categoryId || name.trim().length < 2 || name.trim().length > 120 || description.length > 2000 || pricePaise === null || !!fileError;

  const save = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: async () => {
      if (pricePaise === null) throw new Error("Enter a valid price with up to two decimal places.");
      const id = product?.id ?? savedId ?? crypto.randomUUID();
      const productId = await saveShopProduct({
        id,
        categoryId,
        name: name.trim(),
        description: description.trim(),
        pricePaise,
        imagePath: product?.image_path ?? "",
        available,
      });
      setSavedId(productId);

      if (file) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
        }
        const result = await upload({ data: { productId, base64: btoa(binary) } });
        if (!result.ok) throw new Error(result.message ?? "Photo upload failed.");
      } else if (removeImage && product?.image_path) {
        const result = await upload({ data: { productId, base64: null } });
        if (!result.ok) throw new Error(result.message ?? "The photo could not be removed.");
      }
      return productId;
    },
    onSuccess: () => {
      toast.success(product ? "Product updated" : "Product created");
      void queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      void queryClient.invalidateQueries({ queryKey: ["shop-categories"] });
      onClose();
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      toast.error(error instanceof Error ? error.message : userMessage(error));
    },
  });

  function chooseFile(next: File | null) {
    setFileError(null);
    setFile(next);
    if (next && !IMAGE_TYPES.includes(next.type)) setFileError("Choose a PNG, JPG or WebP photo.");
    else if (next && next.size > MAX_IMAGE_BYTES) setFileError("Photo must be 2 MB or smaller.");
    if (next) setRemoveImage(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "New product"}</DialogTitle>
          <DialogDescription>Set the product details, price and availability.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}><SelectTrigger className="min-h-11"><SelectValue placeholder="Choose a category" /></SelectTrigger><SelectContent>
              {categories.filter((category) => category.is_active || category.id === product?.category_id).map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
            </SelectContent></Select>
          </div>
          <div className="space-y-2"><Label htmlFor="shop-product-name">Product name</Label><Input id="shop-product-name" maxLength={120} className="min-h-11" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="shop-product-description">Description</Label><Textarea id="shop-product-description" maxLength={2000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="shop-product-price">Price (₹)</Label><Input id="shop-product-price" inputMode="decimal" maxLength={20} className="min-h-11" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" /></div>
          <div className="space-y-2">
            <Label htmlFor="shop-product-image" className="flex items-center gap-2"><ImagePlus className="h-4 w-4" aria-hidden />Product photo</Label>
            <Input id="shop-product-image" type="file" accept="image/png,image/jpeg,image/webp" className="min-h-11" onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
            {fileError && <p role="alert" className="text-sm text-destructive">{fileError}</p>}
            {product?.image_url && !file && !removeImage && (
              <div className="flex items-center gap-3">
                <img src={product.image_url} alt={product.name} className="h-14 w-14 rounded-md object-cover" />
                <Button type="button" variant="ghost" className="min-h-11" onClick={() => setRemoveImage(true)}>Remove current photo</Button>
              </div>
            )}
            {removeImage && <Button type="button" variant="ghost" className="min-h-11" onClick={() => setRemoveImage(false)}>Keep current photo</Button>}
          </div>
          <div className="flex min-h-11 items-center justify-between gap-4"><Label htmlFor="shop-product-available">Available in marketplace</Label><Switch id="shop-product-available" checked={available} onCheckedChange={setAvailable} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={onClose}>Cancel</Button>
          <Button className="min-h-11" disabled={invalid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatPriceInput(pricePaise: string) {
  const value = BigInt(pricePaise);
  const whole = (value / 100n).toString();
  const fraction = (value % 100n).toString().padStart(2, "0");
  return fraction === "00" ? whole : `${whole}.${fraction}`;
}