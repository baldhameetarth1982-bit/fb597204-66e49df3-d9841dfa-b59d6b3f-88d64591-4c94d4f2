import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Minus, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { formatShopPrice, getShopCart, removeShopCartItem, setShopCartQuantity } from "@/lib/shop";

export const Route = createFileRoute("/onboarding/cart")({
  head: () => ({ meta: [
    { title: "Your Cart — SociyoHub" },
    { name: "description", content: "Review products in your SociyoHub society marketplace cart." },
    { property: "og:title", content: "Your Cart — SociyoHub" },
    { property: "og:description", content: "Review products in your SociyoHub society marketplace cart." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: SocietyShopCart,
});

function SocietyShopCart() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = ["shop-cart", user?.id];
  const cart = useQuery({
    queryKey: key,
    queryFn: getShopCart,
    enabled: !!user?.id,
  });
  const updateQuantity = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: (input: { id: string; quantity: number }) => setShopCartQuantity(input.id, input.quantity),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
    onError: () => toast.error("Quantity could not be updated."),
  });
  const remove = useMutation({
    networkMode: "always",
    retry: false,
    mutationFn: removeShopCartItem,
    onSuccess: () => {
      toast.success("Removed from cart");
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: () => toast.error("This item could not be removed."),
  });
  const totalPaise = (cart.data ?? []).reduce(
    (total, item) => total + BigInt(item.price_paise) * BigInt(item.quantity),
    0n,
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-28 pt-4">
      <header className="flex min-h-11 items-center gap-2">
        <Button asChild size="icon" variant="ghost" aria-label="Back to Marketplace" className="h-11 w-11 shrink-0">
          <Link to="/onboarding/marketplace"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <h1 className="min-w-0 flex-1 text-xl font-semibold">Your Cart</h1>
      </header>

      {cart.isLoading ? (
        <div className="grid min-h-40 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : cart.isError ? (
        <div role="alert" className="flex items-center justify-between gap-3 border-y py-4 text-sm">
          <span>Your cart could not be loaded.</span>
          <Button variant="outline" className="min-h-11" onClick={() => void cart.refetch()}>Retry</Button>
        </div>
      ) : !cart.data?.length ? (
        <div className="grid min-h-64 place-items-center border-y py-8 text-center">
          <div className="space-y-4">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="font-medium">Your cart is empty.</p>
            <Button asChild className="min-h-11"><Link to="/onboarding/marketplace">Browse products</Link></Button>
          </div>
        </div>
      ) : (
        <>
          <ul className="divide-y rounded-lg border">
            {cart.data.map((item) => {
              const itemBusy =
                (updateQuantity.isPending && updateQuantity.variables?.id === item.cart_item_id) ||
                (remove.isPending && remove.variables === item.cart_item_id);
              return (
                <li key={item.cart_item_id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4 sm:p-4">
                  <div className="aspect-square overflow-hidden rounded-md bg-muted">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.product_name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground"><Package className="h-7 w-7" aria-hidden /></div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="min-w-0 flex-1 break-words font-semibold">{item.product_name}</h2>
                      {!item.is_available && <span className="text-xs font-medium text-destructive">Unavailable</span>}
                    </div>
                    {item.description && <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>}
                    <p className="text-sm font-semibold tabular-nums">{formatShopPrice(item.price_paise)}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1" aria-label="Quantity">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-11 w-11"
                          aria-label="Decrease quantity"
                          disabled={itemBusy || item.quantity <= 1}
                          onClick={() => updateQuantity.mutate({ id: item.cart_item_id, quantity: item.quantity - 1 })}
                        ><Minus className="h-4 w-4" /></Button>
                        <span className="min-w-10 text-center tabular-nums" aria-live="polite">{item.quantity}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-11 w-11"
                          aria-label="Increase quantity"
                          disabled={itemBusy}
                          onClick={() => updateQuantity.mutate({ id: item.cart_item_id, quantity: item.quantity + 1 })}
                        ><Plus className="h-4 w-4" /></Button>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="min-h-11"
                        disabled={itemBusy}
                        onClick={() => remove.mutate(item.cart_item_id)}
                      ><Trash2 className="mr-1 h-4 w-4" />Remove</Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <section aria-label="Cart total" className="flex items-center justify-between border-t py-4">
            <span className="font-medium">Subtotal</span>
            <span className="text-lg font-semibold tabular-nums">{formatShopPrice(totalPaise)}</span>
          </section>
        </>
      )}
    </div>
  );
}