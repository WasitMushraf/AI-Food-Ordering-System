-- =============================================================================
-- AI-Powered Food Ordering & Restaurant Management System
-- Phase 6: Supabase Database Schema, Triggers, RLS Policies & Seed Data
-- =============================================================================
-- Run this entire script once in:
--   Supabase Dashboard -> SQL Editor -> New query -> Paste -> Run
--
-- This script is written to be safe to re-run (uses IF NOT EXISTS / DROP ...
-- IF EXISTS / ON CONFLICT DO NOTHING where appropriate).
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid() (usually already enabled on Supabase)
create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. TABLES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- profiles: stores extra user details linked 1-to-1 with auth.users
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  address text not null default '',
  role text not null default 'customer'
    check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- categories: menu categories (Burgers, Pizza, Pasta, etc.)
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- products: food items shown on the menu
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  image_url text not null default '',
  is_available boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helpful indexes for menu filtering and lookups
create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_is_available on public.products (is_available);

-- -----------------------------------------------------------------------------
-- orders: customer orders
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled')),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  delivery_address text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_status on public.orders (status);

-- -----------------------------------------------------------------------------
-- order_items: individual dishes inside an order
-- -----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);

-- =============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- =============================================================================

-- Automatically keep updated_at current on row updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Helper function to check if the current logged-in user is an admin.
-- SECURITY DEFINER avoids infinite recursion when RLS policies on other
-- tables (or on profiles itself) need to look up the user's role.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Prevent regular users from escalating their own role (e.g. customer -> admin)
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow changes made by admins or from the Supabase SQL Editor / service role
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only admins can change a user role.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_change on public.profiles;
create trigger trg_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Automatically create a profile row whenever a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- -----------------------------------------------------------------------------
-- profiles policies: users can read and update ONLY their own profile
-- -----------------------------------------------------------------------------
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- categories policies: readable by everyone; write access for admins only
-- -----------------------------------------------------------------------------
drop policy if exists "Categories are readable by everyone" on public.categories;
create policy "Categories are readable by everyone"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- products policies: readable by everyone; write access for admins only
-- -----------------------------------------------------------------------------
drop policy if exists "Products are readable by everyone" on public.products;
create policy "Products are readable by everyone"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- orders policies:
--   - Customers can view and create only their own orders
--   - Admins can view and update all orders
-- -----------------------------------------------------------------------------
drop policy if exists "Customers can view own orders and admins view all" on public.orders;
create policy "Customers can view own orders and admins view all"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers can create their own orders" on public.orders;
create policy "Customers can create their own orders"
  on public.orders
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Admins can update all orders" on public.orders;
create policy "Admins can update all orders"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- order_items policies:
--   - Customers can view and create items only for their own orders
--   - Admins can view and update all order items
-- -----------------------------------------------------------------------------
drop policy if exists "Customers can view own order items and admins view all" on public.order_items;
create policy "Customers can view own order items and admins view all"
  on public.order_items
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = auth.uid()
    )
  );

drop policy if exists "Customers can create items for their own orders" on public.order_items;
create policy "Customers can create items for their own orders"
  on public.order_items
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update order items" on public.order_items;
create policy "Admins can update order items"
  on public.order_items
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- 4. SAMPLE SEED DATA (matches Phase 4 & 5 menu items)
-- =============================================================================

insert into public.categories (name, slug, description, display_order)
values
  ('Burgers', 'burgers', 'Fresh smashed burgers and crispy chicken sandwiches.', 1),
  ('Pizza', 'pizza', 'Personal pies and late-night slice trays.', 2),
  ('Pasta', 'pasta', 'Warm comfort pasta bowls made to order.', 3),
  ('Salads', 'salads', 'Light and crisp greens between classes.', 4),
  ('Desserts', 'desserts', 'Sweet treats for a quick study break.', 5),
  ('Drinks', 'drinks', 'Cold refreshers and campus favorites.', 6)
on conflict (slug) do nothing;

insert into public.products (
  category_id,
  slug,
  name,
  description,
  price,
  image_url,
  is_available,
  is_featured
)
values
  (
    (select id from public.categories where slug = 'burgers'),
    'classic-smash-burger',
    'Classic Smash Burger',
    'A thin smashed beef patty with melted cheddar, pickles, and a soft potato bun. Served with a small side of fries.',
    950.00,
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80',
    true,
    true
  ),
  (
    (select id from public.categories where slug = 'burgers'),
    'crispy-chicken-sandwich',
    'Crispy Chicken Sandwich',
    'Buttermilk chicken with a crunchy crust, cool slaw, and a mild honey glaze on a toasted bun.',
    875.00,
    'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=1200&q=80',
    true,
    true
  ),
  (
    (select id from public.categories where slug = 'pizza'),
    'garden-margherita',
    'Garden Margherita',
    'A personal pizza with tomato sauce, fresh mozzarella, and basil. Baked until the crust is spotted and crisp.',
    1100.00,
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
    true,
    true
  ),
  (
    (select id from public.categories where slug = 'pizza'),
    'pepperoni-slice-tray',
    'Pepperoni Slice Tray',
    'Four pepperoni slices with a little extra cheese. Easy to share or keep for a late study night.',
    1250.00,
    'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=1200&q=80',
    true,
    false
  ),
  (
    (select id from public.categories where slug = 'pasta'),
    'tomato-basil-pasta',
    'Tomato Basil Pasta',
    'Short pasta in a slow tomato sauce with garlic, basil, and a spoon of olive oil. Vegetarian.',
    1025.00,
    'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80',
    true,
    false
  ),
  (
    (select id from public.categories where slug = 'salads'),
    'market-greens',
    'Market Greens',
    'Crisp greens, cucumber, tomato, and toasted seeds with a lemon dressing. A lighter plate between classes.',
    750.00,
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80',
    true,
    false
  ),
  (
    (select id from public.categories where slug = 'desserts'),
    'warm-brownie',
    'Warm Brownie',
    'A small chocolate brownie with a soft center. Best eaten while it is still warm.',
    450.00,
    'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1200&q=80',
    true,
    false
  ),
  (
    (select id from public.categories where slug = 'drinks'),
    'citrus-cooler',
    'Citrus Cooler',
    'Orange and lemon over ice, lightly sweetened. No caffeine.',
    325.00,
    'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1200&q=80',
    true,
    false
  ),
  (
    (select id from public.categories where slug = 'drinks'),
    'mango-lassi',
    'Mango Lassi',
    'A thick mango yogurt drink. Sold out today, so it cannot be added to the cart.',
    375.00,
    'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=1200&q=80',
    false,
    false
  )
on conflict (slug) do nothing;

-- =============================================================================
-- 5. OPTIONAL: PROMOTE YOUR FIRST ADMIN USER (run AFTER signing up in Phase 7)
-- =============================================================================
-- Replace the email below with your own signed-up account email, uncomment,
-- and run it in the Supabase SQL Editor:
--
-- update public.profiles
-- set role = 'admin'
-- where email = 'you@example.com';
