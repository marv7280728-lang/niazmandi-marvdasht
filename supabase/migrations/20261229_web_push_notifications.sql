-- Secure, free Web Push infrastructure for marketplace conversations.
create extension if not exists pg_net with schema extensions;

create table if not exists public.webpush_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),
  keys jsonb not null check (
    jsonb_typeof(keys) = 'object'
    and keys ? 'p256dh'
    and keys ? 'auth'
  ),
  expiration_time bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_webpush_subscriptions_user_id
  on public.webpush_subscriptions(user_id);

alter table public.webpush_subscriptions enable row level security;
revoke all on table public.webpush_subscriptions from public, anon, authenticated;
grant all on table public.webpush_subscriptions to service_role;

create or replace function public.get_webpush_config()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_config jsonb;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  select decrypted_secret::jsonb
    into v_config
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;
  return v_config;
end;
$function$;

revoke all on function public.get_webpush_config() from public, anon, authenticated;
grant execute on function public.get_webpush_config() to service_role;

create or replace function public.dispatch_ad_message_webpush()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_recipient uuid;
  v_config jsonb;
begin
  select case
    when c.buyer_id = new.sender_id then c.seller_id
    when c.seller_id = new.sender_id then c.buyer_id
    else null
  end
  into v_recipient
  from public.ad_conversations c
  where c.id = new.conversation_id;

  if v_recipient is null then
    return new;
  end if;

  if not exists (
    select 1 from public.webpush_subscriptions s where s.user_id = v_recipient
  ) then
    return new;
  end if;

  select decrypted_secret::jsonb
    into v_config
    from vault.decrypted_secrets
   where name = 'marvdasht_webpush_config'
   limit 1;

  if v_config is null
     or coalesce(v_config->>'webhook_secret', '') = ''
     or coalesce(v_config->>'project_url', '') = '' then
    return new;
  end if;

  perform net.http_post(
    url := rtrim(v_config->>'project_url', '/') || '/functions/v1/webpush',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', v_config->>'publishable_key',
      'x-webhook-secret', v_config->>'webhook_secret'
    ),
    body := jsonb_build_object(
      'action', 'deliver',
      'message_id', new.id,
      'recipient_id', v_recipient
    ),
    timeout_milliseconds := 5000
  );

  return new;
end;
$function$;

revoke all on function public.dispatch_ad_message_webpush() from public, anon, authenticated;

drop trigger if exists dispatch_ad_message_webpush on public.ad_messages;
create trigger dispatch_ad_message_webpush
after insert on public.ad_messages
for each row
execute function public.dispatch_ad_message_webpush();

comment on table public.webpush_subscriptions is
  'Private per-user browser/PWA Web Push subscriptions. Managed only by the authenticated Edge Function.';
comment on function public.dispatch_ad_message_webpush() is
  'Queues a Web Push delivery to the other participant after a new conversation message is committed.';
