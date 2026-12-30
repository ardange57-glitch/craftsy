-- Craftsy: table privileges, Row Level Security policies and read views.
-- Table grants and RLS are separate layers: column-level grants stop clients
-- from writing privileged columns (roles, payments, featured flags), while the
-- policies decide which rows each role may touch.

grant usage, select on sequence public.order_number_seq to authenticated, service_role;

-- ===========================================================================
-- profiles
-- ===========================================================================
revoke all on public.profiles from anon, authenticated;
-- anon may read only rows allowed by profiles_select_public_creators below
-- (needed by the security_invoker service_listings view).
grant select on public.profiles to anon, authenticated;
grant insert (id, email, full_name, avatar_url) on public.profiles to authenticated;
grant update (full_name, avatar_url, phone) on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_select_public_creators on public.profiles;
create policy profiles_select_public_creators on public.profiles
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.user_id = profiles.id and cp.status = 'approved'
    )
  );

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin on public.profiles
  for select to authenticated
  using (public.is_admin());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ===========================================================================
-- creator_profiles
-- ===========================================================================
revoke all on public.creator_profiles from anon, authenticated;
grant select on public.creator_profiles to anon, authenticated;
grant insert (user_id, headline, bio, skills, city, status) on public.creator_profiles to authenticated;
grant update (headline, bio, skills, city) on public.creator_profiles to authenticated;
grant all on public.creator_profiles to service_role;

drop policy if exists creator_profiles_select_approved on public.creator_profiles;
create policy creator_profiles_select_approved on public.creator_profiles
  for select to anon, authenticated
  using (status = 'approved');

drop policy if exists creator_profiles_select_own on public.creator_profiles;
create policy creator_profiles_select_own on public.creator_profiles
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists creator_profiles_select_admin on public.creator_profiles;
create policy creator_profiles_select_admin on public.creator_profiles
  for select to authenticated
  using (public.is_admin());

drop policy if exists creator_profiles_insert_own on public.creator_profiles;
create policy creator_profiles_insert_own on public.creator_profiles
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and not p.is_suspended
    )
  );

drop policy if exists creator_profiles_update_own on public.creator_profiles;
create policy creator_profiles_update_own on public.creator_profiles
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ===========================================================================
-- categories (read-only for clients, managed by service role)
-- ===========================================================================
revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;

drop policy if exists categories_select_all on public.categories;
create policy categories_select_all on public.categories
  for select to anon, authenticated
  using (true);

-- ===========================================================================
-- services
-- ===========================================================================
revoke all on public.services from anon, authenticated;
grant select on public.services to anon, authenticated;
grant insert (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status)
  on public.services to authenticated;
grant update (category_id, title, description, thumbnail_url, gallery_urls, tags, status)
  on public.services to authenticated;
grant delete on public.services to authenticated;
grant all on public.services to service_role;

drop policy if exists services_select_public on public.services;
create policy services_select_public on public.services
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists services_select_own on public.services;
create policy services_select_own on public.services
  for select to authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = services.creator_id and cp.user_id = auth.uid()
    )
  );

drop policy if exists services_select_admin on public.services;
create policy services_select_admin on public.services
  for select to authenticated
  using (public.is_admin());

drop policy if exists services_insert_own on public.services;
create policy services_insert_own on public.services
  for insert to authenticated
  with check (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = services.creator_id
        and cp.user_id = auth.uid()
        and (cp.status = 'approved' or services.status = 'draft')
    )
  );

drop policy if exists services_update_own on public.services;
create policy services_update_own on public.services
  for update to authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = services.creator_id and cp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = services.creator_id
        and cp.user_id = auth.uid()
        and (cp.status = 'approved' or services.status = 'draft')
    )
  );

drop policy if exists services_delete_own on public.services;
create policy services_delete_own on public.services
  for delete to authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = services.creator_id and cp.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- service_packages
-- ===========================================================================
revoke all on public.service_packages from anon, authenticated;
grant select on public.service_packages to anon, authenticated;
grant insert, update, delete on public.service_packages to authenticated;
grant all on public.service_packages to service_role;

