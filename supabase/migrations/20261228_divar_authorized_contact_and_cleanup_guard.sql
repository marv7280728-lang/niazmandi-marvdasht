begin;

alter table public.divar_sync_runs
  add column if not exists cleanup_skipped_reason text;

create or replace function public.enforce_divar_contact_consent()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.source <> 'divar' then
    return new;
  end if;

  if coalesce(new.source_sync_managed, false) = true then
    if coalesce(new.phone, '') ~ '^09[0-9]{9}$'
       and new.contact_consent is true
       and new.contact_consent_source = 'divar_support_authorization' then
      new.contact_consent_at := coalesce(new.contact_consent_at, now());
      new.contact_consent_by := null;
    else
      new.contact_consent := false;
      new.contact_consent_at := null;
      new.contact_consent_by := null;
      new.contact_consent_source := null;
    end if;
    return new;
  end if;

  if coalesce(new.phone, '') !~ '^09[0-9]{9}$' then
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
before insert or update of phone, contact_consent, contact_consent_at,
  contact_consent_by, contact_consent_source, source, source_sync_managed, details
on public.ads
for each row execute function public.enforce_divar_contact_consent();

comment on column public.ads.contact_consent_source is
  'Consent evidence path: owner-submitted, admin-confirmed, or Divar support authorization for an explicitly listed public contact number.';
comment on column public.divar_sync_runs.cleanup_skipped_reason is
  'Reason automatic stale-ad cleanup was safely skipped after an incomplete or suspicious category snapshot.';

commit;
