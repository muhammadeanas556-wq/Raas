-- =====================================================================================================
-- RAAS (OPTIONAL): fixed-amount all-products discounts, e.g. "PKR 200 off every product".
-- Only needed if you want FIXED amounts in Admin > Products > All-products discount.
-- Percentage all-products discounts already work with supabase/migration-bulk-discounts.sql alone.
--
-- Run it AFTER supabase/migration-bulk-discounts.sql. Supabase > SQL Editor > New query > paste ALL > Run.
-- Safe to run again. Nothing is deleted. Existing bulk discounts stay percentages and keep working exactly as before.
--
-- 1. bulk_discounts gets discount_type ('percent' default | 'fixed') and amount (PKR, for fixed).
-- 2. raas_best_price(): identical to migration-bulk-discounts.sql, plus: a fixed bulk discount takes `amount`
--    rupees off (never below PKR 1, never more expensive). Product page, cart, checkout, coupons and the
--    order record all use this one rule, so the website and the order always show the same price.
-- =====================================================================================================

do $$ begin
  if to_regclass('public.bulk_discounts') is null then
    raise exception 'Please run supabase/migration-bulk-discounts.sql first, then run this file again.';
  end if;
end $$;

alter table bulk_discounts add column if not exists discount_type text not null default 'percent';
alter table bulk_discounts add column if not exists amount numeric;
alter table bulk_discounts alter column percent drop not null;

alter table bulk_discounts drop constraint if exists bulk_discounts_percent_chk;
alter table bulk_discounts drop constraint if exists bulk_discounts_value_chk;
alter table bulk_discounts add constraint bulk_discounts_value_chk check (
  (discount_type='percent' and percent is not null and percent >= 1 and percent <= 95 and percent = trunc(percent))
  or (discount_type='fixed' and amount is not null and amount >= 1 and amount = trunc(amount)));

-- source: regular | product (own sale price / scheduled discount) | store_sale | bulk | campaign
create or replace function raas_best_price(prod products, sale_pct numeric) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare own numeric; best numeric; src text:='regular'; cid uuid; cname text; nocp boolean:=false; c campaigns; cp numeric; b bulk_discounts; base numeric;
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
      base:=case when b.rule='stack' and own<prod.price then own else prod.price end;
      cp:=case when b.discount_type='fixed' then base-b.amount else round(base*(1-b.percent/100)) end;
      if cp>=1 and cp<prod.price and cp<best then best:=cp; src:='bulk'; end if;
    end if;
  end loop;
  for c in select * from campaigns where status='published' and enabled and starts_at<=now() and ends_at>now()
           order by priority desc, starts_at, created_at loop
    if c.scope='all' or (c.scope='products' and prod.id=any(c.product_ids)) or (c.scope='categories' and prod.category_id=any(c.category_ids)) then
      cp:=case when c.discount_type='percent' then round(prod.price*(1-c.discount_value/100)) else prod.price-c.discount_value end;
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
