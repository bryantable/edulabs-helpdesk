create table if not exists public.tickets (
  id text primary key,
  title text not null,
  description text not null,
  category text not null,
  assignee text not null,
  requester text not null,
  priority text not null check (priority in ('Baja', 'Media', 'Alta')),
  status text not null default 'Abierto' check (status in ('Abierto', 'En Progreso', 'Resuelto', 'Cerrado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_status_history (
  id uuid primary key default gen_random_uuid(),
  ticket_id text not null references public.tickets(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_name text not null,
  subject text not null,
  status text not null default 'activa' check (status in ('activa', 'cerrada')),
  agent_joined boolean not null default false,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender text not null check (sender in ('usuario', 'agente', 'ia')),
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists ticket_status_history_ticket_id_idx
  on public.ticket_status_history(ticket_id);
create index if not exists chat_messages_conversation_id_idx
  on public.chat_messages(conversation_id);

create or replace function public.validate_ticket_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'Abierto' and new.status = 'En Progreso')
      or (old.status = 'En Progreso' and new.status = 'Resuelto')
      or (old.status = 'Resuelto' and new.status = 'Cerrado')
    ) then
      raise exception 'Invalid ticket status transition: % -> %', old.status, new.status;
    end if;
    new.updated_at = now();
  end if;
  return new;
end;
$$;

create or replace function public.record_ticket_status_history()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.ticket_status_history (ticket_id, previous_status, new_status)
    values (new.id, null, new.status);
  elsif new.status is distinct from old.status then
    insert into public.ticket_status_history (ticket_id, previous_status, new_status)
    values (new.id, old.status, new.status);
  end if;
  return new;
end;
$$;

drop trigger if exists tickets_validate_status_transition on public.tickets;
create trigger tickets_validate_status_transition
before update of status on public.tickets
for each row execute function public.validate_ticket_status_transition();

drop trigger if exists tickets_record_initial_status on public.tickets;
create trigger tickets_record_initial_status
after insert on public.tickets
for each row execute function public.record_ticket_status_history();

drop trigger if exists tickets_record_status_change on public.tickets;
create trigger tickets_record_status_change
after update of status on public.tickets
for each row execute function public.record_ticket_status_history();

alter table public.tickets enable row level security;
alter table public.ticket_status_history enable row level security;
alter table public.conversations enable row level security;
alter table public.chat_messages enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end;
$$;

-- RLS stays enabled with no permissive policies. Add authenticated-user policies
-- before exposing these tables to an application or a public Supabase key.
