-- Craftsy: helper functions, triggers and the order status state machine.
-- Every SECURITY DEFINER function pins an empty search_path and fully qualifies
-- its identifiers.

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Auth helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and not p.is_suspended
  );
$$;

create or replace function public.creator_completed_orders(p_creator_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.orders o
  where o.creator_id = p_creator_id
    and o.status = 'completed';
$$;

create or replace function public.user_display_name(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(p.full_name, ''), 'Craftsy user')
  from public.profiles p
  where p.id = p_user_id;
$$;

create or replace function public.user_avatar_url(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.avatar_url from public.profiles p where p.id = p_user_id;
$$;

-- Internal: inserts a notification for a user. Only triggers/functions call it.
create or replace function public.notify_user(
  p_user_id uuid,
  p_title text,
  p_body text,
  p_link text,
  p_type text default 'system'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, title, body, link, type)
  values (p_user_id, p_title, p_body, p_link, coalesce(p_type, 'system'));
$$;

-- ---------------------------------------------------------------------------
-- Auth triggers
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Craftsy user'
    ),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.handle_creator_profile_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Becoming a creator upgrades a plain customer; admins are left untouched.
  update public.profiles
  set role = 'creator', updated_at = now()
  where id = new.user_id
    and role = 'customer';

  return new;
end;
$$;

drop trigger if exists on_creator_profile_created on public.creator_profiles;
create trigger on_creator_profile_created
  after insert on public.creator_profiles
  for each row
  execute function public.handle_creator_profile_created();

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists creator_profiles_set_updated_at on public.creator_profiles;
create trigger creator_profiles_set_updated_at
  before update on public.creator_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists service_packages_set_updated_at on public.service_packages;
create trigger service_packages_set_updated_at
  before update on public.service_packages
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Order lifecycle: status transition enforcement + side effects
-- ---------------------------------------------------------------------------
create or replace function public.enforce_order_status_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_is_customer boolean;
  v_is_creator boolean;
begin
  if new.status = old.status then
    return new;
  end if;

  -- auth.uid() is null for the service role and SQL console: server code has
  -- already authorized those updates.
  if v_actor is null then
    return new;
  end if;

  if public.is_admin() then
    return new;
  end if;

  v_is_customer := v_actor = old.customer_id;
  select exists (
    select 1 from public.creator_profiles cp
    where cp.id = old.creator_id and cp.user_id = v_actor
  ) into v_is_creator;

  if v_is_customer then
    if (old.status = 'pending' and new.status = 'cancelled')
       or (old.status = 'delivered' and new.status in ('completed', 'revision_requested')) then
      return new;
    end if;
    raise exception 'This order status change is not allowed' using errcode = '42501';
  end if;

  if v_is_creator then
    if (old.status = 'pending' and new.status in ('accepted', 'cancelled'))
       or (old.status = 'accepted' and new.status in ('in_progress', 'cancelled'))
       or (old.status = 'in_progress' and new.status = 'delivered')
       or (old.status = 'revision_requested' and new.status in ('in_progress', 'delivered')) then
      return new;
    end if;
    raise exception 'This order status change is not allowed' using errcode = '42501';
  end if;

  raise exception 'You do not have access to this order' using errcode = '42501';
end;
$$;

drop trigger if exists orders_enforce_status_transition on public.orders;
create trigger orders_enforce_status_transition
  before update on public.orders
  for each row execute function public.enforce_order_status_transition();

create or replace function public.handle_new_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_user uuid;
begin
  insert into public.conversations (order_id)
  values (new.id)
  on conflict (order_id) do nothing;

  select cp.user_id into v_creator_user
  from public.creator_profiles cp
  where cp.id = new.creator_id;

  if v_creator_user is not null then
    perform public.notify_user(
      v_creator_user,
      'New order received',
      'Order ' || new.order_number || ' for ' || new.package_name ||
        ' is waiting for the customer''s payment.',
      '/creator/orders/' || new.id,
      'order'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists orders_after_insert on public.orders;
create trigger orders_after_insert
  after insert on public.orders
  for each row execute function public.handle_new_order();

create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_user uuid;
begin
  if new.status = old.status then
    return new;
  end if;

  select cp.user_id into v_creator_user
  from public.creator_profiles cp
  where cp.id = new.creator_id;

  if new.status = 'accepted' then
    perform public.notify_user(
      new.customer_id, 'Order accepted',
      'Your order ' || new.order_number || ' was accepted and work will start soon.',
      '/dashboard/orders/' || new.id, 'order'
    );
  elsif new.status = 'in_progress' then
    perform public.notify_user(
      new.customer_id, 'Work started',
      'Work has started on order ' || new.order_number || '.',
      '/dashboard/orders/' || new.id, 'order'
    );
  elsif new.status = 'delivered' then
    perform public.notify_user(
      new.customer_id, 'Delivery ready to review',
      'Order ' || new.order_number || ' has been delivered. Review the files and approve or request a revision.',
      '/dashboard/orders/' || new.id, 'order'
    );
  elsif new.status = 'revision_requested' then
    perform public.notify_user(
      v_creator_user, 'Revision requested',
      'The customer requested a revision on order ' || new.order_number || '.',
      '/creator/orders/' || new.id, 'order'
    );
  elsif new.status = 'completed' then
    perform public.notify_user(
      v_creator_user, 'Order completed',
      'Order ' || new.order_number || ' was approved by the customer. Your share: ' ||
        new.creator_share_inr || ' INR.',
      '/creator/orders/' || new.id, 'order'
    );
  elsif new.status = 'cancelled' then
    perform public.notify_user(
      new.customer_id, 'Order cancelled',
      'Order ' || new.order_number || ' was cancelled.',
      '/dashboard/orders/' || new.id, 'order'
    );
    if v_creator_user is not null then
      perform public.notify_user(
        v_creator_user, 'Order cancelled',
        'Order ' || new.order_number || ' was cancelled.',
        '/creator/orders/' || new.id, 'order'
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_after_status_change on public.orders;
create trigger orders_after_status_change
  after update of status on public.orders
  for each row execute function public.handle_order_status_change();

create or replace function public.handle_order_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_user uuid;
begin
  if new.payment_status = old.payment_status then
    return new;
  end if;

  select cp.user_id into v_creator_user
  from public.creator_profiles cp
  where cp.id = new.creator_id;

  if new.payment_status = 'paid' then
    if v_creator_user is not null then
      perform public.notify_user(
        v_creator_user, 'Payment received',
        'Order ' || new.order_number || ' is paid and ready for you to accept.',
        '/creator/orders/' || new.id, 'payment'
      );
    end if;
    perform public.notify_user(
      new.customer_id, 'Payment confirmed',
      'We received your payment for order ' || new.order_number || '.',
      '/dashboard/orders/' || new.id, 'payment'
    );
  elsif new.payment_status = 'refunded' then
    perform public.notify_user(
      new.customer_id, 'Refund initiated',
      'Your payment for order ' || new.order_number || ' has been refunded.',
      '/dashboard/orders/' || new.id, 'payment'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists orders_after_payment_change on public.orders;
create trigger orders_after_payment_change
  after update of payment_status on public.orders
  for each row execute function public.handle_order_payment();

-- ---------------------------------------------------------------------------
-- Messages + reviews notifications
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_customer_id uuid;
  v_creator_user uuid;
begin
  select o.id, o.order_number, o.customer_id, cp.user_id
    into v_order_id, v_order_number, v_customer_id, v_creator_user
  from public.conversations c
  join public.orders o on o.id = c.order_id
  join public.creator_profiles cp on cp.id = o.creator_id
  where c.id = new.conversation_id;

  if v_order_id is null then
    return new;
  end if;

  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;

  if new.sender_id = v_customer_id and v_creator_user is distinct from new.sender_id then
    perform public.notify_user(
      v_creator_user, 'New message',
      'New message from the customer on order ' || v_order_number || '.',
      '/creator/orders/' || v_order_id, 'message'
    );
  elsif new.sender_id = v_creator_user and v_customer_id is distinct from new.sender_id then
    perform public.notify_user(
      v_customer_id, 'New message',
      'New message from your creator on order ' || v_order_number || '.',
      '/dashboard/orders/' || v_order_id, 'message'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists messages_after_insert on public.messages;
create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.handle_new_message();

create or replace function public.handle_new_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_user uuid;
begin
  select cp.user_id into v_creator_user
  from public.creator_profiles cp
  where cp.id = new.creator_id;

  if v_creator_user is not null then
    perform public.notify_user(
      v_creator_user, 'New review received',
      'A customer left a ' || new.rating || '-star review on one of your services.',
      '/creator/dashboard', 'review'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists reviews_after_insert on public.reviews;
create trigger reviews_after_insert
  after insert on public.reviews
  for each row execute function public.handle_new_review();

-- ---------------------------------------------------------------------------
-- Order listing RPC (security definer). Returns only rows the caller may see.
-- Clients call: rpc('list_orders') or rpc('list_orders', { p_order_id: id })
-- ---------------------------------------------------------------------------
create or replace function public.list_orders(p_order_id uuid default null)
returns table (
  id uuid,
  order_number text,
  status text,
  payment_status text,
  amount_inr integer,
  platform_fee_inr integer,
  creator_share_inr integer,
  package_tier text,
  package_name text,
  requirements text,
  delivery_days integer,
  revisions_limit integer,
  revisions_used integer,
  created_at timestamptz,
  accepted_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  paid_at timestamptz,
  service_id uuid,
  service_title text,
  service_thumbnail_url text,
  customer_id uuid,
  customer_name text,
  customer_avatar_url text,
  creator_id uuid,
  creator_user_id uuid,
  creator_name text,
  creator_avatar_url text,
  review_id uuid,
  review_rating integer,
  review_comment text,
  conversation_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    o.id,
    o.order_number,
    o.status,
    o.payment_status,
    o.amount_inr,
    o.platform_fee_inr,
    o.creator_share_inr,
    o.package_tier,
    o.package_name,
    o.requirements,
    o.delivery_days,
    o.revisions_limit,
    o.revisions_used,
    o.created_at,
    o.accepted_at,
    o.delivered_at,
    o.completed_at,
    o.cancelled_at,
    o.paid_at,
    o.service_id,
    s.title as service_title,
    s.thumbnail_url as service_thumbnail_url,
    o.customer_id,
    pc.full_name as customer_name,
    pc.avatar_url as customer_avatar_url,
    o.creator_id,
    cp.user_id as creator_user_id,
    pcr.full_name as creator_name,
    pcr.avatar_url as creator_avatar_url,
    r.id as review_id,
    r.rating as review_rating,
    r.comment as review_comment,
    conv.id as conversation_id
  from public.orders o
  join public.creator_profiles cp on cp.id = o.creator_id
  left join public.profiles pc on pc.id = o.customer_id
  left join public.profiles pcr on pcr.id = cp.user_id
  left join public.services s on s.id = o.service_id
  left join public.reviews r on r.order_id = o.id
  left join public.conversations conv on conv.order_id = o.id
  where (
    o.customer_id = auth.uid()
    or cp.user_id = auth.uid()
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'admin' and not me.is_suspended
    )
  )
  and (p_order_id is null or o.id = p_order_id)
  order by o.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges: lock down internal helpers, expose only what clients need
-- ---------------------------------------------------------------------------
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_creator_profile_created() from public, anon, authenticated;
revoke all on function public.enforce_order_status_transition() from public, anon, authenticated;
revoke all on function public.handle_new_order() from public, anon, authenticated;
revoke all on function public.handle_order_status_change() from public, anon, authenticated;
revoke all on function public.handle_order_payment() from public, anon, authenticated;
revoke all on function public.handle_new_message() from public, anon, authenticated;
revoke all on function public.handle_new_review() from public, anon, authenticated;
revoke all on function public.notify_user(uuid, text, text, text, text) from public, anon, authenticated;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.creator_completed_orders(uuid) from public, anon;
revoke all on function public.user_display_name(uuid) from public, anon;
revoke all on function public.user_avatar_url(uuid) from public, anon;
revoke all on function public.list_orders(uuid) from public, anon;

grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.creator_completed_orders(uuid) to anon, authenticated, service_role;
grant execute on function public.user_display_name(uuid) to authenticated, service_role;
grant execute on function public.user_avatar_url(uuid) to authenticated, service_role;
grant execute on function public.list_orders(uuid) to authenticated, service_role;
