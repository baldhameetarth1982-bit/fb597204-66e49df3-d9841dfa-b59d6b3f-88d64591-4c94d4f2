import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Heart, Home, Loader2, Package, Shirt, ShoppingBag, ShoppingCart, Sparkles, Utensils, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { getShopCategories, getShopProducts, addShopCartItem, formatShopPrice } from "@/lib/shop";

export const Route = createFileRoute("/onboarding/marketplace")({
  head: () => ({ meta: [
    { title: "Society Marketplace — SociyoHub" },
    { name: "description", content: "Browse products in the SociyoHub society marketplace." },
    { property: "og:title", content: "Society Marketplace — SociyoHub" },
    { property: "og:description", content: "Browse products in the SociyoHub society marketplace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: SocietyMarketplace,
});

const CATEGORY_ICONS = {
  "shopping-bag": ShoppingBag,
  home: Home,
  sparkles: Sparkles,
  utensils: Utensils,
  heart: Heart,
  wrench: Wrench,
  "book-open": BookOpen,
  shirt: Shirt,
  lamp: Package,
} as const;

function SocietyMarketplace() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const categories = useQuery({
    queryKey: ["shop-categories", user?.id],
    queryFn: getShopCategories,
    staleTime: 60_000,
  });
  const products = useQuery({
    queryKey: ["shop-products", user?.id, categoryId],
    queryFn: () => getShopProducts(categoryId),
    staleTime: 60_000,
  });
  const add = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: addShopCartItem,
    onSuccess: () => {
      toast.success("Added to cart");
      void queryClient.invalidateQueries({ queryKey: ["shop-cart"] });
    },
    onError: () => toast.error("Could not add this product. Please try again."),
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-28 pt-4">
      <header className="flex min-h-11 items-center gap-2">
        <Button asChild size="icon" variant="ghost" aria-label="Back to Home" className="h-11 w-11 shrink-0">
          <Link to="/onboarding"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <h1 className="min-w-0 flex-1 text-xl font-semibold">Society Marketplace</h1>
        <Button asChild size="icon" variant="outline" aria-label="Open cart" className="h-11 w-11 shrink-0">
          <Link to="/onboarding/cart"><ShoppingCart className="h-5 w-5" /></Link>
        </Button>
      </header>

      {categories.isLoading ? (
        <div className="grid min-h-24 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : categories.isError ? (
        <div role="alert" className="flex items-center justify-between gap-3 border-y py-4 text-sm">
          <span>Categories could not be loaded.</span>
          <Button variant="outline" className="min-h-11" onClick={() => void categories.refetch()}>Retry</Button>
        </div>
      ) : (
        <section aria-label="Product categories" className="space-y-3">
          <h2 className="text-sm font-semibold">Categories</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            <Button
              type="button"
              variant={categoryId === null ? "secondary" : "outline"}
              aria-pressed={categoryId === null}
              onClick={() => setCategoryId(null)}
              className="h-20 w-20 shrink-0 flex-col gap-1 rounded-full px-2"
            >
              <Package className="h-5 w-5" aria-hidden />
              <span className="max-w-full truncate text-xs">All</span>
            </Button>
            {categories.data?.filter((category) => category.is_active).map((category) => {
              const Icon = CATEGORY_ICONS[category.icon_key as keyof typeof CATEGORY_ICONS] ?? ShoppingBag;
              const active = categoryId === category.id;
              return (
                <Button
                  key={category.id}
                  type="button"
                  variant={active ? "secondary" : "outline"}
                  aria-pressed={active}
                  onClick={() => setCategoryId(category.id)}
                  className="h-20 w-20 shrink-0 flex-col gap-1 rounded-full px-2"
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="max-w-full truncate text-xs">{category.name}</span>
                </Button>
              );
            })}
          </div>
        </section>
      )}

      <section aria-label="Products" className="space-y-3">
        <h2 className="text-sm font-semibold">Products</h2>
        {products.isLoading ? (
          <div className="grid min-h-40 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : products.isError ? (
          <div role="alert" className="flex items-center justify-between gap-3 border-y py-4 text-sm">
            <span>Products could not be loaded.</span>
            <Button variant="outline" className="min-h-11" onClick={() => void products.refetch()}>Retry</Button>
          </div>
        ) : !products.data?.length ? (
          <p className="border-y py-8 text-center text-sm text-muted-foreground">No products to show yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {products.data.map((product) => (
              <li key={product.id} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4 sm:p-4">
                <div className="aspect-square overflow-hidden rounded-md bg-muted">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted-foreground"><Package className="h-8 w-8" aria-hidden /></div>
                  )}
                </div>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  <h3 className="line-clamp-2 font-semibold">{product.name}</h3>
                  {product.description && <p className="line-clamp-3 text-sm text-muted-foreground">{product.description}</p>}
                  <p className="mt-auto text-base font-semibold tabular-nums">{formatShopPrice(product.price_paise)}</p>
                  <Button
                    className="min-h-11 w-full sm:w-auto"
                    disabled={add.isPending && add.variables === product.id}
                    onClick={() => add.mutate(product.id)}
                  >
                    {add.isPending && add.variables === product.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add to cart
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}