-- The default 5 seconds is too short when the function starts cold.
-- Scheduling under the same name replaces the earlier job.
select cron.schedule('little-remind', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://dfxjgjebbzjjsilhkxgy.supabase.co/functions/v1/remind',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select value from public.server_config where key = 'cron_secret')
    ),
    body := '{"action":"cron"}'::jsonb,
    timeout_milliseconds := 60000
  )
$$);