drop policy if exists service_packages_select_visible on public.service_packages;
create policy service_packages_select_visible on public.service_packages
  for select to anon, authenticated
  using (
    -- The parent services policy decides what the caller can see.
    exists (select 1 from public.services s where s.id = service_packages.service_id)
  );

drop policy if exists service_packages_write_own on public.service_packages;
create policy service_packages_write_own on public.service_packages
  for all to authenticated
  using (
    exists (
      select 1
      from public.services s
      join public.creator_profiles cp on cp.id = s.creator_id
      where s.id = service_packages.service_id and cp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.services s
      join public.creator_profiles cp on cp.id = s.creator_id
      where s.id = service_packages.service_id and cp.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- portfolios
-- ===========================================================================
revoke all on public.portfolios from anon, authenticated;
grant select on public.portfolios to anon, authenticated;
grant insert, update, delete on public.portfolios to authenticated;
grant all on public.portfolios to service_role;

drop policy if exists portfolios_select_public on public.portfolios;
create policy portfolios_select_public on public.portfolios
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = portfolios.creator_id and cp.status = 'approved'
    )
  );

drop policy if exists portfolios_select_own on public.portfolios;
create policy portfolios_select_own on public.portfolios
  for select to authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = portfolios.creator_id and cp.user_id = auth.uid()
    )
  );

drop policy if exists portfolios_select_admin on public.portfolios;
create policy portfolios_select_admin on public.portfolios
  for select to authenticated
  using (public.is_admin());

drop policy if exists portfolios_write_own on public.portfolios;
create policy portfolios_write_own on public.portfolios
  for all to authenticated
  using (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = portfolios.creator_id and cp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.creator_profiles cp
      where cp.id = portfolios.creator_id and cp.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- orders
--   status/payment columns are writable only through the app's server code:
--   - authenticated may update workflow timestamps + revisions_used, and the
--     BEFORE UPDATE trigger validates the transition for their role.
--   - payment_status, razorpay_* and paid_at are service-role only, written
--     after signature verification (checkout action) or webhook validation.
-- ===========================================================================
revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
grant insert (customer_id, creator_id, service_id, package_id, package_tier, package_name,
              requirements, amount_inr, platform_fee_inr, creator_share_inr,
              delivery_days, revisions_limit, status, payment_status)
  on public.orders to authenticated;
grant update (status, accepted_at, delivered_at, completed_at, cancelled_at,
              revisions_used, updated_at)
  on public.orders to authenticated;
grant all on public.orders to service_role;

drop policy if exists orders_select_participant on public.orders;
create policy orders_select_participant on public.orders
  for select to authenticated
  using (
    customer_id = auth.uid()
    or exists (
      select 1 from public.creator_profiles cp
      where cp.id = orders.creator_id and cp.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists orders_insert_customer on public.orders;
create policy orders_insert_customer on public.orders
  for insert to authenticated
  with check (
    customer_id = auth.uid()
    and status = 'pending'
    and payment_status = 'unpaid'
    and currency = 'INR'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and not p.is_suspended
    )
    and exists (
      select 1
      from public.service_packages sp
      join public.services s on s.id = sp.service_id
      join public.creator_profiles cp on cp.id = s.creator_id
      where sp.id = orders.package_id
        and s.id = orders.service_id
        and s.creator_id = orders.creator_id
        and s.status = 'published'
        and cp.status = 'approved'
        and cp.user_id <> auth.uid()
        and sp.tier = orders.package_tier
        and sp.name = orders.package_name
        and sp.price_inr = orders.amount_inr
        and sp.delivery_days = orders.delivery_days
        and sp.revisions = orders.revisions_limit
        and orders.platform_fee_inr = round(orders.amount_inr * 0.15)
        and orders.creator_share_inr = orders.amount_inr - orders.platform_fee_inr
    )
  );

drop policy if exists orders_update_participant on public.orders;
create policy orders_update_participant on public.orders
  for update to authenticated
  using (
    customer_id = auth.uid()
    or exists (
      select 1 from public.creator_profiles cp
      where cp.id = orders.creator_id and cp.user_id = auth.uid()
    )
  )
  with check (
    customer_id = auth.uid()
    or exists (
      select 1 from public.creator_profiles cp
      where cp.id = orders.creator_id and cp.user_id = auth.uid()
    )
  );

-- ===========================================================================
-- order_files
-- ===========================================================================
revoke all on public.order_files from anon, authenticated;
grant select, insert, delete on public.order_files to authenticated;
grant all on public.order_files to service_role;

drop policy if exists order_files_select_participant on public.order_files;
create policy order_files_select_participant on public.order_files
  for select to authenticated
  using (
    -- The orders policy restricts this subquery to participant orders.
    exists (select 1 from public.orders o where o.id = order_files.order_id)
  );

drop policy if exists order_files_insert_participant on public.order_files;
create policy order_files_insert_participant on public.order_files
  for insert to authenticated
  with check (
    uploader_id = auth.uid()
    and (
      (
        kind = 'requirement'
        and exists (
          select 1 from public.orders o
          where o.id = order_files.order_id
            and o.customer_id = auth.uid()
            and o.status = 'pending'
        )
      )
      or (
        kind in ('deliverable', 'revision_deliverable')
        and exists (
          select 1
          from public.orders o
          join public.creator_profiles cp on cp.id = o.creator_id
          where o.id = order_files.order_id
            and cp.user_id = auth.uid()
            and o.payment_status = 'paid'
            and o.status in ('accepted', 'in_progress', 'revision_requested')
        )
      )
    )
  );

drop policy if exists order_files_delete_own on public.order_files;
create policy order_files_delete_own on public.order_files
  for delete to authenticated
  using (uploader_id = auth.uid());

-- ===========================================================================
-- conversations + messages
-- ===========================================================================
revoke all on public.conversations from anon, authenticated;
grant select, insert on public.conversations to authenticated;
grant all on public.conversations to service_role;

drop policy if exists conversations_select_participant on public.conversations;
create policy conversations_select_participant on public.conversations
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = conversations.order_id)
  );

