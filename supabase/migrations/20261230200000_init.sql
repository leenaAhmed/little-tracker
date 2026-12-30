create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.habits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  position int not null default 0,
  data jsonb not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table public.logs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  ids text[] not null default '{}',
  primary key (user_id, day)
);

create table public.reminders (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  timezone text not null default 'Africa/Cairo',
  nudge_at text check (nudge_at ~ '^\d\d:\d\d$'),
  night_at text check (night_at ~ '^\d\d:\d\d$')
);

create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null
);
create index on public.push_subscriptions (user_id);

-- Everyone sees and changes only their own rows.
do $$
declare t text;
begin
  foreach t in array array['habits', 'logs', 'reminders', 'push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
end $$;

-- Server only: no policies, no grants to people.
create table public.sent_reminders (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  kind text not null,
  primary key (user_id, day, kind)
);
create table public.server_config (key text primary key, value text not null);
alter table public.sent_reminders enable row level security;
alter table public.server_config enable row level security;
revoke all on public.sent_reminders, public.server_config from anon, authenticated;
grant select, insert, update, delete on public.sent_reminders, public.server_config to service_role;

insert into public.server_config values ('cron_secret', gen_random_uuid()::text || gen_random_uuid()::text);

select cron.schedule('little-remind', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://dfxjgjebbzjjsilhkxgy.supabase.co/functions/v1/remind',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (select value from public.server_config where key = 'cron_secret')
    ),
    body := '{"action":"cron"}'::jsonb
  )
$$);
select cron.schedule('little-cleanup', '0 3 * * *', $$
  delete from public.sent_reminders where day < current_date - 7
$$);
