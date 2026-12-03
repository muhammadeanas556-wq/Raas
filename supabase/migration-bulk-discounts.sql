-- =====================================================================================================
-- RAAS: Bulk discounts (Admin > Products > Bulk discount).
-- Run ONCE in Supabase > SQL Editor > New query > paste ALL of this file > Run. Safe to run again.
-- Run it AFTER supabase/migration-kids-campaigns.sql (it extends the price rule that file created).
--
-- Nothing is deleted or changed in your products, orders, coupons or campaigns.
--
-- 1. bulk_discounts: one row per bulk discount (a percentage for all products or for chosen categories).
--    A bulk discount never writes into the products themselves, so switching it off or deleting it
--    brings every price back automatically, and each product's own discount is never overwritten.
--    rule = what happens to products that already have their OWN discount:
--      skip  (default) they keep their own discount; the bulk discount is not applied to them
--      best  the customer gets the lower of the two prices (no stacking)
--      stack the bulk % is taken off the product's own discounted price (only when the admin chooses it)
-- 2. raas_best_price(): the single server price rule (product page, cart, checkout, order record) now
--    includes active bulk discounts. Everything else in it is unchanged.
-- =====================================================================================================

do $$ begin
  if to_regclass('public.campaigns') is null then
    raise exception 'Please run supabase/migration-kids-campaigns.sql first, then run this file again.';
  end if;
end $$;

-------------------------------------------------------------------------------------------------------
-- 1. table
-------------------------------------------------------------------------------------------------------
create table if not exists bulk_discounts(
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  percent numeric not null,
  scope text not null default 'all',               -- all | categories
  category_ids uuid[] not null default '{}',
  rule text not null default 'skip',               -- skip | best | stack (see above)
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
do $$ begin
  if not exists (select 1 from pg_constraint where conname='bulk_discounts_percent_chk') then
    alter table bulk_discounts add constraint bulk_discounts_percent_chk check (percent >= 1 and percent <= 95 and percent = trunc(percent)); end if;
  if not exists (select 1 from pg_constraint where conname='bulk_discounts_scope_chk') then
    alter table bulk_discounts add constraint bulk_discounts_scope_chk check (
      scope='all' or (scope='categories' and cardinality(category_ids)>0)); end if;
  if not exists (select 1 from pg_constraint where conname='bulk_discounts_rule_chk') then
    alter table bulk_discounts add constraint bulk_discounts_rule_chk check (rule in ('skip','best','stack')); end if;
  if not exists (select 1 from pg_constraint where conname='bulk_discounts_name_chk') then
    alter table bulk_discounts add constraint bulk_discounts_name_chk check (length(name) <= 80); end if;
end $$;

create or replace function raas_bulk_touch() returns trigger language plpgsql as $$
begin new.updated_at:=now(); new.name:=trim(coalesce(new.name,'')); return new; end $$;
drop trigger if exists bulk_discounts_touch on bulk_discounts;
create trigger bulk_discounts_touch before insert or update on bulk_discounts for each row execute function raas_bulk_touch();

alter table bulk_discounts enable row level security;
-- visitors may read ACTIVE bulk discounts (only percentages and categories, so the website can show the prices);
-- only admins can create, change or delete them
drop policy if exists p_bulk_read on bulk_discounts;
create policy p_bulk_read on bulk_discounts for select using (active or is_admin());
drop policy if exists p_bulk_write on bulk_discounts;
create policy p_bulk_write on bulk_discounts for all using (is_admin()) with check (is_admin());
grant select on bulk_discounts to anon, authenticated;
grant insert, update, delete on bulk_discounts to authenticated;

-------------------------------------------------------------------------------------------------------
-- 2. the single price rule (identical to migration-kids-campaigns.sql + the bulk discount step)
-------------------------------------------------------------------------------------------------------
-- source: regular | product (own sale price / scheduled discount) | store_sale | bulk | campaign
create or replace function raas_best_price(prod products, sale_pct numeric) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare own numeric; best numeric; src text:='regular'; cid uuid; cname text; nocp boolean:=false; c campaigns; cp numeric; b bulk_discounts;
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
  -- bulk discounts: never more than one at a time (the lowest price wins), never on top of each other
  for b in select * from bulk_discounts where active order by created_at loop
    if b.scope='all' or (b.scope='categories' and prod.category_id=any(b.category_ids)) then
      if b.rule='skip' and own<prod.price then continue; end if;
      cp:=round((case when b.rule='stack' and own<prod.price then own else prod.price end)*(1-b.percent/100));
      if cp>=1 and cp<prod.price and cp<best then best:=cp; src:='bulk'; end if;
    end if;
  end loop;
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

revoke execute on function raas_best_price(products,numeric) from public;
do $$ begin
  execute 'revoke execute on function raas_best_price(products,numeric) from anon, authenticated';
exception when undefined_object then null; end $$;
