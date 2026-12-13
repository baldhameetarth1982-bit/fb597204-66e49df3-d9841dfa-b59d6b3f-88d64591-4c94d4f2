REVOKE ALL ON TABLE public.shop_categories, public.shop_products, public.shop_cart_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.shop_categories, public.shop_products, public.shop_cart_items TO authenticated;
GRANT ALL ON TABLE public.shop_categories, public.shop_products, public.shop_cart_items TO service_role;