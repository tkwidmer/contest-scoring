-- Whole-point rounding, per contest: the values the scoring engine works out (a recused judge's slot, the cross-panel
-- average, percent deductions) round to whole points instead of hundredths. A scoring rule, so it locks once scoring starts
-- and travels with copies and templates.
alter table public.contests add column whole_points boolean not null default false;
grant select (whole_points), insert (whole_points), update (whole_points) on public.contests to authenticated;

create or replace function private.lock_contest_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status <> 'draft' and (
       new.aggregation is distinct from old.aggregation or new.threshold_pct is distinct from old.threshold_pct
    or new.finalist_count is distinct from old.finalist_count or new.prelim_aggregation is distinct from old.prelim_aggregation
    or new.prelim_carries is distinct from old.prelim_carries or new.report_as is distinct from old.report_as
    or new.threshold_single_only is distinct from old.threshold_single_only or new.whole_points is distinct from old.whole_points) then
    raise exception 'Scoring rules are locked once scoring starts' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function private.contest_rubric(p_contest uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with cats as (
    select c.id, c.name, c.drop_rank, c.round, c.scored_by, c.guest_average, c.deductions,
           row_number() over (order by c.sort, c.created_at) - 1 as idx
      from public.categories c where c.contest_id = p_contest
  )
  select jsonb_build_object(
    'aggregation', ct.aggregation,
    'threshold_pct', ct.threshold_pct,
    'threshold_single_only', ct.threshold_single_only,
    'report_as', ct.report_as,
    'whole_points', ct.whole_points,
    'anonymize_comments', ct.anonymize_comments,
    'finalist_count', ct.finalist_count,
    'prelim_aggregation', ct.prelim_aggregation,
    'prelim_carries', ct.prelim_carries,
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', cats.name, 'drop_rank', cats.drop_rank, 'round', cats.round,
        'scored_by', cats.scored_by, 'guest_average', cats.guest_average, 'deductions', cats.deductions,
        'components', coalesce((
          select jsonb_agg(jsonb_build_object('name', k.name, 'description', k.description,
                                              'min_points', k.min_points, 'max_points', k.max_points, 'step', k.step)
                           order by k.sort, k.created_at)
            from public.components k where k.category_id = cats.id), '[]'::jsonb)
      ) order by cats.idx) from cats), '[]'::jsonb),
    'tiebreak_steps', coalesce((
      select jsonb_agg(jsonb_build_object(
        'categories', (select jsonb_agg(cats.idx order by cats.idx) from cats where cats.id = any (t.category_ids)),
        'all_judges', t.all_judges) order by t.step_no)
        from public.tiebreak_steps t where t.contest_id = p_contest), '[]'::jsonb)
  )
  from public.contests ct where ct.id = p_contest
$$;

create or replace function private.create_contest_from_rubric(p_event uuid, p_name text, p_rubric jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_contest uuid;
  v_cat jsonb;
  v_cat_id uuid;
  v_ids uuid[] := '{}';
  v_comp jsonb;
  v_step jsonb;
  v_idx jsonb;
  i int := 0;
  j int;
begin
  insert into public.contests (event_id, name, aggregation, threshold_pct, threshold_single_only, report_as, anonymize_comments,
                               finalist_count, prelim_aggregation, prelim_carries, whole_points)
  values (p_event, trim(p_name), coalesce(p_rubric ->> 'aggregation', 'sum'),
          (p_rubric ->> 'threshold_pct')::numeric, coalesce((p_rubric ->> 'threshold_single_only')::boolean, false),
          coalesce(p_rubric ->> 'report_as', 'total'), coalesce((p_rubric ->> 'anonymize_comments')::boolean, true),
          (p_rubric ->> 'finalist_count')::int, coalesce(p_rubric ->> 'prelim_aggregation', 'drop_high_low'),
          coalesce((p_rubric ->> 'prelim_carries')::boolean, false), coalesce((p_rubric ->> 'whole_points')::boolean, false))
  returning id into v_contest;

  for v_cat in select * from jsonb_array_elements(coalesce(p_rubric -> 'categories', '[]'))
  loop
    i := i + 1;
    insert into public.categories (contest_id, name, sort, drop_rank, round, scored_by, guest_average, deductions)
    values (v_contest, v_cat ->> 'name', i, (v_cat ->> 'drop_rank')::int, coalesce(v_cat ->> 'round', 'final'),
            coalesce(v_cat ->> 'scored_by', 'judges'), coalesce((v_cat ->> 'guest_average')::boolean, false),
            coalesce(v_cat -> 'deductions', '[]'))
    returning id into v_cat_id;
    v_ids := v_ids || v_cat_id;
    j := 0;
    for v_comp in select * from jsonb_array_elements(coalesce(v_cat -> 'components', '[]'))
    loop
      j := j + 1;
      insert into public.components (category_id, name, description, min_points, max_points, step, sort)
      values (v_cat_id, v_comp ->> 'name', v_comp ->> 'description', coalesce((v_comp ->> 'min_points')::numeric, 0),
              (v_comp ->> 'max_points')::numeric, coalesce((v_comp ->> 'step')::numeric, 1), j);
    end loop;
  end loop;

  i := 0;
  for v_step in select * from jsonb_array_elements(coalesce(p_rubric -> 'tiebreak_steps', '[]'))
  loop
    i := i + 1;
    v_idx := case when jsonb_typeof(v_step) = 'array' then v_step else v_step -> 'categories' end;
    insert into public.tiebreak_steps (contest_id, step_no, category_ids, all_judges)
    values (v_contest, i, (select array_agg(v_ids[(x::int) + 1] order by x::int) from jsonb_array_elements_text(v_idx) x),
            coalesce((v_step ->> 'all_judges')::boolean, false));
  end loop;

  return v_contest;
end $$;
