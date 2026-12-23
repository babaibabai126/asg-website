-- =====================================================================
-- A S Geosolutions website — Supabase schema, policies and seed data
-- Run this in the Supabase SQL editor (one project).
-- =====================================================================

-- ---------- Extensions ----------
create extension if not exists "pgcrypto";

-- ---------- Tables ----------

create table if not exists public.categories (
  id          bigint generated always as identity primary key,
  name        text not null,
  slug        text not null unique,
  icon_path   text,
  sort_order  int  not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  id           bigint generated always as identity primary key,
  name         text not null,
  category     text not null,
  sub_category text,
  brand        text,
  description  text,
  image_url    text,
  images       jsonb not null default '[]'::jsonb,
  is_visible   boolean not null default true,
  sort_order   int  not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category);
create index if not exists products_visible_idx on public.products(is_visible);

create table if not exists public.quote_requests (
  id         bigint generated always as identity primary key,
  name       text not null,
  company    text,
  phone      text not null,
  email      text,
  items      jsonb not null default '[]'::jsonb,
  notes      text,
  status     text not null default 'New',
  created_at timestamptz not null default now()
);
create index if not exists quotes_status_idx on public.quote_requests(status);

create table if not exists public.contact_messages (
  id         bigint generated always as identity primary key,
  name       text not null,
  phone      text,
  email      text,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Grants (table privileges for the API roles) ----------
-- RLS policies filter which rows a role can see; these grants let the
-- anon / authenticated roles touch the tables at all. Without them the
-- REST/PostgREST API returns "permission denied for table <x>".
grant usage on schema public to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products   to anon, authenticated;
grant all   on public.categories to authenticated;
grant all   on public.products   to authenticated;
grant insert on public.quote_requests   to anon, authenticated;
grant select, update on public.quote_requests  to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------- Row Level Security ----------

alter table public.categories        enable row level security;
alter table public.products          enable row level security;
alter table public.quote_requests    enable row level security;
alter table public.contact_messages  enable row level security;

-- Public can read visible categories and products.
create policy "public read categories"
  on public.categories for select
  using (is_visible = true);

create policy "public read products"
  on public.products for select
  using (is_visible = true);

-- Authenticated admin can do everything with categories and products.
create policy "admin all categories"
  on public.categories for all to authenticated
  using (true) with check (true);

create policy "admin all products"
  on public.products for all to authenticated
  using (true) with check (true);

-- Quote requests: anyone can submit; only admin can read/update.
create policy "public create quote"
  on public.quote_requests for insert to anon, authenticated
  with check (true);

create policy "admin read quotes"
  on public.quote_requests for select to authenticated
  using (true);

create policy "admin update quotes"
  on public.quote_requests for update to authenticated
  using (true) with check (true);

-- Contact messages: anyone can submit; only admin can read/update.
create policy "public create message"
  on public.contact_messages for insert to anon, authenticated
  with check (true);

create policy "admin read messages"
  on public.contact_messages for select to authenticated
  using (true);

create policy "admin update messages"
  on public.contact_messages for update to authenticated
  using (true) with check (true);

-- ---------- Storage bucket for product images ----------

insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

-- Public can read product images; authenticated admin can upload/manage.
create policy "public read product images"
  on storage.objects for select
  using (bucket_id = 'products');

create policy "admin upload product images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'products');

create policy "admin update product images"
  on storage.objects for update to authenticated
  using (bucket_id = 'products');

create policy "admin delete product images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'products');

-- ---------- Seed: categories ----------
truncate public.categories restart identity cascade;
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Levels & Theodolites', 'levels-theodolites', 'M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 100 8 4 4 0 000-8z', 1, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('GPS Handheld', 'gps-handheld', 'M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 7a3 3 0 100 6 3 3 0 000-6z', 2, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Prisms & Miniprisms', 'prisms-miniprisms', 'M12 3l8 4.5v9L12 21l-8-4.5v-9z', 3, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Reflectors', 'reflectors', 'M12 2a10 10 0 100 20 10 10 0 000-20z', 4, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Poles & Bipods', 'poles-bipods', 'M12 2v20M8 6h8M8 12h8', 5, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Tripods', 'tripods', 'M12 3v6M12 9L5 21M12 9v12M12 9l7 12', 6, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Levelling Staffs', 'levelling-staffs', 'M8 2h8v20H8zM8 6h4M8 10h3M8 14h4M8 18h3', 7, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Batteries & Chargers', 'batteries-chargers', 'M3 7h14v10H3zM17 10h3v4h-3', 8, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Laser Distance Meters', 'laser-distance-meters', 'M2 9h13v6H2zM18 12h4M17 8l3-3M17 16l3 3', 9, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Test Hammer', 'test-hammer', 'M4 20l9-9M11 5l4-3 5 5-3 4-6-6z', 10, true);
insert into public.categories (name, slug, icon_path, sort_order, is_visible) values ('Accessories', 'accessories', 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4', 11, true);

-- ---------- Seed: products ----------
truncate public.products restart identity cascade;
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Sokkia B40A', 'Levels & Theodolites', 'Automatic Level', 'Sokkia', 'Compact automatic (dumpy) level with 24x magnification, ideal for general construction levelling.', null, '[]'::jsonb, true, 1);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Bosch GOL26D', 'Levels & Theodolites', 'Automatic Level', 'Bosch', 'Robust automatic level with 26x magnification and built-in compensator for fast setup.', null, '[]'::jsonb, true, 2);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Bosch GOL32D', 'Levels & Theodolites', 'Automatic Level', 'Bosch', 'High-precision automatic level with 32x magnification for accurate levelling on site.', null, '[]'::jsonb, true, 3);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Leica NA324', 'Levels & Theodolites', 'Automatic Level', 'Leica', 'Rugged automatic level with 24x magnification and reliable compensator for everyday survey work.', null, '[]'::jsonb, true, 4);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Geostrong DS24', 'Levels & Theodolites', 'Automatic Level', 'Geostrong', 'Economical automatic level with 24x magnification suited to site levelling and setting out.', null, '[]'::jsonb, true, 5);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Xplorer XAL32', 'Levels & Theodolites', 'Automatic Level', 'Xplorer', 'Automatic level with 32x magnification offering clear optics at a competitive price.', null, '[]'::jsonb, true, 6);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('GeoMarq 2', 'Levels & Theodolites', 'Digital Theodolite', 'GeoMarq', 'Digital theodolite with angle readout and dual-axis compensation for precise measurement.', null, '[]'::jsonb, true, 7);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('eTrex SE', 'GPS Handheld', 'Garmin', 'Garmin', 'Lightweight handheld GPS navigator with paperless geocaching and long battery life.', null, '[]'::jsonb, true, 8);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('eTrex 22x', 'GPS Handheld', 'Garmin', 'Garmin', 'Rugged handheld GPS with topographic mapping and a sunlight-readable colour display.', null, '[]'::jsonb, true, 9);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('eTrex 32x', 'GPS Handheld', 'Garmin', 'Garmin', 'Premium handheld GPS with barometric altimeter, electronic compass and expanded memory.', null, '[]'::jsonb, true, 10);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('12H', 'GPS Handheld', 'Garmin', 'Garmin', 'Basic handheld GPS receiver giving reliable position fixes for field work.', null, '[]'::jsonb, true, 11);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('SP30 - For Sokkia', 'Prisms & Miniprisms', 'Circular Prism', 'Sokkia', 'Standard circular survey prism (30 mm) fitted for Sokkia instruments.', null, '[]'::jsonb, true, 12);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('XSP30 - For Sokkia Big Plate', 'Prisms & Miniprisms', 'Circular Prism', 'Sokkia', 'Circular prism with big plate assembly for Sokkia total stations.', null, '[]'::jsonb, true, 13);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('GP30 - For Topcon', 'Prisms & Miniprisms', 'Circular Prism', 'Topcon', 'Standard 30 mm circular prism compatible with Topcon total stations.', null, '[]'::jsonb, true, 14);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('111 - For Leica', 'Prisms & Miniprisms', 'Circular Prism', 'Leica', 'Circular prism assembly (111 series) for Leica instruments.', null, '[]'::jsonb, true, 15);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('MP30 - For Sokkia (0/-30)', 'Prisms & Miniprisms', 'Mini Prism', 'Sokkia', 'Mini prism with 0/-30 mm constant for Sokkia, ideal for tight corner work.', null, '[]'::jsonb, true, 16);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('MP175 - For Leica (17.5)', 'Prisms & Miniprisms', 'Mini Prism', 'Leica', 'Mini prism with 17.5 mm constant for Leica total stations.', null, '[]'::jsonb, true, 17);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('MP0 - For Leica (0)', 'Prisms & Miniprisms', 'Mini Prism', 'Leica', 'Zero-constant mini prism for Leica, suited to close-range measurement.', null, '[]'::jsonb, true, 18);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Sliding - Myzox style', 'Prisms & Miniprisms', 'Mini Prism', 'Myzox', 'Sliding mini prism in Myzox style for convenient offset adjustment on the pole.', null, '[]'::jsonb, true, 19);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Minipole - 4 poles 30cm each', 'Prisms & Miniprisms', 'Mini Prism', 'ASG', 'Minipole set of four 30 cm sections for mini prism use in confined spaces.', null, '[]'::jsonb, true, 20);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Reflect Target - For Leica', 'Reflectors', 'Reflector', 'Leica', 'Reflector target for Leica instruments used for non-prism reflectorless work.', null, '[]'::jsonb, true, 21);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Reflect Sheet 3M', 'Reflectors', 'Reflector', '3M', 'Self-adhesive 3M reflective sheet for marking targets on structures.', null, '[]'::jsonb, true, 22);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2.15 m Telescopic', 'Poles & Bipods', 'Pole for Prisms', 'ASG', 'Telescopic prism pole extending to 2.15 m with graduated markings.', null, '[]'::jsonb, true, 23);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2.60 m Telescopic', 'Poles & Bipods', 'Pole for Prisms', 'ASG', 'Telescopic prism pole extending to 2.60 m for taller sight lines.', null, '[]'::jsonb, true, 24);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2.15 m for Leica', 'Poles & Bipods', 'Pole for Prisms', 'Leica', '2.15 m prism pole with Leica-compatible mount and bubble level.', null, '[]'::jsonb, true, 25);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2.20 m Telescopic with Compass', 'Poles & Bipods', 'Pole for GPS (DGPS)', 'ASG', '2.20 m telescopic GPS pole with integrated compass for RTK/DGPS rovers.', null, '[]'::jsonb, true, 26);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2.50 m Telescopic', 'Poles & Bipods', 'Pole for GPS (DGPS)', 'ASG', '2.50 m telescopic pole for GPS rovers requiring extra height.', null, '[]'::jsonb, true, 27);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2 m in 2 sections', 'Poles & Bipods', 'Pole for GPS (DGPS)', 'ASG', '2 m GPS pole in two screw-together sections for easy transport.', null, '[]'::jsonb, true, 28);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('2 m in 4 sections', 'Poles & Bipods', 'Pole for GPS (DGPS)', 'ASG', '2 m GPS pole in four compact sections, ideal for field kits.', null, '[]'::jsonb, true, 29);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('30 cm Extension', 'Poles & Bipods', 'Pole for GPS (DGPS)', 'ASG', '30 cm extension section to add height to any prism or GPS pole.', null, '[]'::jsonb, true, 30);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('For Prism Pole', 'Poles & Bipods', 'Bipods', 'ASG', 'Bipod support that holds a prism pole steady hands-free during measurement.', null, '[]'::jsonb, true, 31);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Aluminium - Single and Double Lock', 'Tripods', 'Tripods for Level', 'ASG', 'Aluminium tripod for auto levels, available with single or double clamp locking.', null, '[]'::jsonb, true, 32);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Aluminium, Fiberglass, Wooden', 'Tripods', 'Tripods for Total Station', 'ASG', 'Tripods for total stations in aluminium, fiberglass or wooden builds to suit site needs.', null, '[]'::jsonb, true, 33);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Aluminium push button style', 'Tripods', 'Tripods for Prism Poles', 'ASG', 'Prism-pole tripod with push-button quick-release height adjustment.', null, '[]'::jsonb, true, 34);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Aluminium crocodile style', 'Tripods', 'Tripods for Prism Poles', 'ASG', 'Crocodile-style aluminium tripod for holding prism poles on uneven ground.', null, '[]'::jsonb, true, 35);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('4 m', 'Levelling Staffs', 'Aluminium', 'ASG', '4 m aluminium levelling staff with clear graduated markings.', null, '[]'::jsonb, true, 36);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('5 m', 'Levelling Staffs', 'Aluminium', 'ASG', '5 m aluminium levelling staff for extended reach levelling work.', null, '[]'::jsonb, true, 37);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('6 m', 'Levelling Staffs', 'Aluminium', 'ASG', '6 m aluminium levelling staff for deep-cut and high-rise work.', null, '[]'::jsonb, true, 38);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('8 m', 'Levelling Staffs', 'Aluminium', 'ASG', '8 m telescopic aluminium staff for large-elevation levelling.', null, '[]'::jsonb, true, 39);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('BDC46C', 'Batteries & Chargers', 'Batteries', 'Sokkia', 'Replacement Ni-MH battery for Sokkia total stations.', null, '[]'::jsonb, true, 40);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('BDC70', 'Batteries & Chargers', 'Batteries', 'Sokkia', 'Replacement battery pack for Sokkia instruments.', null, '[]'::jsonb, true, 41);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('BDC71', 'Batteries & Chargers', 'Batteries', 'Sokkia', 'Replacement battery for newer Sokkia total stations.', null, '[]'::jsonb, true, 42);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('BDC72', 'Batteries & Chargers', 'Batteries', 'Sokkia', 'High-capacity replacement battery for Sokkia total stations.', null, '[]'::jsonb, true, 43);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('CDC68D', 'Batteries & Chargers', 'Chargers', 'Sokkia', 'Battery charger for Sokkia BDC-series batteries.', null, '[]'::jsonb, true, 44);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('CDC77D', 'Batteries & Chargers', 'Chargers', 'Sokkia', 'Dual-bay charger for Sokkia BDC-series batteries.', null, '[]'::jsonb, true, 45);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Stanley 40 m', 'Laser Distance Meters', 'Stanley', 'Stanley', 'Stanley laser distance meter with 40 m range for quick site measurement.', null, '[]'::jsonb, true, 46);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Stanley 60 m', 'Laser Distance Meters', 'Stanley', 'Stanley', 'Stanley laser distance meter with 60 m range and area/volume modes.', null, '[]'::jsonb, true, 47);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Stanley 100 m', 'Laser Distance Meters', 'Stanley', 'Stanley', 'Stanley laser distance meter with 100 m range for long-distance checks.', null, '[]'::jsonb, true, 48);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Bosch 30 m', 'Laser Distance Meters', 'Bosch', 'Bosch', 'Bosch laser distance meter with 30 m range, compact and easy to use.', null, '[]'::jsonb, true, 49);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Bosch 40 m', 'Laser Distance Meters', 'Bosch', 'Bosch', 'Bosch laser distance meter with 40 m range and multi-surface capability.', null, '[]'::jsonb, true, 50);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Bosch 50 m', 'Laser Distance Meters', 'Bosch', 'Bosch', 'Bosch laser distance meter with 50 m range for professional site use.', null, '[]'::jsonb, true, 51);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Prexiso 65 m', 'Laser Distance Meters', 'Prexiso', 'Prexiso', 'Prexiso laser distance meter with 65 m range and Bluetooth data output.', null, '[]'::jsonb, true, 52);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Analog - Langry', 'Test Hammer', 'Concrete Test', 'Langry', 'Analog concrete test hammer (Schmidt type) by Langry for in-situ strength testing.', null, '[]'::jsonb, true, 53);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Analog - Geostrong', 'Test Hammer', 'Concrete Test', 'Geostrong', 'Analog concrete test hammer by Geostrong for non-destructive strength checks.', null, '[]'::jsonb, true, 54);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Analog - Geostar', 'Test Hammer', 'Concrete Test', 'Geostar', 'Analog concrete test hammer by Geostar for uniformity testing of concrete.', null, '[]'::jsonb, true, 55);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Digital - Langry', 'Test Hammer', 'Concrete Test', 'Langry', 'Digital concrete test hammer by Langry with electronic readout and data storage.', null, '[]'::jsonb, true, 56);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Box for auto level', 'Accessories', 'Box', 'ASG', 'Hard carrying case for an auto level, with shoulder strap.', null, '[]'::jsonb, true, 57);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Box for total station', 'Accessories', 'Box', 'ASG', 'Hard carrying case for a total station, with metal latches.', null, '[]'::jsonb, true, 58);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Tribrach adapter set', 'Accessories', 'Tribrach', 'ASG', 'Tribrach with rotating adapter and optical plummet.', null, '[]'::jsonb, true, 59);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Tribrach adapter set for Leica', 'Accessories', 'Tribrach', 'ASG', 'Tribrach with adapter, optical plummet and Leica-style spigot.', null, '[]'::jsonb, true, 60);
insert into public.products (name, category, sub_category, brand, description, image_url, images, is_visible, sort_order) values ('Rodometer', 'Accessories', 'Rodometer', 'CST', 'Measuring wheel for walking off distances on site.', null, '[]'::jsonb, true, 61);

-- ---------- Admin user ----------
-- Create your admin login in the Supabase dashboard:
--   Authentication > Users > Add user > email + password (mark Auto Confirm).
-- That user can then sign in at /admin.html. No SQL needed here.

-- Done. Verify counts:
select (select count(*) from public.categories) as categories,
       (select count(*) from public.products)   as products;
