-- Shared habits can be in any of the six categories, with names as long as in the app.
-- The four older names stay valid: habits shared before this keep them, and the app reads both.
alter table public.shared_habits
  drop constraint shared_habits_category_check,
  add constraint shared_habits_category_check
    check (category in ('quran', 'learning', 'care', 'out', 'faith', 'health', 'people', 'life')),
  drop constraint shared_habits_name_check,
  add constraint shared_habits_name_check check (char_length(name) between 1 and 60);
