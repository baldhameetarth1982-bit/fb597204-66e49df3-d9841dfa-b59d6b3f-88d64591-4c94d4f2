CREATE TABLE public.shop_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  icon_key text NOT NULL DEFAULT 'shopping-bag' CHECK (icon_key IN ('shopping-bag','home','sparkles','utensils','heart','wrench','book-open','shirt','lamp')),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_categories TO authenticated;
GRANT ALL ON public.shop_categories TO service_role;
ALTER TABLE public.shop_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed-in browse active shop categories" ON public.shop_categories FOR SELECT TO authenticated
  USING (is_active OR public.is_super_admin((select auth.uid())));
CREATE UNIQUE INDEX shop_categories_name_lower_key ON public.shop_categories (lower(name));
CREATE INDEX shop_categories_active_order_idx ON public.shop_categories (is_active, sort_order, name);

CREATE TABLE public.shop_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.shop_categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  description text CHECK (description IS NULL OR char_length(description) <= 2000),
  price_paise bigint NOT NULL CHECK (price_paise >= 0),
  image_path text,
  is_available boolean NOT NULL DEFAULT true,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_products TO authenticated;
GRANT ALL ON public.shop_products TO service_role;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed-in browse available shop products" ON public.shop_products FOR SELECT TO authenticated
  USING (
    (is_available AND EXISTS (
      SELECT 1 FROM public.shop_categories c WHERE c.id = shop_products.category_id AND c.is_active
    ))
    OR public.is_super_admin((select auth.uid()))
  );
CREATE INDEX shop_products_category_available_idx ON public.shop_products (category_id, is_available, name);

CREATE TABLE public.shop_cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.shop_products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);
GRANT SELECT ON public.shop_cart_items TO authenticated;
GRANT ALL ON public.shop_cart_items TO service_role;
ALTER TABLE public.shop_cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "people read only their own shop cart" ON public.shop_cart_items FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE INDEX shop_cart_items_user_created_idx ON public.shop_cart_items (user_id, created_at DESC);

CREATE POLICY "shop product images visible to eligible signed-in users" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'marketplace-products'
    AND (
      public.is_super_admin((select auth.uid()))
      OR EXISTS (
        SELECT 1
        FROM public.shop_products p
        JOIN public.shop_categories c ON c.id = p.category_id
        WHERE p.id::text = split_part(storage.objects.name, '/', 2)
          AND p.is_available AND c.is_active
      )
      OR EXISTS (
        SELECT 1 FROM public.shop_cart_items ci
        WHERE ci.user_id = (select auth.uid())
          AND ci.product_id::text = split_part(storage.objects.name, '/', 2)
      )
    )
  );
CREATE POLICY "Super Admin uploads shop product images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'marketplace-products'
    AND public.is_super_admin((select auth.uid()))
    AND name ~ '^products/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
    AND lower(storage.extension(name)) IN ('png','jpg','webp')
    AND lower(coalesce(metadata->>'mimetype','')) IN ('image/png','image/jpeg','image/webp')
    AND EXISTS (
      SELECT 1 FROM public.shop_products p
      WHERE p.id::text = split_part(storage.objects.name, '/', 2)
    )
  );
CREATE POLICY "Super Admin updates shop product images" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'marketplace-products'
    AND public.is_super_admin((select auth.uid()))
    AND name ~ '^products/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
  )
  WITH CHECK (
    bucket_id = 'marketplace-products'
    AND public.is_super_admin((select auth.uid()))
    AND name ~ '^products/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
    AND lower(storage.extension(name)) IN ('png','jpg','webp')
    AND lower(coalesce(metadata->>'mimetype','')) IN ('image/png','image/jpeg','image/webp')
    AND EXISTS (
      SELECT 1 FROM public.shop_products p
      WHERE p.id::text = split_part(storage.objects.name, '/', 2)
    )
  );
CREATE POLICY "Super Admin deletes shop product images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'marketplace-products' AND public.is_super_admin((select auth.uid())));

