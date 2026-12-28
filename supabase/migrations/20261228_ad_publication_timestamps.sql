-- Record the actual first publication time whenever an ad becomes approved.
begin;

alter table public.ads
  add column if not exists published_at timestamptz;

-- Existing approved rows predate this field. created_at is the only available
-- historical timestamp, so it is used as a clearly documented approximation.
update public.ads
set published_at = created_at
where status = 'approved' and published_at is null;

create index if not exists ads_published_feed_idx
  on public.ads (published_at desc nulls last)
  where status = 'approved';

create or replace function public.set_ad_published_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status = 'approved' then
    if tg_op = 'INSERT' then
      new.published_at := coalesce(new.published_at, now());
    elsif old.status is distinct from 'approved' then
      new.published_at := now();
    else
      new.published_at := coalesce(old.published_at, new.published_at, now());
    end if;
  else
    new.published_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists ads_set_published_at on public.ads;
create trigger ads_set_published_at
before insert or update of status on public.ads
for each row execute function public.set_ad_published_at();

comment on column public.ads.published_at is
  'Actual time the ad most recently transitioned to approved. Existing rows were backfilled from created_at as an approximation.';

commit;