drop policy if exists conversations_insert_participant on public.conversations;
create policy conversations_insert_participant on public.conversations
  for insert to authenticated
  with check (
    exists (select 1 from public.orders o where o.id = conversations.order_id)
  );

revoke all on public.messages from anon, authenticated;
grant select, insert on public.messages to authenticated;
grant all on public.messages to service_role;

drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages
  for select to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      join public.orders o on o.id = c.order_id
      where c.id = messages.conversation_id
        and (
          o.customer_id = auth.uid()
          or exists (
            select 1 from public.creator_profiles cp
            where cp.id = o.creator_id and cp.user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.conversations c
      join public.orders o on o.id = c.order_id
      where c.id = messages.conversation_id
        and (
          o.customer_id = auth.uid()
          or exists (
            select 1 from public.creator_profiles cp
            where cp.id = o.creator_id and cp.user_id = auth.uid()
          )
        )
    )
  );

-- ===========================================================================
-- reviews
-- ===========================================================================
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant all on public.reviews to service_role;

drop policy if exists reviews_select_public on public.reviews;
create policy reviews_select_public on public.reviews
  for select to anon, authenticated
  using (not is_hidden);

drop policy if exists reviews_select_admin on public.reviews;
create policy reviews_select_admin on public.reviews
  for select to authenticated
  using (public.is_admin());

drop policy if exists reviews_insert_customer on public.reviews;
create policy reviews_insert_customer on public.reviews
  for insert to authenticated
  with check (
    customer_id = auth.uid()
    and is_hidden = false
    and exists (
      select 1 from public.orders o
      where o.id = reviews.order_id
        and o.customer_id = auth.uid()
        and o.service_id = reviews.service_id
        and o.creator_id = reviews.creator_id
        and o.status = 'completed'
    )
  );

