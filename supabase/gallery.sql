-- ============================================================================
-- QISHの窝 · v14 云端相册（所有人可见）
-- 一条表 + 一个公开桶。传图要登录，看图不用登录。
-- 在 Supabase → SQL Editor 里整段跑一次；重复跑也安全。
-- ============================================================================

-- 1. 公开桶（public = true 时，拿到路径谁都能看图）
insert into storage.buckets (id, name, public)
values ('qish-gallery', 'qish-gallery', true)
on conflict (id) do update set public = true;

-- 2. 图片记录
create table if not exists public.qish_gallery (
  id         bigserial primary key,
  user_id    uuid references auth.users (id) on delete cascade,
  name       text,
  path       text not null,
  nick       text,
  width      int,
  height     int,
  created_at timestamptz not null default now()
);

create index if not exists qish_gallery_created_at_idx on public.qish_gallery (created_at desc);

alter table public.qish_gallery enable row level security;

-- 谁都能看
drop policy if exists qish_gallery_read on public.qish_gallery;
create policy qish_gallery_read on public.qish_gallery
  for select using (true);

-- 登录了才能写，写的时候 user_id 必须是自己
drop policy if exists qish_gallery_insert on public.qish_gallery;
create policy qish_gallery_insert on public.qish_gallery
  for insert to authenticated
  with check (auth.uid() = user_id);

-- 只能删自己传的
drop policy if exists qish_gallery_delete on public.qish_gallery;
create policy qish_gallery_delete on public.qish_gallery
  for delete to authenticated
  using (auth.uid() = user_id);

-- 3. 桶的策略：公开读；登录用户能往自己的目录（user_id/...）里传和删
drop policy if exists qish_gallery_obj_read on storage.objects;
create policy qish_gallery_obj_read on storage.objects
  for select using (bucket_id = 'qish-gallery');

drop policy if exists qish_gallery_obj_insert on storage.objects;
create policy qish_gallery_obj_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'qish-gallery' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists qish_gallery_obj_delete on storage.objects;
create policy qish_gallery_obj_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'qish-gallery' and (storage.foldername(name))[1] = auth.uid()::text);

-- 检查：返回 0 行就对了（表是空的，等着传第一张）
-- select id, name, path from public.qish_gallery order by created_at desc limit 5;
