-- Short notes on a day, by habit id, such as {"quran-memorize": "Al-Mulk 1-10"}.
alter table public.logs add column notes jsonb not null default '{}';
