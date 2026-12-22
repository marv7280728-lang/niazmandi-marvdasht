create or replace function public.is_admin()
returns boolean language sql stable security invoker
set search_path = public, pg_temp
as $$ select coalesce((auth.jwt()->'app_metadata'->>'role')='admin',false); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke update, delete on public.ads from anon, authenticated;
grant select, delete on public.ads to authenticated;
grant update (title,category,price,area,description,seller,phone,icon,status) on public.ads to authenticated;
drop policy if exists "Admins can read all ads" on public.ads;
create policy "Admins can read all ads" on public.ads for select to authenticated using (public.is_admin());
drop policy if exists "Admins can update ads" on public.ads;
create policy "Admins can update ads" on public.ads for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete ads" on public.ads;
create policy "Admins can delete ads" on public.ads for delete to authenticated using (public.is_admin());