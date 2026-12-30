-- Groups share a few chosen habits. People never read these tables or each other's logs
-- directly: every read and change goes through the functions below, which check membership.

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  owner uuid not null references auth.users on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  -- Nothing from before this day is ever shown to the group.
  joined_on date not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on public.group_members (user_id);

create table public.shared_habits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  -- The habit's id for whoever shared it, so members who have the same built-in habit reuse theirs.
  key text not null,
  name text not null check (char_length(name) between 1 and 40),
  icon text not null check (char_length(icon) <= 20),
  category text not null check (category in ('quran', 'learning', 'care', 'out')),
  period text not null check (period in ('day', 'week')),
  target int not null check (target between 1 and 7),
  minutes int check (minutes between 1 and 240),
  created_at timestamptz not null default clock_timestamp()
);
create index on public.shared_habits (group_id);

-- Which of a member's own habits counts for a shared one.
create table public.shared_links (
  shared_id uuid not null references public.shared_habits on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  habit_id text not null,
  primary key (shared_id, user_id)
);

do $$
declare t text;
begin
  foreach t in array array['groups', 'group_members', 'shared_habits', 'shared_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- Internal helpers ---------------------------------------------------------

create function public.is_member(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members where group_id = p_group and user_id = auth.uid())
$$;

create function public.require_owner(p_group uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.groups where id = p_group and owner = auth.uid()) then
    raise exception 'not_owner';
  end if;
end $$;

create function public.insert_shared(p_group uuid, p_habits jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.shared_habits (group_id, key, name, icon, category, period, target, minutes)
  select p_group, h->>'key', h->>'name', h->>'icon', h->>'category', h->>'period', (h->>'target')::int, (h->>'minutes')::int
  from jsonb_array_elements(p_habits) h;
  if (select count(*) from public.shared_habits where group_id = p_group) > 10 then
    raise exception 'too_many_habits';
  end if;
end $$;

create function public.insert_member(p_group uuid, p_name text, p_today date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.group_members where user_id = auth.uid()) >= 10 then
    raise exception 'too_many_groups';
  end if;
  -- The person's own date, but never more than a time zone away from ours.
  insert into public.group_members (group_id, user_id, name, joined_on)
  values (p_group, auth.uid(), trim(p_name), greatest(least(p_today, current_date + 1), current_date - 1))
  on conflict (group_id, user_id) do nothing;
end $$;

-- What the app calls -------------------------------------------------------

create function public.create_group(p_name text, p_my_name text, p_habits jsonb, p_today date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_code text;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  if jsonb_array_length(p_habits) = 0 then raise exception 'no_habits'; end if;
  -- Eight characters that are hard to mix up when read out loud.
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(uuid_send(gen_random_uuid()), 0) % 31), 1), '')
    into v_code from generate_series(1, 8);
  insert into public.groups (name, owner, code) values (trim(p_name), auth.uid(), v_code) returning id into v_id;
  perform public.insert_member(v_id, p_my_name, p_today);
  perform public.insert_shared(v_id, p_habits);
  return v_id;
end $$;

create function public.preview_group(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'members', (select jsonb_agg(m.name order by m.joined_at) from public.group_members m where m.group_id = g.id),
    'habits', (select coalesce(jsonb_agg(h.name order by h.created_at), '[]') from public.shared_habits h where h.group_id = g.id)
  )
  from public.groups g where g.code = upper(trim(p_code)) and auth.uid() is not null
$$;

create function public.join_group(p_code text, p_my_name text, p_today date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'sign_in'; end if;
  -- Locked, so two people can't take the last place together.
  select id into v_id from public.groups where code = upper(trim(p_code)) for update;
  if v_id is null then raise exception 'no_group'; end if;
  if not public.is_member(v_id) and (select count(*) from public.group_members where group_id = v_id) >= 20 then
    raise exception 'group_full';
  end if;
  perform public.insert_member(v_id, p_my_name, p_today);
  return v_id;
end $$;

/* Everything the caller's groups show: members, shared habits, and the days each was done. */
create function public.my_groups(p_from date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'code', g.code,
    'owner', g.owner,
    'members', (
      select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name) order by m.joined_at)
      from public.group_members m where m.group_id = g.id
    ),
    'habits', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', h.id, 'key', h.key, 'name', h.name, 'icon', h.icon, 'category', h.category,
        'period', h.period, 'target', h.target, 'minutes', h.minutes,
        'mine', (select l.habit_id from public.shared_links l where l.shared_id = h.id and l.user_id = auth.uid())
      ) order by h.created_at), '[]')
      from public.shared_habits h where h.group_id = g.id
    ),
    'done', (
      select coalesce(jsonb_agg(jsonb_build_object('member', l.user_id, 'habit', l.shared_id, 'day', d.day)), '[]')
      from public.shared_habits h
      join public.shared_links l on l.shared_id = h.id
      join public.group_members m on m.group_id = g.id and m.user_id = l.user_id
      join public.logs d on d.user_id = l.user_id and l.habit_id = any (d.ids) and d.day >= greatest(p_from, m.joined_on)
      where h.group_id = g.id
    )
  ) order by g.created_at), '[]')
  from public.groups g
  where exists (select 1 from public.group_members me where me.group_id = g.id and me.user_id = auth.uid())
$$;

create function public.link_habit(p_shared uuid, p_habit text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_member((select group_id from public.shared_habits where id = p_shared)) then
    raise exception 'not_member';
  end if;
  insert into public.shared_links values (p_shared, auth.uid(), p_habit)
  on conflict (shared_id, user_id) do update set habit_id = excluded.habit_id;
end $$;

create function public.add_shared_habits(p_group uuid, p_habits jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_owner(p_group);
  perform public.insert_shared(p_group, p_habits);
end $$;

create function public.remove_shared_habit(p_shared uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_owner((select group_id from public.shared_habits where id = p_shared));
  delete from public.shared_habits where id = p_shared;
end $$;

/* Leaves a group, or removes someone from it as the owner. The last one out closes it. */
create function public.leave_group(p_group uuid, p_user uuid default auth.uid()) returns void
language plpgsql security definer set search_path = '' as $$
declare v_next uuid;
begin
  if p_user is distinct from auth.uid() then perform public.require_owner(p_group); end if;
  delete from public.group_members where group_id = p_group and user_id = p_user;
  if not found then return; end if;
  delete from public.shared_links l using public.shared_habits h
    where h.id = l.shared_id and h.group_id = p_group and l.user_id = p_user;
  select user_id into v_next from public.group_members where group_id = p_group order by joined_at limit 1;
  if v_next is null then
    delete from public.groups where id = p_group;
  else
    update public.groups set owner = v_next where id = p_group and owner = p_user;
  end if;
end $$;

-- Functions are open to everyone by default; close them all, then open what the app uses.
do $$
declare f text;
begin
  foreach f in array array[
    'is_member(uuid)', 'require_owner(uuid)', 'insert_shared(uuid, jsonb)', 'insert_member(uuid, text, date)',
    'create_group(text, text, jsonb, date)', 'preview_group(text)', 'join_group(text, text, date)', 'my_groups(date)',
    'link_habit(uuid, text)', 'add_shared_habits(uuid, jsonb)', 'remove_shared_habit(uuid)', 'leave_group(uuid, uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'create_group(text, text, jsonb, date)', 'preview_group(text)', 'join_group(text, text, date)', 'my_groups(date)',
    'link_habit(uuid, text)', 'add_shared_habits(uuid, jsonb)', 'remove_shared_habit(uuid)', 'leave_group(uuid, uuid)'
  ] loop
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
