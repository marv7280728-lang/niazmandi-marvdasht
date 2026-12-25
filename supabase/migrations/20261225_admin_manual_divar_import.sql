-- Allow authenticated admins to add external listings submitted with owner consent.
begin;
grant insert on table public.ads to authenticated;
drop policy if exists "Admins can insert external ads" on public.ads;
create policy "Admins can insert external ads"
on public.ads for insert to authenticated
with check (public.is_admin() and source='divar' and external_id is not null);
grant insert (title,category,price,area,description,seller,phone,icon,status,details,source,external_id,source_url,source_updated_at,expires_at) on public.ads to authenticated;
commit;