-- ===========================================================================
-- notifications (created by security definer triggers only)
-- ===========================================================================
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.notifications to service_role;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ===========================================================================
-- Read views
-- ===========================================================================

-- Public service catalog with creator, rating and price aggregates.
-- security_invoker: the caller's RLS on services / profiles / reviews applies.
create or replace view public.service_listings
with (security_invoker = true)
as
select
  s.id,
  s.creator_id,
  s.category_id,
  s.title,
  s.description,
  s.thumbnail_url,
  s.gallery_urls,
  s.tags,
  s.status,
  s.is_featured,
  s.is_best_seller,
  s.is_popular,
  s.is_demo,
  s.created_at,
  s.updated_at,
  c.slug as category_slug,
  c.name as category_name,
  c.icon as category_icon,
  cp.user_id as creator_user_id,
  p.full_name as creator_name,
  p.avatar_url as creator_avatar,
  cp.headline as creator_headline,
  cp.skills as creator_skills,
  cp.status as creator_status,
  cp.city as creator_city,
  cp.bio as creator_bio,
  p.created_at as creator_joined_at,
  coalesce(rv.avg_rating, 0)::numeric(3, 2) as rating,
  coalesce(rv.review_count, 0)::integer as reviews_count,
  coalesce(pk.starting_price, 0)::integer as starting_price,
  coalesce(pk.delivery_days, 0)::integer as delivery_days,
  public.creator_completed_orders(s.creator_id) as creator_completed_orders
from public.services s
join public.categories c on c.id = s.category_id
join public.creator_profiles cp on cp.id = s.creator_id
join public.profiles p on p.id = cp.user_id
left join lateral (
  select
    avg(r.rating)::numeric(3, 2) as avg_rating,
    count(*)::integer as review_count
  from public.reviews r
  where r.service_id = s.id and not r.is_hidden
) rv on true
left join lateral (
  select
    min(sp.price_inr)::integer as starting_price,
    min(sp.delivery_days)::integer as delivery_days
  from public.service_packages sp
  where sp.service_id = s.id
) pk on true;

-- Public review feed with reviewer names (customer profiles stay private).
-- Hidden reviews are filtered here; admin pages use the service role instead.
create or replace view public.review_listings as
select
  r.id,
  r.rating,
  r.comment,
  r.created_at,
  r.service_id,
  r.creator_id,
  coalesce(nullif(p.full_name, ''), 'Craftsy customer') as customer_name,
  p.avatar_url as customer_avatar_url,
  s.title as service_title
from public.reviews r
join public.services s on s.id = r.service_id
join public.profiles p on p.id = r.customer_id
where not r.is_hidden;

-- Order files with uploader names. security_invoker keeps order_files RLS in
-- force, so only order participants see rows.
create or replace view public.order_files_view
with (security_invoker = true)
as
select
  f.id,
  f.order_id,
  f.uploader_id,
  f.kind,
  f.file_name,
  f.storage_path,
  f.mime_type,
  f.size_bytes,
  f.message,
  f.created_at,
  public.user_display_name(f.uploader_id) as uploader_name
from public.order_files f;

-- Order messages with sender names. security_invoker keeps messages RLS.
create or replace view public.order_messages_view
with (security_invoker = true)
as
select
  m.id,
  m.conversation_id,
  m.sender_id,
  m.body,
  m.created_at,
  public.user_display_name(m.sender_id) as sender_name,
  public.user_avatar_url(m.sender_id) as sender_avatar_url
from public.messages m;

revoke all on public.service_listings from anon, authenticated;
grant select on public.service_listings to anon, authenticated;
grant all on public.service_listings to service_role;

revoke all on public.review_listings from anon, authenticated;
grant select on public.review_listings to anon, authenticated;
grant all on public.review_listings to service_role;

revoke all on public.order_files_view from anon, authenticated;
grant select on public.order_files_view to authenticated;
grant all on public.order_files_view to service_role;

revoke all on public.order_messages_view from anon, authenticated;
grant select on public.order_messages_view to authenticated;
grant all on public.order_messages_view to service_role;
