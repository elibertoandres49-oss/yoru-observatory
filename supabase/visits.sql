-- ============================================================================
-- QISHの窝 · v13 足迹（访问统计）
-- 一张表 + 一个函数。表里只有「日期 + 次数」，不存 IP、不存设备、不认人。
-- 在 Supabase → SQL Editor 里整段跑一次即可；重复跑也安全（if not exists / or replace）。
-- v13 比 v12 多返回：streak（连续天数）、best_day / best_hits（最热闹的一天）、
--                    last35（最近 35 天，前端画热力格子）
-- ============================================================================

create table if not exists public.qish_visits (
  day  date primary key,
  hits bigint not null default 0 check (hits >= 0)
);

-- 只允许通过下面的函数写入，anon 不能直接读表（避免有人把原始数据全导走）
alter table public.qish_visits enable row level security;
revoke all on public.qish_visits from anon, authenticated;

create or replace function public.qish_visit_hit()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  tz       text := 'Asia/Shanghai';
  td       date := (now() at time zone tz)::date;
  v_today  bigint;
  v_total  bigint;
  v_first  date;
  v_days   int;
  v_week   bigint;
  v_yday   bigint;
  v_last7  json;
  v_last35 json;
  v_streak int := 0;
  v_best   record;
begin
  -- 今天 +1（原子操作，并发不会丢）
  insert into public.qish_visits (day, hits)
  values (td, 1)
  on conflict (day) do update set hits = public.qish_visits.hits + 1;

  select hits into v_today from public.qish_visits where day = td;
  select coalesce(sum(hits), 0), min(day), count(*) into v_total, v_first, v_days
    from public.qish_visits;
  select coalesce(sum(hits), 0) into v_week from public.qish_visits where day > td - 7;
  select coalesce(hits, 0) into v_yday from public.qish_visits where day = td - 1;

  -- 最近 7 天（含今天），没有记录的那天补 0
  select coalesce(json_agg(json_build_object('d', s.d, 'n', s.n) order by s.d), '[]'::json)
    into v_last7
    from (
      select g::date as d, coalesce(v.hits, 0) as n
        from generate_series(td - 6, td, interval '1 day') g
        left join public.qish_visits v on v.day = g::date
    ) s;

  -- 最近 35 天（热力格子）
  select coalesce(json_agg(json_build_object('d', s.d, 'n', s.n) order by s.d), '[]'::json)
    into v_last35
    from (
      select g::date as d, coalesce(v.hits, 0) as n
        from generate_series(td - 34, td, interval '1 day') g
        left join public.qish_visits v on v.day = g::date
    ) s;

  -- 连续天数：从今天往回，一天都不能断
  select count(*) into v_streak
    from (
      select day, row_number() over (order by day desc) as rn
        from public.qish_visits
       where day <= td
    ) d
   where d.day = td - (d.rn - 1);

  -- 最热闹的一天
  select day, hits into v_best
    from public.qish_visits
   order by hits desc, day desc
   limit 1;

  return json_build_object(
    'day', td,
    'today', v_today,
    'yesterday', v_yday,
    'week', v_week,
    'total', v_total,
    'days', v_days,
    'first', v_first,
    'streak', v_streak,
    'best_day', v_best.day,
    'best_hits', v_best.hits,
    'last7', v_last7,
    'last35', v_last35
  );
end;
$$;

revoke all on function public.qish_visit_hit() from public;
grant execute on function public.qish_visit_hit() to anon, authenticated;

-- 检查：跑完这条应该直接返回今天的数字（顺便算一次访问），
-- 返回里应该能看到 streak / best_day / best_hits / last35。
-- select public.qish_visit_hit();
