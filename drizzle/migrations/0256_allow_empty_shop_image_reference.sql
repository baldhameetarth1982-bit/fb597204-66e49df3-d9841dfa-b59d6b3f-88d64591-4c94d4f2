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
  IF NULLIF(_image_path,'') IS NOT NULL AND (
    _image_path !~ ('^products/'||v_id::text||'/[0-9a-f-]{36}\.(png|jpg|webp)$')
    OR _image_path ~ '\.\.'
  ) THEN RAISE EXCEPTION 'invalid_image_path' USING ERRCODE='22023'; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.shop_products(id, category_id, name, description, price_paise, image_path, is_available, created_by, updated_by)
    VALUES (v_id, _category_id, btrim(_name), NULLIF(btrim(coalesce(_description,'')),''), _price_paise, NULLIF(_image_path,''), _is_available, v_uid, v_uid);
  ELSE
    SELECT * INTO v_old FROM public.shop_products WHERE id = _id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
    UPDATE public.shop_products SET category_id=_category_id, name=btrim(_name),
      description=NULLIF(btrim(coalesce(_description,'')),''), price_paise=_price_paise, image_path=NULLIF(_image_path,''),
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
DECLARE v_uid uuid := auth.uid(); v_count integer; v_path text := NULLIF(_image_path,'');
BEGIN
  IF v_uid IS NULL OR NOT public.is_super_admin(v_uid) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  PERFORM public._rate_hit('shop_catalog_image', v_uid::text, 60, interval '1 hour');
  IF NOT EXISTS (SELECT 1 FROM public.shop_products WHERE id=_id) THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
  IF v_path IS NOT NULL AND (
    v_path !~ ('^products/'||_id::text||'/[0-9a-f-]{36}\.(png|jpg|webp)$')
    OR v_path ~ '\.\.'
  ) THEN RAISE EXCEPTION 'invalid_image_path' USING ERRCODE='22023'; END IF;
  UPDATE public.shop_products SET image_path=v_path, updated_by=v_uid, updated_at=now() WHERE id=_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN RAISE EXCEPTION 'product_not_found' USING ERRCODE='P0002'; END IF;
  INSERT INTO public.audit_log(actor_id, action, target_table, target_id, society_id, metadata)
  VALUES (v_uid, CASE WHEN v_path IS NULL THEN 'marketplace.shop_product.image_removed' ELSE 'marketplace.shop_product.image_set' END,
    'shop_products', _id::text, NULL, '{}'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.admin_shop_product_set_image(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_shop_product_set_image(uuid, text) TO authenticated;