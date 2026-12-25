-- ====================================================================
-- CUSTOMER ORDER LOOKUP BY ORDER NUMBER + PHONE (fallback when token lost)
-- ====================================================================
CREATE OR REPLACE FUNCTION public.get_order_by_number_and_phone(p_order_number INTEGER, p_phone TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_events JSONB;
  v_table RECORD;
  v_hut RECORD;
  v_phone TEXT := regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g');
BEGIN
  IF v_phone = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Phone number required');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE order_number = p_order_number
    AND customer_phone IS NOT NULL
    AND regexp_replace(customer_phone, '[^0-9]', '', 'g') LIKE '%' || v_phone
  LIMIT 1;

  IF v_order.id IS NULL THEN
    -- Try suffix match the other way (entered phone contains stored phone)
    SELECT * INTO v_order
    FROM public.orders
    WHERE order_number = p_order_number
      AND customer_phone IS NOT NULL
      AND v_phone LIKE '%' || regexp_replace(customer_phone, '[^0-9]', '', 'g')
    LIMIT 1;
  END IF;

  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found. Check your order number and phone.');
  END IF;

  IF v_order.table_id IS NOT NULL THEN
    SELECT id, name, table_number, code INTO v_table FROM public.tables WHERE id = v_order.table_id;
  END IF;

  IF v_order.hut_id IS NOT NULL THEN
    SELECT id, name, name_ur, hut_number, code INTO v_hut FROM public.huts WHERE id = v_order.hut_id;
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(oi)), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT id, product_id, name_snapshot, unit_price_snapshot, quantity,
           variant_snapshot, addons_snapshot, notes, item_total
    FROM public.order_items
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oi;

  SELECT COALESCE(jsonb_agg(row_to_json(oe)), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT id, previous_status, new_status, actor_role, reason, created_at
    FROM public.order_events
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oe;

  RETURN jsonb_build_object(
    'success', true,
    'order', row_to_json(v_order),
    'table', row_to_json(v_table),
    'hut', row_to_json(v_hut),
    'items', v_items,
    'events', v_events
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_by_number_and_phone(INTEGER, TEXT) TO anon, authenticated;
