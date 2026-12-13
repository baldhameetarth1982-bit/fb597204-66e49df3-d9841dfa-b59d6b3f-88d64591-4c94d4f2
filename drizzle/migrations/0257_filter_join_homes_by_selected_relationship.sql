CREATE OR REPLACE FUNCTION public.get_join_structure_for_relationship(
  _society_id uuid,
  _code text,
  _owner_or_tenant text
)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_ok boolean; v_enabled boolean; v_mode text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  IF _owner_or_tenant NOT IN ('owner','tenant') THEN
    RETURN jsonb_build_object('ok',false,'reason','role_required');
  END IF;
  SELECT upper(invite_code) = upper(trim(COALESCE(_code,''))), COALESCE(invite_code_enabled,true), structure_mode
    INTO v_ok, v_enabled, v_mode FROM public.societies WHERE id = _society_id;
  IF NOT FOUND OR NOT v_enabled OR NOT COALESCE(v_ok,false) THEN
    RETURN jsonb_build_object('ok',false,'reason','invalid_code');
  END IF;
  IF v_mode IS NULL THEN
    v_mode := CASE
      WHEN EXISTS (SELECT 1 FROM public.flats f WHERE f.society_id=_society_id AND f.block_id IS NOT NULL AND COALESCE(f.is_active,true)) THEN 'structured'
      WHEN EXISTS (SELECT 1 FROM public.flats f WHERE f.society_id=_society_id AND COALESCE(f.is_active,true)) THEN 'serial'
    END;
  END IF;
  RETURN jsonb_build_object(
    'ok', true,
    'mode', v_mode,
    'blocks', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id',b.id,'name',b.name) ORDER BY b.display_order,b.name)
      FROM public.blocks b
      WHERE b.society_id=_society_id AND COALESCE(b.is_active,true)
        AND EXISTS (
          SELECT 1 FROM public.flats f
          WHERE f.block_id=b.id AND f.society_id=_society_id AND COALESCE(f.is_active,true)
            AND NOT EXISTS (
              SELECT 1 FROM public.flat_residents fr
              WHERE fr.flat_id=f.id AND fr.relationship=_owner_or_tenant
                AND COALESCE(fr.is_active,true) AND fr.moved_out_at IS NULL
            )
        )
    ), '[]'::jsonb),
    'units', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id',f.id,'label',f.flat_number,'floor',f.floor,'block_id',f.block_id)
        ORDER BY f.floor NULLS FIRST,f.display_order,f.flat_number)
      FROM public.flats f
      LEFT JOIN public.blocks b ON b.id=f.block_id
      WHERE f.society_id=_society_id AND COALESCE(f.is_active,true)
        AND (f.block_id IS NULL OR COALESCE(b.is_active,true))
        AND NOT EXISTS (
          SELECT 1 FROM public.flat_residents fr
          WHERE fr.flat_id=f.id AND fr.relationship=_owner_or_tenant
            AND COALESCE(fr.is_active,true) AND fr.moved_out_at IS NULL
        )
    ), '[]'::jsonb)
  );
END $$;
REVOKE ALL ON FUNCTION public.get_join_structure_for_relationship(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_join_structure_for_relationship(uuid, text, text) TO authenticated;