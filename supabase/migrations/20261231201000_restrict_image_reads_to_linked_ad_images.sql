drop policy if exists "Public can read approved ad images" on storage.objects;
create policy "Public can read approved ad images"
on storage.objects for select to anon
using (
  bucket_id = 'ad-images'
  and exists (
    select 1 from public.ads a
    where a.id::text = (storage.foldername(name))[1]
      and a.status = 'approved'
      and a.image_paths @> array[storage.objects.name]::text[]
  )
);

drop policy if exists "Owners and admins can read ad images" on storage.objects;
create policy "Owners and admins can read ad images"
on storage.objects for select to authenticated
using (
  bucket_id = 'ad-images'
  and exists (
    select 1 from public.ads a
    where a.id::text = (storage.foldername(name))[1]
      and a.image_paths @> array[storage.objects.name]::text[]
      and (
        a.status = 'approved'
        or a.owner_id = (select auth.uid())
        or public.is_admin()
      )
  )
);
