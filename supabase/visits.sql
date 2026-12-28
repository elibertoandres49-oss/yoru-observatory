-- ============================================================================
-- QISHの窝 · v12 足迹（访问统计）
-- 一张表 + 一个函数。表里只有「日期 + 次数」，不存 IP、不存设备、不认人。
-- 在 Supabase → SQL Editor 里整段跑一次即可；重复跑也安全（if not exists / or replace）。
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
  tz      text := 'Asia/Shanghai';
  td      date := (now() at time zone tz)::date;
  v_today bigint;
  v_total bigint;
  v_first date;
  v_days  int;
  v_week  bigint;
  v_yday  bigint;
  v_last7 json;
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

  return json_build_object(
    'day', td,
    'today', v_today,
    'yesterday', v_yday,
    'week', v_week,
    'total', v_total,
    'days', v_days,
    'first', v_first,
    'last7', v_last7
  );
end;
$$;

revoke all on function public.qish_visit_hit() from public;
grant execute on function public.qish_visit_hit() to anon, authenticated;

-- 检查：跑完这条应该直接返回今天的数字（顺便算一次访问）
-- select public.qish_visit_hit();
