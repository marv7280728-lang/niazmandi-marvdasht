-- Make advertisement images private and grant time-limited access only
-- to published ads, their owners, and authenticated administrators.
update storage.buckets
set public = false
where id = 'ad-images';

drop policy if exists "Public can read approved ad images" on storage.objects;
create policy "Public can read approved ad images"
on storage.objects for select
to anon
using (
  bucket_id = 'ad-images'
  and exists (
    select 1 from public.ads a
    where a.id::text = (storage.foldername(name))[1]
      and a.status = 'approved'
  )
);

drop policy if exists "Owners and admins can read ad images" on storage.objects;
create policy "Owners and admins can read ad images"
on storage.objects for select
to authenticated
using (
  bucket_id = 'ad-images'
  and exists (
    select 1 from public.ads a
    where a.id::text = (storage.foldername(name))[1]
      and (
        a.status = 'approved'
        or a.owner_id = (select auth.uid())
        or public.is_admin()
      )
  )
);
