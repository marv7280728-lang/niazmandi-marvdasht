create table public.ad_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ad_id uuid not null references public.ads(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, ad_id)
);

alter table public.ad_favorites enable row level security;
revoke all on public.ad_favorites from anon, authenticated;
grant select, insert, delete on public.ad_favorites to authenticated;

create policy "Users read their own ad favorites"
on public.ad_favorites for select to authenticated
using (user_id = auth.uid());

create policy "Users add approved ad favorites"
on public.ad_favorites for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.ads a
    where a.id = ad_id and a.status = 'approved'
  )
);

create policy "Users remove their own ad favorites"
on public.ad_favorites for delete to authenticated
using (user_id = auth.uid());

comment on table public.ad_favorites is 'Private per-user favorites for the Native Android app; access is restricted by RLS.';
