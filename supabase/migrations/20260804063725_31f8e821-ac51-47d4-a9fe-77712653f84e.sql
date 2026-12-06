DO $$
BEGIN
  PERFORM cron.unschedule('check-pending-payments-every-15min');
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

DO $$
BEGIN
  PERFORM cron.schedule(
    'check-pending-payments-every-15min',
    '*/15 * * * *',
    $job$
    select net.http_post(
      url := 'https://idfrgyltqhpfxvdyjlga.supabase.co/functions/v1/check-pending-payments',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_kKBrqPUYRKJaUeJSvDlJYw_Zlre_kfu',
        'x-cron-secret', COALESCE((SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret' LIMIT 1), '')
      ),
      body := '{}'::jsonb
    );
    $job$
  );
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipping pg_cron schedule: %', SQLERRM;
END $$;
