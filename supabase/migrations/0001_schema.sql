-- Craftsy marketplace schema
-- Apply in order: 0001_schema.sql → 0002_functions.sql → 0003_policies.sql → 0004_storage.sql
-- Then optionally: supabase/seed.sql (categories) and supabase/seed-demo.sql (sample marketplace data).

create extension if not exists pgcrypto with schema extensions;

create sequence if not exists public.order_number_seq start 1001;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users, created by trigger in 0002_functions.sql)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'creator', 'admin')),
  is_suspended boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Creator profiles
-- ---------------------------------------------------------------------------
create table if not exists public.creator_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  headline text not null default '',
  bio text not null default '',
  skills text[] not null default '{}',
  city text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default 'Sparkles',
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Services and packages
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  title text not null check (char_length(title) between 5 and 100),
  description text not null default '',
  thumbnail_url text,
  gallery_urls text[] not null default '{}',
  tags text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'published', 'paused', 'flagged')),
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_popular boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_creator_id_idx on public.services (creator_id);
create index if not exists services_category_id_idx on public.services (category_id);
create index if not exists services_status_idx on public.services (status);

create table if not exists public.service_packages (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  tier text not null check (tier in ('basic', 'standard', 'premium')),
  name text not null,
  description text not null default '',
  price_inr integer not null check (price_inr between 49 and 500000),
  delivery_days integer not null check (delivery_days between 1 and 90),
  revisions integer not null check (revisions between 0 and 20),
  features text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (service_id, tier)
);

create index if not exists service_packages_service_id_idx
  on public.service_packages (service_id);

-- ---------------------------------------------------------------------------
-- Creator portfolios
-- ---------------------------------------------------------------------------
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  title text not null,
  description text,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists portfolios_creator_id_idx on public.portfolios (creator_id);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'CS-' || to_char(now(), 'YYMM') || '-' ||
    lpad(nextval('public.order_number_seq')::text, 5, '0')
  ),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  creator_id uuid not null references public.creator_profiles (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  package_id uuid not null references public.service_packages (id) on delete restrict,
  package_tier text not null check (package_tier in ('basic', 'standard', 'premium')),
  package_name text not null,
  requirements text not null default '',
  amount_inr integer not null check (amount_inr > 0),
  platform_fee_inr integer not null check (platform_fee_inr >= 0),
  creator_share_inr integer not null check (creator_share_inr >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'pending' check (
    status in (
      'pending', 'accepted', 'in_progress', 'delivered',
      'revision_requested', 'completed', 'cancelled'
    )
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'created', 'paid', 'failed', 'refunded')
  ),
  razorpay_order_id text,
  razorpay_payment_id text,
  paid_at timestamptz,
  delivery_days integer not null check (delivery_days between 1 and 90),
  revisions_limit integer not null check (revisions_limit between 0 and 20),
  revisions_used integer not null default 0 check (revisions_used >= 0),
  accepted_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_fee_split_check check (platform_fee_inr = round(amount_inr * 0.15)),
  constraint orders_share_check check (creator_share_inr = amount_inr - platform_fee_inr),
  constraint orders_revisions_check check (revisions_used <= revisions_limit)
);

create index if not exists orders_customer_id_idx on public.orders (customer_id);
create index if not exists orders_creator_id_idx on public.orders (creator_id);
create index if not exists orders_service_id_idx on public.orders (service_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_razorpay_order_idx on public.orders (razorpay_order_id);
create unique index if not exists orders_razorpay_payment_idx
  on public.orders (razorpay_payment_id)
  where razorpay_payment_id is not null;

-- ---------------------------------------------------------------------------
-- Order files (metadata for objects in the private order-files bucket)
-- ---------------------------------------------------------------------------
create table if not exists public.order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  uploader_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('requirement', 'deliverable', 'revision_deliverable')),
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  message text,
  created_at timestamptz not null default now()
);

create index if not exists order_files_order_id_idx on public.order_files (order_id);

-- ---------------------------------------------------------------------------
-- Order conversations
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_id_idx
  on public.messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- Reviews (one per completed order)
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  creator_id uuid not null references public.creator_profiles (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  is_hidden boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_service_id_idx on public.reviews (service_id);
create index if not exists reviews_creator_id_idx on public.reviews (creator_id);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  type text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_id_idx
  on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security is enabled immediately so no table is ever exposed by
-- default. Policies and grants are added in 0003_policies.sql.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.creator_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.services enable row level security;
alter table public.service_packages enable row level security;
alter table public.portfolios enable row level security;
alter table public.orders enable row level security;
alter table public.order_files enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
