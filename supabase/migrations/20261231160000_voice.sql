-- Egyptian Arabic speaks differently to a woman (f) and a man (m). Empty until someone chooses.
alter table public.reminders add column voice text check (voice in ('f', 'm'));
-- Every message so far was written to a woman.
update public.reminders set voice = 'f';
