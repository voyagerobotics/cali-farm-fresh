-- Tighten selected public RLS policies (synced with drizzle/migrations/0000_tighten_selected_public_rls_policies.sql)
DROP POLICY IF EXISTS "Authenticated users can view stock notifications" ON public.stock_notifications;

DROP POLICY IF EXISTS "Anyone can view site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Anyone can view default site settings" ON public.site_settings;
CREATE POLICY "Anyone can view default site settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (id = 'default');

DROP POLICY IF EXISTS "Anyone can log page visits" ON public.page_visits;
CREATE POLICY "Anyone can log page visits"
  ON public.page_visits
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND btrim(session_id) <> ''
    AND page_path LIKE '/%'
    AND char_length(page_path) <= 512
    AND (referrer IS NULL OR char_length(referrer) <= 2048)
    AND (user_agent IS NULL OR char_length(user_agent) <= 1024)
    AND ip_address IS NULL
  );

DROP POLICY IF EXISTS "Anyone can log product views" ON public.product_views;
CREATE POLICY "Anyone can log product views"
  ON public.product_views
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND btrim(session_id) <> ''
    AND (view_duration_seconds IS NULL OR view_duration_seconds >= 0)
  );

DROP POLICY IF EXISTS "Anyone can log activity" ON public.user_activity_logs;
CREATE POLICY "Anyone can log activity"
  ON public.user_activity_logs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND btrim(action_type) <> ''
    AND char_length(action_type) <= 100
    AND (page_path IS NULL OR (page_path LIKE '/%' AND char_length(page_path) <= 512))
  );

DROP POLICY IF EXISTS "Anyone can log errors" ON public.error_logs;
CREATE POLICY "Anyone can log errors"
  ON public.error_logs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND char_length(btrim(error_message)) BETWEEN 1 AND 10000
    AND (error_stack IS NULL OR char_length(error_stack) <= 60000)
    AND (error_type IS NULL OR char_length(error_type) <= 100)
    AND (page_path IS NULL OR (page_path LIKE '/%' AND char_length(page_path) <= 512))
    AND (user_agent IS NULL OR char_length(user_agent) <= 1024)
  );

DROP POLICY IF EXISTS "Anyone can submit a farm visit booking" ON public.farm_visit_bookings;
CREATE POLICY "Anyone can submit a farm visit booking"
  ON public.farm_visit_bookings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(btrim(school_name)) BETWEEN 1 AND 200
    AND char_length(btrim(contact_person)) BETWEEN 1 AND 200
    AND phone ~ '^[0-9]{10}$'
    AND char_length(btrim(grade_level)) BETWEEN 1 AND 100
    AND student_count > 0
    AND estimated_charge >= 0
    AND per_student_charge >= 0
    AND status = 'new'
    AND admin_notes IS NULL
    AND (email IS NULL OR btrim(email) = '' OR email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
  );

DROP POLICY IF EXISTS "farmer_enquiries_public_insert" ON public.farmer_enquiries;
CREATE POLICY "farmer_enquiries_public_insert"
  ON public.farmer_enquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(btrim(full_name)) BETWEEN 3 AND 120
    AND regexp_replace(phone, '[^0-9]', '', 'g') ~ '^(91)?[6-9][0-9]{9}$'
    AND (email IS NULL OR btrim(email) = '' OR email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
    AND (location IS NULL OR btrim(location) = '' OR char_length(btrim(location)) BETWEEN 3 AND 500)
    AND interest IS NOT NULL
    AND char_length(btrim(interest)) BETWEEN 1 AND 100
    AND (message IS NULL OR btrim(message) = '' OR char_length(btrim(message)) BETWEEN 10 AND 1000)
    AND status = 'new'
  );

DROP POLICY IF EXISTS "Anyone can insert subscriptions" ON public.weekly_subscriptions;
CREATE POLICY "Anyone can insert subscriptions"
  ON public.weekly_subscriptions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    AND (phone IS NULL OR char_length(btrim(phone)) <= 32)
    AND is_active = true
  );

DROP POLICY IF EXISTS "Service role can insert email logs" ON public.email_logs;
REVOKE INSERT ON TABLE public.email_logs FROM PUBLIC, anon, authenticated;
GRANT INSERT ON TABLE public.email_logs TO service_role;

-- Server-validated customer order cancellation RPC (replaces blocked client-side orders.update)
CREATE OR REPLACE FUNCTION public.cancel_customer_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order public.orders%ROWTYPE;
  v_was_paid BOOLEAN;
  v_ist_today DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.status IN ('cancelled', 'delivered', 'out_for_delivery') THEN
    RAISE EXCEPTION 'Order cannot be cancelled in its current status';
  END IF;

  IF v_ist_today > (v_order.order_date - 1) THEN
    RAISE EXCEPTION 'Cancellation window has passed (must cancel at least 1 day before delivery)';
  END IF;

  v_was_paid := (v_order.payment_status = 'paid');

  UPDATE public.orders
  SET
    status = 'cancelled',
    payment_status = CASE WHEN v_was_paid THEN 'refunded'::public.payment_status ELSE payment_status END,
    updated_at = now()
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order.id,
    'was_paid', v_was_paid
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_customer_order(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_customer_order(UUID) TO authenticated;
