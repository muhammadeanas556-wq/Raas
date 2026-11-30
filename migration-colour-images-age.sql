-- RAAS: Individual image for every colour + Kids' Age Group / Kids Size.
-- Run ONCE in Supabase > SQL Editor > New query > paste > Run. Safe to run again.
-- Run it AFTER migration-order-prices.sql. Nothing is deleted: products, colours, stock, orders, coupons and settings are kept.
-- Note: if you ever run an older migration again (clothing / coupons-hex / sizes / order-prices), run this one again afterwards.
--
-- product_colours.images  already exists: images[1] is now that colour's own photo (the admin no longer empties it)
-- products.age_groups     NEW, optional: e.g. {"2 Years"} or {"1 Year","2 Years","3 Years"}; empty = not a kids' product
-- orders.items            every new order line also stores "age" (the age group the customer chose, or the product's only one)
--                         and its "image" is now the chosen colour's photo (falls back to the main product image)

alter table product_colours add column if not exists images text[] default '{}';
alter table products add column if not exists age_groups text[] not null default '{}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='products_age_groups_chk') then
    alter table products add constraint products_age_groups_chk
      check (coalesce(array_length(age_groups,1),0)<=20 and array_position(age_groups,'') is null);
  end if;
end $$;

-- place_order: identical to migration-order-prices.sql, plus the age group check and the colour image on each line.
create or replace function place_order(payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare it jsonb; col record; prod products; unit numeric; sub numeric:=0; orig_sub numeric:=0; lines jsonb:='[]'; out_lines jsonb:='[]'; q int; cfg jsonb;
  sale_pct numeric:=0; chg numeric:=0; free numeric; ship numeric; cp coupons; ev jsonb; disc numeric:=0; ccode text;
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
    -- quantity: whole number 1..10, never zero or negative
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
    -- size: required (and must be one the admin enabled) whenever the product has sizes; ignored otherwise
    sz:=nullif(upper(trim(coalesce(it->>'size',''))),'');
    if coalesce(array_length(prod.sizes,1),0)>0 then
      if sz is null then raise exception 'Please select your size for %', prod.name; end if;
      if not (sz = any(prod.sizes)) then raise exception 'Size % is not available for %', sz, prod.name; end if;
    else sz:=null; end if;
    -- kids' age group: one group = saved automatically; two or more = the customer must choose one of THAT product's groups
    ag:=nullif(trim(coalesce(it->>'age','')),'');
    if coalesce(array_length(prod.age_groups,1),0)>1 then
      if ag is null then raise exception 'Please select the age group for %', prod.name; end if;
      if not (ag = any(prod.age_groups)) then raise exception 'Age group % is not available for %', ag, prod.name; end if;
    elsif coalesce(array_length(prod.age_groups,1),0)=1 then ag:=prod.age_groups[1];
    else ag:=null; end if;
    unit:=raas_unit_price(prod,sale_pct);
    update product_colours set stock=stock-q where id=col.id;
    sub:=sub+unit*q;
    orig_sub:=orig_sub+prod.price*q;
    lines:=lines||jsonb_build_object('product_id',prod.id,'colour_id',col.id,'name',prod.name,'colour',col.name,'size',sz,'age',ag,'qty',q,
      'original',prod.price,'unit',unit,'line_total',unit*q,'image',coalesce(nullif(col.images[1],''),prod.image));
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
  -- split the coupon discount over the lines it covers (in proportion to their value; the last covered line takes the rounding rest)
  if disc>0 then
    i:=0;
    for l in select * from jsonb_array_elements(lines) loop
      i:=i+1; if raas_coupon_line_ok(cp,(l->>'product_id')::uuid) then last_ok:=i; end if;
    end loop;
    elig:=(ev->>'eligible')::numeric;
  end if;
  left_d:=disc; i:=0;
  for l in select * from jsonb_array_elements(lines) loop
    i:=i+1; lt:=(l->>'line_total')::numeric; share:=0;
    if disc>0 and raas_coupon_line_ok(cp,(l->>'product_id')::uuid) then
      share:=case when i=last_ok then left_d else least(left_d,round(disc*lt/elig)) end;
      left_d:=left_d-share;
    end if;
    out_lines:=out_lines||(l||jsonb_build_object('coupon_discount',share,'final',lt-share));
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
    'created_at',now(),'items',(select coalesce(jsonb_agg(x - 'image' - 'product_id' - 'colour_id'),'[]') from jsonb_array_elements(out_lines) x));
end $$;


grant execute on function place_order(jsonb) to anon, authenticated;
