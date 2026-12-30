begin;

drop policy if exists "Ad owners can delete own images" on storage.objects;
create policy "Ad owners can delete own pending ad images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'ad-images'
  and exists (
    select 1
    from public.ads a
    where a.id::text = (storage.foldername(name))[1]
      and a.owner_id = (select auth.uid())
      and a.status = 'pending'
  )
);

commit;