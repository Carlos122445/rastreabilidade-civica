-- Schema inicial do MVP. Execute em um projeto Supabase vazio.
create table if not exists public.occurrences (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null,
  category text not null,
  neighborhood text not null,
  street text not null,
  created_at timestamptz not null default now(),
  current_status text not null default 'Aberta'
    check (current_status in ('Aberta', 'Em Análise', 'Em Execução', 'Resolvida', 'Encerrada'))
);

create table if not exists public.status_history (
  id text primary key default gen_random_uuid()::text,
  occurrence_id text not null references public.occurrences(id) on delete cascade,
  previous_status text check (previous_status is null or previous_status in ('Aberta', 'Em Análise', 'Em Execução', 'Resolvida', 'Encerrada')),
  new_status text not null check (new_status in ('Aberta', 'Em Análise', 'Em Execução', 'Resolvida', 'Encerrada')),
  created_at timestamptz not null default now(),
  observation text not null default ''
);

create table if not exists public.supports (
  id text primary key default gen_random_uuid()::text,
  occurrence_id text not null references public.occurrences(id) on delete cascade,
  user_identifier text not null,
  created_at timestamptz not null default now(),
  constraint supports_occurrence_user_unique unique (occurrence_id, user_identifier)
);

create index if not exists occurrences_created_at_idx on public.occurrences (created_at desc);
create index if not exists status_history_occurrence_created_idx on public.status_history (occurrence_id, created_at);
create index if not exists supports_occurrence_created_idx on public.supports (occurrence_id, created_at);

alter table public.occurrences enable row level security;
alter table public.status_history enable row level security;
alter table public.supports enable row level security;
grant select, insert, update, delete on public.occurrences, public.status_history, public.supports to service_role;

create or replace function public.create_occurrence(
  p_title text, p_description text, p_category text, p_neighborhood text, p_street text
) returns text
language plpgsql
set search_path = ''
as $$
declare v_id text;
begin
  insert into public.occurrences (title, description, category, neighborhood, street)
  values (p_title, p_description, p_category, p_neighborhood, p_street)
  returning id into v_id;
  insert into public.status_history (occurrence_id, previous_status, new_status, observation)
  values (v_id, null, 'Aberta', 'Ocorrência registrada.');
  return v_id;
end;
$$;

create or replace function public.change_occurrence_status(
  p_occurrence_id text, p_new_status text, p_observation text default ''
) returns void
language plpgsql
set search_path = ''
as $$
declare v_previous_status text;
begin
  select current_status into v_previous_status
    from public.occurrences where id = p_occurrence_id for update;
  if not found then raise exception 'Occurrence not found' using errcode = 'P0002'; end if;
  if p_new_status not in ('Aberta', 'Em Análise', 'Em Execução', 'Resolvida', 'Encerrada') then
    raise exception 'Invalid status' using errcode = '23514';
  end if;
  if v_previous_status = p_new_status then
    raise exception 'Occurrence already has this status' using errcode = 'P0001';
  end if;
  update public.occurrences set current_status = p_new_status where id = p_occurrence_id;
  insert into public.status_history (occurrence_id, previous_status, new_status, observation)
  values (p_occurrence_id, v_previous_status, p_new_status,
    coalesce(nullif(btrim(p_observation), ''), 'Status alterado para ' || p_new_status || '.'));
end;
$$;

create or replace function public.add_occurrence_support(p_occurrence_id text, p_user_identifier text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.occurrences where id = p_occurrence_id) then
    raise exception 'Occurrence not found' using errcode = 'P0002';
  end if;
  insert into public.supports (occurrence_id, user_identifier)
  values (p_occurrence_id, p_user_identifier);
end;
$$;

revoke execute on function public.create_occurrence(text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.change_occurrence_status(text, text, text) from public, anon, authenticated;
revoke execute on function public.add_occurrence_support(text, text) from public, anon, authenticated;
grant execute on function public.create_occurrence(text, text, text, text, text) to service_role;
grant execute on function public.change_occurrence_status(text, text, text) to service_role;
grant execute on function public.add_occurrence_support(text, text) to service_role;
