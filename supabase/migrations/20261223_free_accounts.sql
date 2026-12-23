-- Free account ownership and "My ads" support. Additive; existing ads remain intact.
alter table public.ads add column if not exists owner_id uuid references auth.users(id) on delete set null;
create index if not exists ads_owner_created_idx on public.ads(owner_id,created_at desc) where owner_id is not null;

-- Replace submit_ad with an ownership-aware version. Anonymous posting remains supported.
create or replace function public.submit_ad(
  p_title text,p_category text,p_price text,p_area text,p_description text,
  p_seller text,p_phone text,p_icon text,p_details jsonb
) returns uuid
language plpgsql security definer set search_path=public,pg_temp
as $$
declare new_id uuid;
begin
  if char_length(trim(coalesce(p_title,''))) not between 3 and 70 then raise exception 'عنوان آگهی باید بین ۳ تا ۷۰ نویسه باشد.' using errcode='22023'; end if;
  if p_category not in ('املاک','خودرو و موتور','استخدام','خانه و زندگی','موبایل و دیجیتال','خدمات','کشاورزی','خرید و فروش','سایر') then raise exception 'دسته‌بندی معتبر نیست.' using errcode='22023'; end if;
  if char_length(trim(coalesce(p_seller,''))) not between 2 and 60 then raise exception 'نام آگهی‌دهنده معتبر نیست.' using errcode='22023'; end if;
  if coalesce(p_phone,'') !~ '^09[0-9]{9}$' then raise exception 'شماره موبایل معتبر نیست.' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(p_details,'{}'::jsonb)) <> 'object' or pg_column_size(coalesce(p_details,'{}'::jsonb)) > 8192 then raise exception 'جزئیات آگهی معتبر نیست.' using errcode='22023'; end if;
  insert into public.ads(title,category,price,area,description,seller,phone,icon,status,details,owner_id)
  values(trim(p_title),p_category,left(coalesce(nullif(trim(p_price),''),'توافقی'),32),left(coalesce(nullif(trim(p_area),''),'مرودشت'),80),left(coalesce(p_description,''),700),trim(p_seller),p_phone,coalesce(nullif(p_icon,''),'📦'),'pending',coalesce(p_details,'{}'::jsonb),auth.uid())
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.submit_ad(text,text,text,text,text,text,text,text,jsonb) to anon,authenticated;

-- Users may see their own pending/rejected ads, and delete only their own ads.
drop policy if exists "Owners can read own ads" on public.ads;
create policy "Owners can read own ads" on public.ads for select to authenticated using (owner_id=auth.uid());
drop policy if exists "Owners can delete own ads" on public.ads;
create policy "Owners can delete own ads" on public.ads for delete to authenticated using (owner_id=auth.uid() and status in ('pending','rejected'));
grant delete on public.ads to authenticated;
