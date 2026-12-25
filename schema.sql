-- CARDY PIE database schema
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  collection text not null default 'editing' check (collection in ('editing','custom','other')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  catalog_code text not null unique,
  price numeric(14,2) not null default 0 check (price >= 0),
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  images text[] not null default '{}',
  package_options text not null default '',
  order_terms text not null default '',
  is_best_seller boolean not null default false,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'CARDY PIE',
  tagline text not null default 'A Little Piece of Creativity ♡',
  brand_description text not null default 'A little creative space for all your lovely ideas.',
  telegram_username text not null default 'zhaolusyh',
  whatsapp_url text not null default '',
  instagram_url text not null default '',
  logo_url text not null default '',
  hero_image_url text not null default '',
  catalog_banner_url text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

insert into public.categories (name, slug, collection, sort_order) values
('Card Mensive','card-mensive','editing',1),
('Couple Icons','couple-icons','editing',2),
('Manips','manips','editing',3),
('Loveboard','loveboard','editing',4),
('Couple Layout','couple-layout','editing',5),
('Birthday Edits','birthday-edits','editing',6),
('Photo Editing','photo-editing','editing',7),
('Flipbook','flipbook','custom',8),
('Scrapbook','scrapbook','custom',9),
('Instagram Design','instagram-design','custom',10),
('Custom Design','custom-design','custom',11),
('Lainnya','lainnya','other',12)
on conflict (slug) do nothing;

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;

create policy "admins can read own admin row" on public.admins
for select to authenticated using (user_id = auth.uid());

create policy "public can read categories" on public.categories
for select to anon, authenticated using (true);
create policy "admins can insert categories" on public.categories
for insert to authenticated with check (public.is_admin());
create policy "admins can update categories" on public.categories
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins can delete categories" on public.categories
for delete to authenticated using (public.is_admin());

create policy "public can read published products" on public.products
for select to anon, authenticated using (is_published = true or public.is_admin());
create policy "admins can insert products" on public.products
for insert to authenticated with check (public.is_admin());
create policy "admins can update products" on public.products
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins can delete products" on public.products
for delete to authenticated using (public.is_admin());

create policy "public can read site settings" on public.site_settings
for select to anon, authenticated using (true);
create policy "admins can update site settings" on public.site_settings
for update to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

create policy "public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');
create policy "admins can upload product images" on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "admins can update product images" on storage.objects
for update to authenticated using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());
create policy "admins can delete product images" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