CREATE OR REPLACE FUNCTION public.shop_products_list(_category_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid, category_id uuid, name text, description text, price_paise text, image_path text, is_available boolean, created_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, pg_temp AS $$
  SELECT p.id, p.category_id, p.name, p.description, p.price_paise::text, p.image_path, p.is_available, p.created_at
  FROM public.shop_products p
  JOIN public.shop_categories c ON c.id = p.category_id
  WHERE (_category_id IS NULL OR p.category_id = _category_id)
    AND ((p.is_available AND c.is_active) OR public.is_super_admin((select auth.uid())))
  ORDER BY p.created_at DESC
  LIMIT 300
$$;
REVOKE ALL ON FUNCTION public.shop_products_list(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_products_list(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.shop_cart_snapshot()
RETURNS TABLE(cart_item_id uuid, product_id uuid, product_name text, description text, price_paise text, image_path text,
  quantity integer, line_total_paise text, is_available boolean, category_name text, category_icon_key text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE='42501'; END IF;
  IF NOT public.user_account_complete_internal(v_uid) THEN RAISE EXCEPTION 'account_incomplete' USING ERRCODE='42501'; END IF;
  RETURN QUERY
    SELECT ci.id, p.id, p.name, p.description, p.price_paise::text, p.image_path, ci.quantity,
      (p.price_paise::numeric * ci.quantity::numeric)::text, (p.is_available AND c.is_active), c.name, c.icon_key
    FROM public.shop_cart_items ci
    JOIN public.shop_products p ON p.id = ci.product_id
    JOIN public.shop_categories c ON c.id = p.category_id
    WHERE ci.user_id = v_uid
    ORDER BY ci.created_at DESC;
END $$;
REVOKE ALL ON FUNCTION public.shop_cart_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_cart_snapshot() TO authenticated;

CREATE OR REPLACE FUNCTION public.shop_cart_add(_product_id uuid, _quantity integer DEFAULT 1)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_quantity integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE='42501'; END IF;
  IF NOT public.user_account_complete_internal(v_uid) THEN RAISE EXCEPTION 'account_incomplete' USING ERRCODE='42501'; END IF;
  IF _quantity IS NULL OR _quantity <= 0 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='22023'; END IF;
  PERFORM 1 FROM public.shop_products p
    JOIN public.shop_categories c ON c.id = p.category_id
    WHERE p.id = _product_id AND p.is_available AND c.is_active
    FOR SHARE OF p, c;
  IF NOT FOUND THEN RAISE EXCEPTION 'product_unavailable' USING ERRCODE='P0002'; END IF;
  INSERT INTO public.shop_cart_items(user_id, product_id, quantity)
  VALUES (v_uid, _product_id, _quantity)
  ON CONFLICT (user_id, product_id) DO UPDATE
    SET quantity = public.shop_cart_items.quantity + EXCLUDED.quantity, updated_at = now()
  RETURNING quantity INTO v_quantity;
  RETURN v_quantity;
END $$;
REVOKE ALL ON FUNCTION public.shop_cart_add(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_cart_add(uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.shop_cart_set_quantity(_cart_item_id uuid, _quantity integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE='42501'; END IF;
  IF NOT public.user_account_complete_internal(v_uid) THEN RAISE EXCEPTION 'account_incomplete' USING ERRCODE='42501'; END IF;
  IF _quantity IS NULL OR _quantity <= 0 THEN RAISE EXCEPTION 'invalid_quantity' USING ERRCODE='22023'; END IF;
  UPDATE public.shop_cart_items SET quantity = _quantity, updated_at = now()
    WHERE id = _cart_item_id AND user_id = v_uid;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN RAISE EXCEPTION 'cart_item_not_found' USING ERRCODE='P0002'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.shop_cart_set_quantity(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_cart_set_quantity(uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.shop_cart_remove(_cart_item_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE='42501'; END IF;
  IF NOT public.user_account_complete_internal(v_uid) THEN RAISE EXCEPTION 'account_incomplete' USING ERRCODE='42501'; END IF;
  DELETE FROM public.shop_cart_items WHERE id = _cart_item_id AND user_id = v_uid;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN RAISE EXCEPTION 'cart_item_not_found' USING ERRCODE='P0002'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.shop_cart_remove(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_cart_remove(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_shop_category_save(_id uuid, _name text, _icon_key text, _sort_order integer, _is_active boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_id uuid := coalesce(_id, gen_random_uuid()); v_old public.shop_categories;
BEGIN
  IF v_uid IS NULL OR NOT public.is_super_admin(v_uid) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  PERFORM public._rate_hit('shop_catalog_category', v_uid::text, 40, interval '1 hour');
  IF _name IS NULL OR char_length(btrim(_name)) NOT BETWEEN 2 AND 80
     OR _icon_key NOT IN ('shopping-bag','home','sparkles','utensils','heart','wrench','book-open','shirt','lamp')
     OR _sort_order IS NULL OR _sort_order < 0 OR _is_active IS NULL THEN
    RAISE EXCEPTION 'invalid_category' USING ERRCODE='22023';
  END IF;
  IF _id IS NULL THEN
    INSERT INTO public.shop_categories(id, name, icon_key, sort_order, is_active, created_by, updated_by)
    VALUES (v_id, btrim(_name), _icon_key, _sort_order, _is_active, v_uid, v_uid);
  ELSE
    SELECT * INTO v_old FROM public.shop_categories WHERE id = _id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'category_not_found' USING ERRCODE='P0002'; END IF;
    UPDATE public.shop_categories SET name=btrim(_name), icon_key=_icon_key, sort_order=_sort_order,
      is_active=_is_active, updated_by=v_uid, updated_at=now() WHERE id=_id;
  END IF;
  INSERT INTO public.audit_log(actor_id, action, target_table, target_id, society_id, metadata)
  VALUES (v_uid, CASE WHEN _id IS NULL THEN 'marketplace.shop_category.created' ELSE 'marketplace.shop_category.updated' END,
    'shop_categories', v_id::text, NULL, jsonb_build_object('name', btrim(_name), 'active', _is_active));
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.admin_shop_category_save(uuid, text, text, integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_shop_category_save(uuid, text, text, integer, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_shop_product_save(_id uuid, _category_id uuid, _name text, _description text,
  _price_paise bigint, _image_path text, _is_available boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_id uuid := coalesce(_id, gen_random_uuid()); v_old public.shop_products;
BEGIN
  IF v_uid IS NULL OR NOT public.is_super_admin(v_uid) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  PERFORM public._rate_hit('shop_catalog_product', v_uid::text, 60, interval '1 hour');
  IF _category_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.shop_categories WHERE id=_category_id)
     OR _name IS NULL OR char_length(btrim(_name)) NOT BETWEEN 2 AND 120
     OR (_description IS NOT NULL AND char_length(_description) > 2000)
     OR _price_paise IS NULL OR _price_paise < 0 OR _is_available IS NULL THEN
    RAISE EXCEPTION 'invalid_product' USING ERRCODE='22023';
  END IF;
  IF _image_path IS NOT NULL AND (
    _image_path !~ ('^products/'||v_id::text||'/[0-9a-f-]{36}\.(png|jpg|webp)$')
    OR _image_path ~ '\.\.'
  ) THEN RAISE EXCEPTION 'invalid_image_path' USING ERRCODE='22023'; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.shop_products(id, category_id, name, description, price_paise, image_path, is_available, created_by, updated_by)
    VALUES (v_id, _category_id, btrim(_name), NULLIF(btrim(coalesce(_description,'')),''), _price_paise, _image_path, _is_available, v_uid, v_uid);
  ELSE
    SELECT * INTO v_old FROM public.shop_products WHERE id = _id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
    UPDATE public.shop_products SET category_id=_category_id, name=btrim(_name),
      description=NULLIF(btrim(coalesce(_description,'')),''), price_paise=_price_paise, image_path=_image_path,
      is_available=_is_available, updated_by=v_uid, updated_at=now() WHERE id=_id;
  END IF;
  INSERT INTO public.audit_log(actor_id, action, target_table, target_id, society_id, metadata)
  VALUES (v_uid, CASE WHEN _id IS NULL THEN 'marketplace.shop_product.created' ELSE 'marketplace.shop_product.updated' END,
    'shop_products', v_id::text, NULL, jsonb_build_object('name', btrim(_name), 'category_id', _category_id, 'available', _is_available));
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.admin_shop_product_save(uuid, uuid, text, text, bigint, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_shop_product_save(uuid, uuid, text, text, bigint, text, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_shop_product_set_image(_id uuid, _image_path text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := auth.uid(); v_count integer;
BEGIN
  IF v_uid IS NULL OR NOT public.is_super_admin(v_uid) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  PERFORM public._rate_hit('shop_catalog_image', v_uid::text, 60, interval '1 hour');
  IF NOT EXISTS (SELECT 1 FROM public.shop_products WHERE id=_id) THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
  IF _image_path IS NOT NULL AND (
    _image_path !~ ('^products/'||_id::text||'/[0-9a-f-]{36}\.(png|jpg|webp)$')
    OR _image_path ~ '\.\.'
  ) THEN RAISE EXCEPTION 'invalid_image_path' USING ERRCODE='22023'; END IF;
  UPDATE public.shop_products SET image_path=_image_path, updated_by=v_uid, updated_at=now() WHERE id=_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
  INSERT INTO public.audit_log(actor_id, action, target_table, target_id, society_id, metadata)
  VALUES (v_uid, CASE WHEN _image_path IS NULL THEN 'marketplace.shop_product.image_removed' ELSE 'marketplace.shop_product.image_set' END,
    'shop_products', _id::text, NULL, '{}'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.admin_shop_product_set_image(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_shop_product_set_image(uuid, text) TO authenticated;
