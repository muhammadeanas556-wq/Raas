-- =====================================================================================================
-- RAAS: kids storefront + Sale & Campaign Management.
-- Run ONCE in Supabase > SQL Editor > New query > paste ALL of this file > Run. Safe to run again.
--
-- Nothing is deleted. Products, colours, stock, images, orders, customers, coupons and categories are kept.
--
-- 1. products: optional new fields  gender (boys / girls / unisex), is_new (New Arrivals), best_seller (Best Sellers)
--    and age_groups (the Age Group / Kids Size field; it was not in your database yet).
-- 2. campaigns: the new Sale & Campaign table (admin only; visitors only ever see LIVE campaigns through
--    storefront_campaigns(), never drafts, disabled or upcoming ones).
-- 3. ONE price rule used everywhere (product page, cart, checkout, order record) - see raas_best_price() below:
--      the customer gets the LOWEST of: the product's own discount, the old store-wide sale, every LIVE campaign
--      that covers the product. Discounts never add up (no stacking). Equal price: the campaign with the highest
--      priority wins the label. A coupon code is still applied after that, as before, unless the campaign
--      switches coupons off.
-- 4. customer reviews (entered by the admin) and newsletter sign-ups.
-- 5. website settings: new kids homepage defaults (see the bottom of this file).
-- =====================================================================================================

-------------------------------------------------------------------------------------------------------
-- 1. product fields
-------------------------------------------------------------------------------------------------------
alter table products add column if not exists age_groups text[] not null default '{}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='products_age_groups_chk') then
    alter table products add constraint products_age_groups_chk
      check (coalesce(array_length(age_groups,1),0)<=20 and array_position(age_groups,'') is null);
  end if;
end $$;
alter table products add column if not exists gender text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='products_gender_chk') then
    alter table products add constraint products_gender_chk check (gender is null or gender in ('boys','girls','unisex'));
  end if;
end $$;
alter table products add column if not exists is_new boolean not null default false;
alter table products add column if not exists best_seller boolean not null default false;
alter table product_colours add column if not exists images text[] default '{}';

