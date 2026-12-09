-- P1: papéis controlados pelo servidor e autoria das mudanças de status.
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('cidadao', 'moderador')) default 'cidadao',
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
grant select, insert, update, delete on public.user_roles to service_role;

alter table public.status_history add column if not exists author_id uuid references auth.users(id) on delete set null;
alter table public.status_history add column if not exists author_email text;

create or replace function public.change_occurrence_status(
  p_occurrence_id text, p_new_status text, p_observation text default '',
  p_author_id uuid default null, p_author_email text default null
) returns void
language plpgsql
set search_path = ''
as $$
declare v_previous_status text;
begin
  select current_status into v_previous_status from public.occurrences where id = p_occurrence_id for update;
  if not found then raise exception 'Occurrence not found' using errcode = 'P0002'; end if;
  if p_new_status not in ('Aberta', 'Em Análise', 'Em Execução', 'Resolvida', 'Encerrada') then
    raise exception 'Invalid status' using errcode = '23514';
  end if;
  if v_previous_status = p_new_status then raise exception 'Occurrence already has this status' using errcode = 'P0001'; end if;
  update public.occurrences set current_status = p_new_status where id = p_occurrence_id;
  insert into public.status_history (occurrence_id, previous_status, new_status, observation, author_id, author_email)
  values (p_occurrence_id, v_previous_status, p_new_status,
    coalesce(nullif(btrim(p_observation), ''), 'Status alterado para ' || p_new_status || '.'),
    p_author_id, p_author_email);
end;
$$;

revoke execute on function public.change_occurrence_status(text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.change_occurrence_status(text, text, text, uuid, text) to service_role;
