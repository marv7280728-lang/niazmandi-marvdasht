begin;

alter table public.ads
  add column if not exists contact_consent boolean not null default false,
  add column if not exists contact_consent_at timestamptz,
  add column if not exists contact_consent_by uuid references auth.users(id) on delete set null,
  add column if not exists contact_consent_source text;

alter table public.ads drop constraint if exists ads_contact_consent_requires_phone;
alter table public.ads add constraint ads_contact_consent_requires_phone
  check (contact_consent = false or phone ~ '^09[0-9]{9}$');

update public.ads
set contact_consent = true,
    contact_consent_at = coalesce(source_updated_at, created_at),
    contact_consent_by = owner_id,
    contact_consent_source = 'owner_submitted_divar'
where source = 'divar'
  and coalesce(source_sync_managed,false) = false
  and phone ~ '^09[0-9]{9}$'
  and details->>'اجازه انتشار' = 'تأیید توسط ارسال‌کننده';

create or replace function public.enforce_divar_contact_consent()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.source <> 'divar' then return new; end if;

  if coalesce(new.source_sync_managed,false) = true then
    new.contact_consent := false;
    new.contact_consent_at := null;
    new.contact_consent_by := null;
    new.contact_consent_source := null;
    return new;
  end if;

  if coalesce(new.phone,'') !~ '^09[0-9]{9}$' then
    new.contact_consent := false;
    new.contact_consent_at := null;
    new.contact_consent_by := null;
    new.contact_consent_source := null;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.details->>'اجازه انتشار' = 'تأیید توسط ارسال‌کننده' then
      new.contact_consent := true;
      new.contact_consent_at := now();
      new.contact_consent_by := auth.uid();
      new.contact_consent_source := 'owner_submitted_divar';
    else
      new.contact_consent := false;
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
    return new;
  end if;

  if new.phone is distinct from old.phone
     or new.contact_consent is distinct from old.contact_consent then
    if new.contact_consent = true then
      new.contact_consent_at := now();
      new.contact_consent_by := auth.uid();
      new.contact_consent_source := 'admin_confirmed_owner_permission';
    else
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists ads_enforce_divar_contact_consent on public.ads;
create trigger ads_enforce_divar_contact_consent
before insert or update of phone, contact_consent, source, source_sync_managed, details
on public.ads for each row execute function public.enforce_divar_contact_consent();

comment on column public.ads.contact_consent is 'True only when the owner explicitly authorized public display of this phone number.';
comment on column public.ads.contact_consent_at is 'Timestamp when explicit phone-display consent was recorded.';
comment on column public.ads.contact_consent_by is 'Authenticated owner or admin who recorded the phone-display consent.';
comment on column public.ads.contact_consent_source is 'Consent evidence path; imported Divar listings must remain false until owner permission is verified.';
commit;