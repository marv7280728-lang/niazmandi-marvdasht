-- External listing provenance and safe expiry support.
-- Additive only: preserves all existing native listings.
begin;

alter table public.ads
  add column if not exists source text not null default 'native',
  add column if not exists external_id text,
  add column if not exists source_url text,
  add column if not exists source_updated_at timestamptz,
  add column if not exists expires_at timestamptz;

alter table public.ads drop constraint if exists ads_source_allowed;
alter table public.ads add constraint ads_source_allowed
  check (source in ('native','divar'));

alter table public.ads drop constraint if exists ads_external_source_fields;
alter table public.ads add constraint ads_external_source_fields
  check (
    (source='native' and external_id is null)
    or
    (source='divar'
      and external_id is not null
      and length(trim(external_id)) between 1 and 200
      and source_url ~ '^https://(www\\.)?divar\\.ir/'
    )
  );

create unique index if not exists ads_external_source_id_uidx
  on public.ads(source,external_id)
  where external_id is not null;

create index if not exists ads_approved_expiry_idx
  on public.ads(expires_at)
  where status='approved';

commit;
