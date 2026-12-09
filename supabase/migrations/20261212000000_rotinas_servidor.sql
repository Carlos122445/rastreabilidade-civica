-- Rotinas de servidor. Revisar antes de aplicar no ambiente real.
create function public.resolve_user_role(p_user_id uuid, p_promote boolean)
returns text language plpgsql set search_path='' as $$
declare result text;
begin
  insert into public.user_roles(user_id,role)
  values(p_user_id,case when p_promote then 'moderador' else 'cidadao' end)
  on conflict(user_id) do nothing;
  if p_promote then
    update public.user_roles set role='moderador' where user_id=p_user_id and role<>'moderador';
  end if;
  select role into strict result from public.user_roles where user_id=p_user_id;
  return result;
end $$;

-- A importação de uma ocorrência nova e seus registros dependentes forma uma transação.
-- Repetir um lote preserva o estado de ocorrências já cadastradas.
create function public.import_legacy_occurrences(p_rows jsonb)
returns integer language plpgsql set search_path='' as $$
declare item jsonb; inserted_id text; total integer := 0;
begin
  for item in select value from jsonb_array_elements(p_rows) loop
    insert into public.occurrences(id,title,description,category,neighborhood,street,created_at,current_status)
    values(item->>'id',item->>'titulo',item->>'descricao',item->>'categoria',item->>'bairro',item->>'logradouro',
      (item->>'dataCriacao')::timestamptz,item->>'statusAtual')
    on conflict(id) do nothing returning id into inserted_id;
    if inserted_id is null then continue; end if;
    insert into public.status_history(id,occurrence_id,previous_status,new_status,created_at,observation)
    select h->>'id',inserted_id,h->>'statusAnterior',h->>'novoStatus',(h->>'dataHora')::timestamptz,h->>'observacao'
    from jsonb_array_elements(item->'historico') h;
    insert into public.supports(id,occurrence_id,user_identifier,created_at)
    select s->>'id',inserted_id,s->>'identificadorUsuario',(s->>'dataHora')::timestamptz
    from jsonb_array_elements(item->'apoios') s;
    total := total+1;
  end loop;
  return total;
end $$;
revoke all on function public.resolve_user_role(uuid,boolean), public.import_legacy_occurrences(jsonb) from public,anon,authenticated;
grant execute on function public.resolve_user_role(uuid,boolean), public.import_legacy_occurrences(jsonb) to service_role;
