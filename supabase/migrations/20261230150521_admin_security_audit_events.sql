-- Private, append-only audit trail for admin dashboard session lifecycle.
create table if not exists private.admin_security_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in ('login_success','session_restored','logout')),
  auth_method text check (auth_method is null or auth_method in ('password','passkey')),
  reason text check (reason is null or reason in ('manual','idle','remote')),
  created_at timestamptz not null default now()
);
alter table private.admin_security_events enable row level security;
revoke all on table private.admin_security_events from public, anon, authenticated;
grant select, insert on table private.admin_security_events to service_role;
grant usage, select on sequence private.admin_security_events_id_seq to service_role;

create or replace function public.record_admin_security_event(p_actor_id uuid,p_event_type text,p_auth_method text default null,p_reason text default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise insufficient_privilege using message = 'service role required'; end if;
  if p_event_type not in ('login_success','session_restored','logout') then raise exception 'invalid event type'; end if;
  if p_auth_method is not null and p_auth_method not in ('password','passkey') then raise exception 'invalid auth method'; end if;
  if p_reason is not null and p_reason not in ('manual','idle','remote') then raise exception 'invalid reason'; end if;
  insert into private.admin_security_events(actor_id,event_type,auth_method,reason) values (p_actor_id,p_event_type,p_auth_method,p_reason);
end;
$$;

create or replace function public.list_admin_security_events(p_limit integer default 100)
returns table(id bigint,event_type text,auth_method text,reason text,created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise insufficient_privilege using message = 'service role required'; end if;
  return query select e.id,e.event_type,e.auth_method,e.reason,e.created_at from private.admin_security_events e order by e.created_at desc limit least(greatest(coalesce(p_limit,100),1),100);
end;
$$;
revoke all on function public.record_admin_security_event(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.list_admin_security_events(integer) from public, anon, authenticated;
grant execute on function public.record_admin_security_event(uuid,text,text,text) to service_role;
grant execute on function public.list_admin_security_events(integer) to service_role;
