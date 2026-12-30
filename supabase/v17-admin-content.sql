-- ============================================================================
-- QISHの窝 v17 · 管理员 + 公告 + 云端日志
-- 用法：Supabase 控制台 → SQL Editor → New query → 整段粘贴 → Run（跑一次就够，
--       重复跑也安全：表用 if not exists，策略先 drop 再建）
-- 项目：gmrzngjwwqftkwatrqcd（和账号系统同一个项目）
-- 前置：supabase/account-setup.sql、v9-profile-chat.sql 已经跑过
-- ============================================================================

-- 1) 管理员名单：谁在表里，谁就能改公告和日志
create table if not exists public.qish_admin (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  note       text,
  created_at timestamptz not null default now()
);

alter table public.qish_admin enable row level security;

drop policy if exists "qish_admin_read_own"  on public.qish_admin;
drop policy if exists "qish_admin_claim"     on public.qish_admin;

create policy "qish_admin_read_own" on public.qish_admin
  for select using (auth.uid() = user_id);

-- 自己认领：只认邮箱前缀在下面的名单里的人（1369310673 = 管理员 QQ，邮箱就是 QQ 邮箱）
-- 想换人 / 加人：改这一行里的数组，再跑一次这段
create policy "qish_admin_claim" on public.qish_admin
  for insert with check (
    user_id = auth.uid()
    and split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1) = any (array['1369310673'])
  );

-- 2) 判断“我是不是管理员”，给策略和前端共用
create or replace function public.qish_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.qish_admin where user_id = auth.uid());
$$;

grant execute on function public.qish_is_admin() to anon, authenticated;

-- 3) 云端日志：一条一行，body 存 Markdown
create table if not exists public.qish_post (
  id         text primary key,
  date       date not null,
  title      text not null check (char_length(title) between 1 and 120),
  tag        text,
  summary    text,
  body       text not null default '',
  pinned     boolean not null default false,
  author     uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists qish_post_date_idx on public.qish_post (date desc, created_at desc);

alter table public.qish_post enable row level security;

drop policy if exists "qish_post_read_all"  on public.qish_post;
drop policy if exists "qish_post_write_admin" on public.qish_post;
drop policy if exists "qish_post_update_admin" on public.qish_post;
drop policy if exists "qish_post_delete_admin" on public.qish_post;

-- 所有人都能读
create policy "qish_post_read_all" on public.qish_post
  for select using (true);

-- 只有管理员能写 / 改 / 删
create policy "qish_post_write_admin" on public.qish_post
  for insert with check (public.qish_is_admin());

create policy "qish_post_update_admin" on public.qish_post
  for update using (public.qish_is_admin()) with check (public.qish_is_admin());

create policy "qish_post_delete_admin" on public.qish_post
  for delete using (public.qish_is_admin());

-- 4) 公告：永远只有第一行（id = 1）
create table if not exists public.qish_notice (
  id         int primary key default 1 check (id = 1),
  body       text not null default '',
  active     boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.qish_notice (id, body, active)
values (1, '', false)
on conflict (id) do nothing;

alter table public.qish_notice enable row level security;

drop policy if exists "qish_notice_read_all"   on public.qish_notice;
drop policy if exists "qish_notice_write_admin" on public.qish_notice;

create policy "qish_notice_read_all" on public.qish_notice
  for select using (true);

create policy "qish_notice_write_admin" on public.qish_notice
  for all using (public.qish_is_admin()) with check (public.qish_is_admin());

-- 5) 权限（RLS 之外还要给 PostgREST 的角色显式授权）
grant select on public.qish_post, public.qish_notice to anon, authenticated;
grant insert, update, delete on public.qish_post to authenticated;
grant insert, update, delete on public.qish_notice to authenticated;
grant select, insert on public.qish_admin to authenticated;

-- 6) 实时推送：改完公告 / 日志，别人开着页面也能自己刷出来（失败不影响）
do $$
begin
  alter publication supabase_realtime add table public.qish_post;
exception
  when duplicate_object then null;
  when undefined_object then null;
  when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.qish_notice;
exception
  when duplicate_object then null;
  when undefined_object then null;
  when others then null;
end $$;

-- 7) 自检（应返回 0 行，不报错）
-- select * from public.qish_post order by date desc limit 3;
-- select * from public.qish_notice;
-- select public.qish_is_admin();
