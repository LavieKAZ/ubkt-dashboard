begin;

create or replace function private.task_co_units(d jsonb)
returns text[] language sql stable security definer set search_path = '' as $$
  with names(value) as (
    select jsonb_array_elements_text(
      case when jsonb_typeof(d->'coUnits') = 'array' then d->'coUnits' else '[]'::jsonb end
    )
    union all
    select regexp_split_to_table(d->>'coUnit', '[;,]')
    where jsonb_typeof(d->'coUnits') is distinct from 'array'
  ), units as (
    select private.normalize_unit_name(
      case when lower(regexp_replace(btrim(value), '\s+', ' ', 'g')) = 'ủy ban mttq phường'
        then 'MTTQ' else value end
    ) as unit
    from names
  )
  select coalesce(array_agg(distinct unit order by unit), '{}'::text[])
  from units
  where nullif(btrim(unit), '') is not null
    and lower(unit) <> 'chưa xác định đơn vị'
    and unit is distinct from private.normalize_unit_name(d->>'unit');
$$;

create or replace function private.is_task_partner(d jsonb)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_unit()) = any(private.task_co_units(d)), false);
$$;

revoke all on function private.task_co_units(jsonb), private.is_task_partner(jsonb) from public, anon;
grant execute on function private.task_co_units(jsonb), private.is_task_partner(jsonb) to authenticated;

commit;
