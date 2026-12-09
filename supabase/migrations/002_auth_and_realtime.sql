create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'solicitante'
    check (role in ('solicitante', 'agente')),
  created_at timestamptz not null default now()
);

alter table public.tickets
  add column if not exists requester_id uuid references auth.users(id) on delete set null;
alter table public.conversations
  add column if not exists requester_id uuid references auth.users(id) on delete set null;
alter table public.chat_messages
  add column if not exists sender_id uuid references auth.users(id) on delete set null;

create or replace function public.is_agent()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'agente'
  );
$$;

revoke all on function public.is_agent() from public, anon;
grant execute on function public.is_agent() to authenticated;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();

insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data ->> 'full_name', '')
from auth.users
on conflict (id) do nothing;

alter function public.record_ticket_status_history() security definer;
alter function public.record_ticket_status_history() set search_path = public, pg_temp;
revoke all on function public.record_ticket_status_history() from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_status_history enable row level security;
alter table public.conversations enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "profile_read_own_or_agent" on public.profiles;
create policy "profile_read_own_or_agent"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_agent()));

drop policy if exists "ticket_read_requester_or_agent" on public.tickets;
create policy "ticket_read_requester_or_agent"
on public.tickets for select to authenticated
using (requester_id = (select auth.uid()) or (select public.is_agent()));

drop policy if exists "ticket_create_for_self" on public.tickets;
create policy "ticket_create_for_self"
on public.tickets for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and status = 'Abierto'
);

drop policy if exists "ticket_update_agent_only" on public.tickets;
create policy "ticket_update_agent_only"
on public.tickets for update to authenticated
using ((select public.is_agent()))
with check ((select public.is_agent()));

drop policy if exists "ticket_delete_closed_agent_only" on public.tickets;
create policy "ticket_delete_closed_agent_only"
on public.tickets for delete to authenticated
using ((select public.is_agent()) and status = 'Cerrado');

drop policy if exists "history_read_ticket_participants" on public.ticket_status_history;
create policy "history_read_ticket_participants"
on public.ticket_status_history for select to authenticated
using (
  exists (
    select 1 from public.tickets t
    where t.id = ticket_id
      and (t.requester_id = (select auth.uid()) or (select public.is_agent()))
  )
);

drop policy if exists "conversation_read_requester_or_agent" on public.conversations;
create policy "conversation_read_requester_or_agent"
on public.conversations for select to authenticated
using (requester_id = (select auth.uid()) or (select public.is_agent()));

drop policy if exists "conversation_create_for_self" on public.conversations;
create policy "conversation_create_for_self"
on public.conversations for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and status = 'activa'
  and agent_joined = false
);

drop policy if exists "conversation_update_agent_only" on public.conversations;
create policy "conversation_update_agent_only"
on public.conversations for update to authenticated
using ((select public.is_agent()))
with check ((select public.is_agent()));

drop policy if exists "message_read_conversation_participant" on public.chat_messages;
create policy "message_read_conversation_participant"
on public.chat_messages for select to authenticated
using (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and (c.requester_id = (select auth.uid()) or (select public.is_agent()))
  )
);

drop policy if exists "message_send_as_self" on public.chat_messages;
create policy "message_send_as_self"
on public.chat_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and c.status = 'activa'
      and (
        (c.requester_id = (select auth.uid()) and sender in ('usuario', 'ia'))
        or ((select public.is_agent()) and sender in ('agente', 'ia'))
      )
  )
);

revoke all on public.profiles, public.tickets, public.ticket_status_history,
  public.conversations, public.chat_messages from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles, public.ticket_status_history to authenticated;
grant select, insert, update, delete on public.tickets to authenticated;
grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.chat_messages to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tickets'
  ) then
    alter publication supabase_realtime add table public.tickets;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ticket_status_history'
  ) then
    alter publication supabase_realtime add table public.ticket_status_history;
  end if;
end;
$$;
