-- Shop catalog/cart security checks. Synthetic ids only; always rolls back.
-- Run only against an assembled disposable local database with scripts/run-sql-harness.sh.
-- Output: SHOP_RESULT|pass=<n>|fail=<n>|<failures or OK>

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.shop_act(_uid uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'postgres', true);
  IF _uid IS NULL THEN
    PERFORM set_config('request.jwt.claims', '', true);
  ELSE
    PERFORM set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
    PERFORM set_config('role', 'authenticated', true);
  END IF;
END $$;

DO $shop$
DECLARE
  category_active uuid := '7b7b0000-0000-4000-8000-00000000a001';
  category_archived uuid := '7b7b0000-0000-4000-8000-00000000a002';
  product_active uuid := '7b7b0000-0000-4000-8000-00000000a101';
  product_unavailable uuid := '7b7b0000-0000-4000-8000-00000000a102';
  cart_a uuid := '7b7b0000-0000-4000-8000-00000000a201';
  cart_b uuid := '7b7b0000-0000-4000-8000-00000000a202';
  user_a uuid := '7b7b0000-0000-4000-8000-00000000b001';
  user_b uuid := '7b7b0000-0000-4000-8000-00000000b002';
  n integer;
  pass integer := 0;
  fail integer := 0;
  failures text[] := '{}';
BEGIN
  PERFORM set_config('role', 'postgres', true);
  PERFORM set_config('request.jwt.claims', '', true);
  INSERT INTO public.shop_categories(id, name, icon_key, is_active) VALUES
    (category_active, '[QA] Shop Active', 'shopping-bag', true),
    (category_archived, '[QA] Shop Archived', 'home', false);
  INSERT INTO public.shop_products(id, category_id, name, description, price_paise, is_available) VALUES
    (product_active, category_active, '[QA] Shop Product', 'Fixture', 12550, true),
    (product_unavailable, category_active, '[QA] Shop Unavailable', 'Fixture', 500, false);
  INSERT INTO public.shop_cart_items(id, user_id, product_id, quantity) VALUES
    (cart_a, user_a, product_active, 2),
    (cart_b, user_b, product_active, 1);

  -- Active categories and available products are browsable to signed-in users only.
  PERFORM pg_temp.shop_act(user_a);
  SELECT count(*) INTO n FROM public.shop_categories;
  IF n = 1 THEN pass := pass + 1; ELSE fail := fail + 1; failures := failures || 'active_category_only'; END IF;
  SELECT count(*) INTO n FROM public.shop_products;
  IF n = 1 THEN pass := pass + 1; ELSE fail := fail + 1; failures := failures || 'available_products_only'; END IF;

  -- Cart reads are restricted to the authenticated owner.
  SELECT count(*) INTO n FROM public.shop_cart_items;
  IF n = 1 THEN pass := pass + 1; ELSE fail := fail + 1; failures := failures || 'cart_owner_a_only'; END IF;
  SELECT count(*) INTO n FROM public.shop_cart_items WHERE user_id = user_b;
  IF n = 0 THEN pass := pass + 1; ELSE fail := fail + 1; failures := failures || 'cart_cross_user_hidden'; END IF;
  PERFORM pg_temp.shop_act(user_b);
  SELECT count(*) INTO n FROM public.shop_cart_items;
  IF n = 1 THEN pass := pass + 1; ELSE fail := fail + 1; failures := failures || 'cart_owner_b_only'; END IF;

  -- Regular signed-in users cannot create catalog rows or call admin writers.
  BEGIN
    INSERT INTO public.shop_categories(name) VALUES ('[QA] Unauthorized Category');
    fail := fail + 1; failures := failures || 'direct_category_insert_allowed';
  EXCEPTION WHEN insufficient_privilege THEN pass := pass + 1; END;
  BEGIN
    PERFORM public.admin_shop_category_save(NULL, '[QA] Unauthorized Category', 'shopping-bag', 0, true);
    fail := fail + 1; failures := failures || 'regular_user_category_write_allowed';
  EXCEPTION WHEN SQLSTATE '42501' THEN pass := pass + 1; END;
  BEGIN
    PERFORM public.admin_shop_product_save(NULL, category_active, '[QA] Unauthorized Product', 'x', 100, '', true);
    fail := fail + 1; failures := failures || 'regular_user_product_write_allowed';
  EXCEPTION WHEN SQLSTATE '42501' THEN pass := pass + 1; END;

  -- Anonymous callers cannot read the private shop tables.
  PERFORM set_config('role', 'postgres', true);
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  PERFORM set_config('role', 'anon', true);
  BEGIN
    SELECT count(*) INTO n FROM public.shop_products;
    fail := fail + 1; failures := failures || 'anonymous_product_read_allowed';
  EXCEPTION WHEN insufficient_privilege THEN pass := pass + 1; END;

  RAISE EXCEPTION 'SHOP_RESULT|pass=%|fail=%|%', pass, fail,
    CASE WHEN fail = 0 THEN 'OK' ELSE array_to_string(failures, ' ;; ') END;
END
$shop$;

ROLLBACK;