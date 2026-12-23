-- Run once in the Supabase SQL editor on a database that was seeded before
-- December 2026. Safe to run again. Your quotes, messages and photos are not touched.
begin;
update public.products set name = 'Box for auto level', sub_category = 'Box', description = 'Hard carrying case for an auto level, with shoulder strap.'
  where name = 'Box' and category = 'Accessories';
update public.products set name = 'Tribrach adapter set', sub_category = 'Tribrach', description = 'Tribrach with rotating adapter and optical plummet.'
  where name = 'Tribrach' and category = 'Accessories';
update public.products set name = 'Tribrach adapter set for Leica', sub_category = 'Tribrach', description = 'Tribrach with adapter, optical plummet and Leica-style spigot.'
  where name = 'Adapter' and category = 'Accessories';
insert into public.products (name, category, sub_category, brand, description, is_visible, sort_order)
  select 'Box for total station', 'Accessories', 'Box', 'ASG', 'Hard carrying case for a total station, with metal latches.', true, 59
  where not exists (select 1 from public.products where name = 'Box for total station');
update public.products set description = 'Measuring wheel for walking off distances on site.'
  where name = 'Rodometer';
commit;
