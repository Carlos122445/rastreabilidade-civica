-- P3. Aplicar primeiro em banco descartável de teste.
alter table public.occurrences drop constraint occurrences_current_status_check,
  add constraint occurrences_current_status_check check (current_status in ('Aberta', 'Em Análise', 'Em Execução', 'Em Revisão', 'Confirmada por responsável', 'Resolvida', 'Encerrada', 'Rejeitada', 'Reaberta'));
alter table public.status_history drop constraint status_history_previous_status_check,
  drop constraint status_history_new_status_check,
  add constraint status_history_previous_status_check check (previous_status in ('Aberta', 'Em Análise', 'Em Execução', 'Em Revisão', 'Confirmada por responsável', 'Resolvida', 'Encerrada', 'Rejeitada', 'Reaberta')),
  add constraint status_history_new_status_check check (new_status in ('Aberta', 'Em Análise', 'Em Execução', 'Em Revisão', 'Confirmada por responsável', 'Resolvida', 'Encerrada', 'Rejeitada', 'Reaberta'));
alter table public.occurrences add constraint occurrence_field_limits check (
  length(trim(title)) between 1 and 100 and length(trim(description)) between 1 and 1000
  and length(trim(category)) between 1 and 80 and length(trim(neighborhood)) between 1 and 80
  and length(trim(street)) between 1 and 160) not valid;

drop function public.change_occurrence_status(text,text,text);
create or replace function public.change_occurrence_status(p_occurrence_id text,p_new_status text,p_observation text default '',p_author_id uuid default null,p_author_email text default null)
returns void language plpgsql set search_path='' as $$
declare prior text;
begin
  if not exists(select 1 from public.user_roles where user_id=p_author_id and role='moderador') then raise insufficient_privilege; end if;
  if coalesce(length(trim(p_observation)),0) not between 1 and 300 then raise check_violation; end if;
  select current_status into strict prior from public.occurrences where id=p_occurrence_id for update;
  if not coalesce(case prior
    when 'Aberta' then p_new_status in ('Em Análise', 'Em Revisão', 'Rejeitada')
    when 'Em Análise' then p_new_status in ('Em Execução', 'Em Revisão', 'Rejeitada', 'Confirmada por responsável')
    when 'Em Execução' then p_new_status in ('Resolvida', 'Em Revisão')
    when 'Em Revisão' then p_new_status in ('Em Análise', 'Em Execução', 'Rejeitada', 'Confirmada por responsável')
    when 'Confirmada por responsável' then p_new_status in ('Em Execução', 'Resolvida', 'Em Revisão')
    when 'Resolvida' then p_new_status in ('Encerrada', 'Reaberta')
    when 'Encerrada' then p_new_status in ('Reaberta')
    when 'Rejeitada' then p_new_status in ('Reaberta')
    when 'Reaberta' then p_new_status in ('Em Análise', 'Em Revisão')
    else false end,false) then raise exception 'Transição inválida' using errcode='P0001'; end if;
  update public.occurrences set current_status=p_new_status where id=p_occurrence_id;
  insert into public.status_history(occurrence_id,previous_status,new_status,observation,author_id,author_email,created_at)
  values(p_occurrence_id,prior,p_new_status,trim(p_observation),p_author_id,p_author_email,clock_timestamp());
end $$;

create function public.protect_history() returns trigger language plpgsql as $$
begin raise exception 'Histórico imutável' using errcode='55000'; end $$;
create trigger protect_history before update or delete or truncate on public.status_history
for each statement execute function public.protect_history();

create function public.remove_occurrence_support(p_occurrence_id text,p_user_identifier text)
returns boolean language sql set search_path='' as $$
  with removed as (delete from public.supports where occurrence_id=p_occurrence_id and user_identifier=p_user_identifier returning 1)
  select exists(select from removed)
$$;
revoke all on function public.remove_occurrence_support(text,text) from public,anon,authenticated;
grant execute on function public.remove_occurrence_support(text,text) to service_role;
revoke all on function public.change_occurrence_status(text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.change_occurrence_status(text,text,text,uuid,text) to service_role;