-------------------------------------------------------------------------------------------------------
-- 2. campaigns
-------------------------------------------------------------------------------------------------------
create table if not exists campaigns(
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  status text not null default 'draft',          -- draft = saved, never shown | published = shown between its dates
  enabled boolean not null default true,         -- quick on/off switch
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  discount_type text not null default 'percent',
  discount_value numeric not null,
  scope text not null default 'all',             -- all = storewide | products | categories
  product_ids uuid[] not null default '{}',
  category_ids uuid[] not null default '{}',
  banner_desktop text,
  banner_mobile text,
  banner_alt text,
  show_button boolean not null default true,
  button_text text,
  badge_text text,                               -- e.g. MEGA SALE (empty = "30% OFF" is worked out from the real prices)
  show_countdown boolean not null default true,
  allow_coupons boolean not null default true,
  priority int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
do $$ begin
  if not exists (select 1 from pg_constraint where conname='campaigns_name_chk') then
    alter table campaigns add constraint campaigns_name_chk check (length(trim(name)) between 1 and 80); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_slug_chk') then
    alter table campaigns add constraint campaigns_slug_chk check (slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_status_chk') then
    alter table campaigns add constraint campaigns_status_chk check (status in ('draft','published')); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_dates_chk') then
    alter table campaigns add constraint campaigns_dates_chk check (ends_at > starts_at); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_type_chk') then
    alter table campaigns add constraint campaigns_type_chk check (discount_type in ('percent','fixed')); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_value_chk') then
    alter table campaigns add constraint campaigns_value_chk
      check (discount_value > 0 and (discount_type<>'percent' or discount_value <= 90)); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_scope_chk') then
    alter table campaigns add constraint campaigns_scope_chk check (
      (scope='all') or (scope='products' and cardinality(product_ids)>0) or (scope='categories' and cardinality(category_ids)>0)); end if;
  if not exists (select 1 from pg_constraint where conname='campaigns_banner_chk') then
    alter table campaigns add constraint campaigns_banner_chk check (
      (banner_desktop is null or banner_desktop ~* '^https?://') and (banner_mobile is null or banner_mobile ~* '^https?://')); end if;
end $$;
-- one record per campaign: the slug is the name + start date (e.g. 11-11-mega-sale-20261111), so a double click can never save it twice
create unique index if not exists campaigns_slug_idx on campaigns(slug);
create index if not exists campaigns_live_idx on campaigns(starts_at, ends_at) where status='published' and enabled;

create or replace function raas_campaigns_touch() returns trigger language plpgsql as $$
begin new.updated_at:=now(); new.name:=trim(new.name); return new; end $$;
drop trigger if exists campaigns_touch on campaigns;
create trigger campaigns_touch before insert or update on campaigns for each row execute function raas_campaigns_touch();

alter table campaigns enable row level security;
drop policy if exists p_camp_admin on campaigns;
create policy p_camp_admin on campaigns for all using (is_admin()) with check (is_admin());
-- visitors have NO direct access: live campaigns are read through storefront_campaigns() below.

-------------------------------------------------------------------------------------------------------
-- 3. the single price rule (server = source of truth)
-------------------------------------------------------------------------------------------------------
-- price of one piece + where it comes from. Returns {"unit","source","campaign_id","campaign","no_coupon"}.
-- source: regular | product (own sale price / scheduled discount) | store_sale (old store-wide sale) | campaign
create or replace function raas_best_price(prod products, sale_pct numeric) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare own numeric; best numeric; src text:='regular'; cid uuid; cname text; nocp boolean:=false; c campaigns; cp numeric;
begin
  if prod.price is null then return jsonb_build_object('unit',null,'source','regular'); end if;
  own:=case
    when prod.sale_price is not null and prod.sale_price<prod.price then prod.sale_price
    when prod.discount_value is not null and (prod.discount_start is null or prod.discount_start<=now()) and (prod.discount_end is null or prod.discount_end>now())
      then case when prod.discount_type='percent' then round(prod.price*(1-prod.discount_value/100)) else greatest(0,prod.price-prod.discount_value) end
    else prod.price end;
  best:=own; if own<prod.price then src:='product'; end if;
  if coalesce(sale_pct,0)>0 then
    cp:=round(prod.price*(1-sale_pct/100));
    if cp<best then best:=cp; src:='store_sale'; end if;
  end if;
  for c in select * from campaigns where status='published' and enabled and starts_at<=now() and ends_at>now()
           order by priority desc, starts_at, created_at loop
    if c.scope='all' or (c.scope='products' and prod.id=any(c.product_ids)) or (c.scope='categories' and prod.category_id=any(c.category_ids)) then
      cp:=case when c.discount_type='percent' then round(prod.price*(1-c.discount_value/100)) else prod.price-c.discount_value end;
      -- never free, never more expensive; equal price -> the (higher priority) campaign gets the label
      if cp>=1 and cp<prod.price and (cp<best or (cp=best and src<>'campaign')) then
        best:=cp; src:='campaign'; cid:=c.id; cname:=c.name; nocp:=not c.allow_coupons;
      end if;
    end if;
  end loop;
  return jsonb_build_object('unit',best,'source',src,'campaign_id',cid,'campaign',cname,'no_coupon',nocp);
end $$;

-- kept for anything that still calls the old name: same rule
create or replace function raas_unit_price(prod products, sale_pct numeric) returns numeric
language sql stable security definer set search_path=public as $$ select (raas_best_price(prod,sale_pct)->>'unit')::numeric $$;

-- coupon check against priced lines; lines of a campaign with coupons switched off are not eligible
create or replace function raas_coupon_eval(cp coupons, lines jsonb, sub numeric) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare l jsonb; elig numeric:=0; d numeric; ok boolean; blocked boolean:=false;
begin
  if not coalesce(cp.active,false) then return jsonb_build_object('error','This discount code is not active.'); end if;
  if cp.starts_at is not null and cp.starts_at>now() then return jsonb_build_object('error','This discount code is not active yet.'); end if;
  if cp.ends_at is not null and cp.ends_at<=now() then return jsonb_build_object('error','This discount code has expired.'); end if;
  if cp.max_uses is not null and cp.used>=cp.max_uses then return jsonb_build_object('error','This discount code has reached its usage limit.'); end if;
  if cp.min_order is not null and sub<cp.min_order then
    return jsonb_build_object('error',format('This code needs a minimum order of PKR %s. Add PKR %s more to use it.',
      to_char(cp.min_order,'FM999,999,999,990'),to_char(ceil(cp.min_order-sub),'FM999,999,999,990'))); end if;
  for l in select * from jsonb_array_elements(lines) loop
    ok:=raas_coupon_line_ok(cp,(l->>'product_id')::uuid);
    if ok and coalesce((l->>'no_coupon')::boolean,false) then blocked:=true; ok:=false; end if;
    if ok then elig:=elig+(l->>'unit')::numeric*(l->>'qty')::int; end if;
  end loop;
  if elig<=0 then return jsonb_build_object('error',case when blocked then 'Discount codes cannot be used on items that are already in this sale.'
    else 'This discount code does not apply to the items in your cart.' end); end if;
  d:=least(elig,case when cp.type='percent' then round(elig*cp.value/100) else cp.value end);
  return jsonb_build_object('discount',d,'eligible',elig);
end $$;

create or replace function raas_coupon_line_ok(cp coupons, pid uuid) returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(case coalesce(cp.scope,'all')
    when 'all' then true
    when 'products' then pid = any(cp.product_ids)
    when 'categories' then (select p.category_id from products p where p.id=pid) = any(cp.category_ids)
    else false end,false) $$;

create or replace function raas_sale_pct() returns numeric language plpgsql stable security definer set search_path=public as $$
declare cfg jsonb; ends text;
begin
  select data into cfg from site_config where id='main';
  cfg:=coalesce(cfg,'{}');
  ends:=nullif(cfg#>>'{sale,endsAt}','');
  if coalesce(cfg#>>'{sale,enabled}','false')='true' and (ends is null or ends::timestamptz>now()) then
    return coalesce(nullif(cfg#>>'{sale,percent}','')::numeric,0); end if;
  return 0;
end $$;

-------------------------------------------------------------------------------------------------------
-- 3b. checkout functions (same behaviour as before + the campaign price on every line)
-------------------------------------------------------------------------------------------------------
create or replace function apply_coupon(code text, items jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare it jsonb; col record; prod products; q int; bp jsonb; unit numeric; sub numeric:=0; lines jsonb:='[]'; sp numeric;
  cp coupons; ev jsonb; cfg jsonb; chg numeric; free numeric; ship numeric; d numeric;
begin
  if length(trim(coalesce(code,'')))=0 then raise exception 'Please enter a discount code.'; end if;
  if jsonb_typeof(items)<>'array' or jsonb_array_length(items) not between 1 and 30 then raise exception 'Your cart is empty'; end if;
  select * into cp from coupons c where upper(c.code)=upper(trim(apply_coupon.code)) limit 1;
  if not found then raise exception 'This discount code is not valid. Please check it and try again.'; end if;
  sp:=raas_sale_pct();
  for it in select * from jsonb_array_elements(items) loop
    if coalesce(it->>'colour_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'An item is no longer available'; end if;
    q:=greatest(1,least(10,coalesce((it->>'qty')::int,1)));
    select * into col from product_colours where id=(it->>'colour_id')::uuid;
    if not found then raise exception 'An item is no longer available'; end if;
    select * into prod from products where id=col.product_id and active;
    if not found or prod.price is null then raise exception 'An item is no longer available'; end if;
    bp:=raas_best_price(prod,sp); unit:=(bp->>'unit')::numeric;
    sub:=sub+unit*q;
    lines:=lines||jsonb_build_object('product_id',prod.id,'qty',q,'unit',unit,'no_coupon',coalesce((bp->>'no_coupon')::boolean,false));
  end loop;
  ev:=raas_coupon_eval(cp,lines,sub);
  if ev ? 'error' then raise exception '%', ev->>'error'; end if;
  d:=(ev->>'discount')::numeric;
  select data into cfg from site_config where id='main'; cfg:=coalesce(cfg,'{}');
  chg:=coalesce(nullif(cfg#>>'{delivery,charge}','')::numeric,0);
  free:=nullif(cfg#>>'{delivery,freeAbove}','')::numeric;
  ship:=case when free is not null and sub>=free then 0 else chg end;
  return jsonb_build_object('code',cp.code,'type',cp.type,'value',cp.value,'scope',cp.scope,
    'subtotal',sub,'eligible',(ev->>'eligible')::numeric,'discount',d,'delivery',ship,'total',sub-d+ship);
end $$;

create or replace function place_order(payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare it jsonb; col record; prod products; unit numeric; sub numeric:=0; orig_sub numeric:=0; lines jsonb:='[]'; out_lines jsonb:='[]'; q int; cfg jsonb;
  sale_pct numeric:=0; chg numeric:=0; free numeric; ship numeric; cp coupons; ev jsonb; disc numeric:=0; ccode text; bp jsonb;
  oid uuid; num bigint; tot numeric; sz text; qtxt text; l jsonb; elig numeric; left_d numeric; share numeric; last_ok int:=0; i int:=0; lt numeric; ag text;
begin
  if length(trim(coalesce(payload->>'name','')))<2 or length(trim(coalesce(payload->>'phone','')))<10
     or length(trim(coalesce(payload->>'address','')))<5 or length(trim(coalesce(payload->>'city','')))<2 then
    raise exception 'Please fill in all delivery details'; end if;
  if jsonb_typeof(payload->'items')<>'array' or jsonb_array_length(payload->'items') not between 1 and 30 then
    raise exception 'Your cart is empty'; end if;
  select data into cfg from site_config where id='main';
  cfg:=coalesce(cfg,'{}');
  sale_pct:=raas_sale_pct();
  chg:=coalesce(nullif(cfg#>>'{delivery,charge}','')::numeric,0);
  free:=nullif(cfg#>>'{delivery,freeAbove}','')::numeric;
  for it in select * from jsonb_array_elements(payload->'items') loop
    qtxt:=trim(coalesce(it->>'qty','1'));
    if qtxt !~ '^[0-9]{1,3}$' or qtxt::int<1 then raise exception 'Quantity must be at least 1'; end if;
    q:=qtxt::int;
    if q>10 then raise exception 'You can order at most 10 of one item'; end if;
    if coalesce(it->>'colour_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'An item is no longer available'; end if;
    select * into col from product_colours where id=(it->>'colour_id')::uuid for update;
    if not found then raise exception 'An item is no longer available'; end if;
    select * into prod from products where id=col.product_id and active;
    if not found or prod.price is null then raise exception 'An item is no longer available'; end if;
    if col.stock<q then raise exception '% (%) is out of stock', prod.name, col.name; end if;
    sz:=nullif(upper(trim(coalesce(it->>'size',''))),'');
    if coalesce(array_length(prod.sizes,1),0)>0 then
      if sz is null then raise exception 'Please select your size for %', prod.name; end if;
      if not (sz = any(prod.sizes)) then raise exception 'Size % is not available for %', sz, prod.name; end if;
    else sz:=null; end if;
    ag:=nullif(trim(coalesce(it->>'age','')),'');
    if coalesce(array_length(prod.age_groups,1),0)>1 then
      if ag is null then raise exception 'Please select the age group for %', prod.name; end if;
      if not (ag = any(prod.age_groups)) then raise exception 'Age group % is not available for %', ag, prod.name; end if;
    elsif coalesce(array_length(prod.age_groups,1),0)=1 then ag:=prod.age_groups[1];
    else ag:=null; end if;
    bp:=raas_best_price(prod,sale_pct); unit:=(bp->>'unit')::numeric;
    update product_colours set stock=stock-q where id=col.id;
    sub:=sub+unit*q;
    orig_sub:=orig_sub+prod.price*q;
    lines:=lines||jsonb_build_object('product_id',prod.id,'colour_id',col.id,'name',prod.name,'colour',col.name,'size',sz,'age',ag,'qty',q,
      'original',prod.price,'unit',unit,'line_total',unit*q,'image',coalesce(nullif(col.images[1],''),prod.image),
      'price_source',bp->>'source','campaign',bp->>'campaign','campaign_id',bp->>'campaign_id',
      'no_coupon',coalesce((bp->>'no_coupon')::boolean,false));
  end loop;
  if coalesce(trim(payload->>'coupon'),'')<>'' then
    select * into cp from coupons where upper(code)=upper(trim(payload->>'coupon')) for update;
    if not found then raise exception 'This discount code is not valid. Please check it and try again.'; end if;
    ev:=raas_coupon_eval(cp,lines,sub);
    if ev ? 'error' then raise exception '%', ev->>'error'; end if;
    disc:=(ev->>'discount')::numeric;
    ccode:=cp.code;
    update coupons set used=used+1 where id=cp.id;
  end if;
  if disc>0 then
    i:=0;
    for l in select * from jsonb_array_elements(lines) loop
      i:=i+1; if raas_coupon_line_ok(cp,(l->>'product_id')::uuid) and not coalesce((l->>'no_coupon')::boolean,false) then last_ok:=i; end if;
    end loop;
    elig:=(ev->>'eligible')::numeric;
  end if;
  left_d:=disc; i:=0;
  for l in select * from jsonb_array_elements(lines) loop
    i:=i+1; lt:=(l->>'line_total')::numeric; share:=0;
    if disc>0 and raas_coupon_line_ok(cp,(l->>'product_id')::uuid) and not coalesce((l->>'no_coupon')::boolean,false) then
      share:=case when i=last_ok then left_d else least(left_d,round(disc*lt/elig)) end;
      left_d:=left_d-share;
    end if;
    out_lines:=out_lines||((l-'no_coupon')||jsonb_build_object('coupon_discount',share,'final',lt-share));
  end loop;
  ship:=case when free is not null and sub>=free then 0 else chg end;
  tot:=sub-disc+ship;
  insert into orders(customer_name,phone,email,address,city,items,subtotal,discount,delivery,total,coupon_code)
    values(trim(payload->>'name'),trim(payload->>'phone'),nullif(trim(coalesce(payload->>'email','')),''),trim(payload->>'address'),trim(payload->>'city'),
           out_lines,sub,disc,ship,tot,ccode)
    returning id,number into oid,num;
  insert into order_history(order_id,status,note) values(oid,'pending',
    case when ccode is null then 'Order placed by customer' else format('Order placed by customer (coupon %s, −PKR %s)',ccode,disc) end);
  return jsonb_build_object('number',num,'total',tot,'subtotal',sub,'original_subtotal',orig_sub,'discount',disc,'delivery',ship,'coupon',ccode,
    'created_at',now(),'items',(select coalesce(jsonb_agg(x - 'image' - 'product_id' - 'colour_id' - 'campaign_id'),'[]') from jsonb_array_elements(out_lines) x));
end $$;

-------------------------------------------------------------------------------------------------------
-- 3c. public read functions for the storefront
-------------------------------------------------------------------------------------------------------
-- LIVE campaigns only + the server clock. next_change = the next moment a campaign starts or ends,
-- so the website can refresh exactly then (the visitor's own clock is never trusted).
create or replace function storefront_campaigns() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object(
    'now', now(),
    'next_change', (select min(t) from (
        select ends_at t from campaigns where status='published' and enabled and starts_at<=now() and ends_at>now()
        union all
        select starts_at from campaigns where status='published' and enabled and starts_at>now()) x),
    'campaigns', coalesce((select jsonb_agg(jsonb_build_object(
        'id',id,'name',name,'slug',slug,'starts_at',starts_at,'ends_at',ends_at,
        'discount_type',discount_type,'discount_value',discount_value,'scope',scope,'product_ids',product_ids,'category_ids',category_ids,
        'banner_desktop',banner_desktop,'banner_mobile',banner_mobile,'banner_alt',banner_alt,
        'show_button',show_button,'button_text',button_text,'badge_text',badge_text,'show_countdown',show_countdown,
        'allow_coupons',allow_coupons,'priority',priority) order by priority desc, starts_at, created_at)
      from campaigns where status='published' and enabled and starts_at<=now() and ends_at>now()),'[]'::jsonb)) $$;

-- the server's price for each cart line (used to double-check the cart before checkout)
create or replace function price_quote(items jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare it jsonb; col record; prod products; bp jsonb; out jsonb:='[]'; sp numeric;
begin
  if jsonb_typeof(items)<>'array' or jsonb_array_length(items)>30 then raise exception 'Invalid cart'; end if;
  sp:=raas_sale_pct();
  for it in select * from jsonb_array_elements(items) loop
    if coalesce(it->>'colour_id','') !~* '^[0-9a-f-]{36}$' then continue; end if;
    select * into col from product_colours where id=(it->>'colour_id')::uuid;
    if not found then continue; end if;
    select * into prod from products where id=col.product_id and active;
    if not found then continue; end if;
    bp:=raas_best_price(prod,sp);
    out:=out||jsonb_build_object('colour_id',col.id,'product_id',prod.id,'original',prod.price,'unit',bp->'unit','campaign',bp->'campaign','source',bp->'source');
  end loop;
  return jsonb_build_object('now',now(),'lines',out);
end $$;

-- "Popularity" sort: product ids ordered by pieces sold (cancelled orders excluded). Only ids, no order details.
create or replace function product_popularity() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(pid order by n desc),'[]'::jsonb) from (
    select (l->>'product_id') pid, sum((l->>'qty')::int) n
    from orders o, jsonb_array_elements(o.items) l
    where o.status<>'cancelled' and l ? 'product_id' group by 1) s $$;

-------------------------------------------------------------------------------------------------------
-- 4. customer reviews (admin enters real reviews; only approved ones are public) + newsletter
-------------------------------------------------------------------------------------------------------
create table if not exists reviews(
  id uuid primary key default gen_random_uuid(),
  customer_name text,
  show_name boolean not null default true,
  rating int check (rating is null or rating between 1 and 5),
  body text not null check (length(trim(body)) between 2 and 1200),
  product_id uuid references products(id) on delete set null,
  approved boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now());
alter table reviews enable row level security;
drop policy if exists p_rev_read on reviews;  create policy p_rev_read on reviews for select using (approved or is_admin());
drop policy if exists p_rev_write on reviews; create policy p_rev_write on reviews for all using (is_admin()) with check (is_admin());

create table if not exists newsletter_subscribers(
  id bigint generated always as identity primary key,
  email text not null,
  created_at timestamptz not null default now());
create unique index if not exists newsletter_email_idx on newsletter_subscribers(lower(email));
alter table newsletter_subscribers enable row level security;
drop policy if exists p_news_admin on newsletter_subscribers;
create policy p_news_admin on newsletter_subscribers for all using (is_admin()) with check (is_admin());

create or replace function newsletter_subscribe(email text) returns text language plpgsql security definer set search_path=public as $$
declare e text:=lower(trim(coalesce(email,'')));
begin
  if length(e)>254 or e !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'Please enter a valid email address.'; end if;
  insert into newsletter_subscribers(email) values(e) on conflict do nothing;
  return 'ok';
end $$;

-------------------------------------------------------------------------------------------------------
-- permissions: visitors may call only the public functions; helpers stay internal
-------------------------------------------------------------------------------------------------------
revoke execute on function raas_best_price(products,numeric) from public;
revoke execute on function raas_unit_price(products,numeric) from public;
revoke execute on function raas_coupon_eval(coupons,jsonb,numeric) from public;
revoke execute on function raas_coupon_line_ok(coupons,uuid) from public;
revoke execute on function raas_sale_pct() from public;
do $$ begin
  execute 'revoke execute on function raas_best_price(products,numeric), raas_unit_price(products,numeric), raas_coupon_eval(coupons,jsonb,numeric), raas_coupon_line_ok(coupons,uuid), raas_sale_pct() from anon, authenticated';
exception when undefined_object then null; end $$;
grant execute on function place_order(jsonb), apply_coupon(text,jsonb), storefront_campaigns(), price_quote(jsonb), product_popularity(), newsletter_subscribe(text) to anon, authenticated;

-------------------------------------------------------------------------------------------------------
-- 5. website settings for the kids storefront (row "main" = live website, row "draft" = unpublished editor draft)
--    Kept: logo, brand name, contact, policies, footer, all uploaded files (the old hero video is kept but switched off),
--    all text labels, sale settings, product and order data.
--    Replaced with the new defaults from shared/config.js: colours + fonts (look), homepage section order (sections),
--    motion effects (calmer), hero wording + hero picture (now your own product photos), announcement bar, delivery text.
-------------------------------------------------------------------------------------------------------
update site_config set data = (coalesce(data,'{}'::jsonb) - 'look' - 'sections' - 'motion')
  || jsonb_build_object(
       'announcement', jsonb_build_object('enabled', true, 'items', jsonb_build_array('Free delivery on all products','Cash on Delivery across Pakistan')),
       'delivery', coalesce(data->'delivery','{}'::jsonb) || jsonb_build_object('charge', 0, 'freeAbove', '',
                   'info', 'Free delivery on all products. Cash on Delivery across Pakistan.'))
  where id in ('main','draft');
update site_config set data = jsonb_set(data,'{hero}',
    (coalesce(data->'hero','{}'::jsonb) - 'title' - 'desc' - 'btnText' - 'btnLink' - 'btn2Text' - 'btn2Link' - 'stats' - 'sampleText')
    || '{"mediaType":"products"}'::jsonb)
  where id in ('main','draft');
update site_config set data = jsonb_set(data,'{ext}',
    coalesce(data->'ext','{}'::jsonb) || jsonb_build_object('wallet', coalesce(data#>'{ext,wallet}','{}'::jsonb) || '{"enabled":false}'::jsonb))
  where id in ('main','draft');
-- old men's-wear wording -> the new kids defaults (only when it is still the old default text)
update site_config set data = data - 'about' where id in ('main','draft') and data#>>'{about,text}' like 'RAAS represents simplicity%';
update site_config set data = data - 'footer' where id in ('main','draft') and data#>>'{footer,about}' = 'Modern clothing for everyday life.';
update site_config set data = jsonb_set(data,'{text,searchPlaceholder}','"Search kids clothing"')
  where id in ('main','draft') and data#>>'{text,searchPlaceholder}' = 'Search clothing';
