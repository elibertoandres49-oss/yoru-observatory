-- ============================================================================
-- QISHの窝 · v13 聊天：楼层回复
-- 给 qish_chat 加三列，存「回复谁 + 被回复的那句话的快照」。
-- 快照是为了对方撤回后引用还看得见。
-- 在 Supabase → SQL Editor 里整段跑一次；重复跑安全（if not exists）。
-- 不跑也能用：前端会自动降级成「只发普通消息」。
-- ============================================================================

alter table public.qish_chat add column if not exists reply_to   bigint;
alter table public.qish_chat add column if not exists reply_nick text;
alter table public.qish_chat add column if not exists reply_text text;

-- 只让引用字段跟着正文一起被看/写，不需要额外策略：
-- 现有 qish_chat 的 select / insert 策略已经覆盖整行。
-- 顺带给按时间拉的查询加个索引（消息多了也不慢）。
create index if not exists qish_chat_created_at_idx on public.qish_chat (created_at);

-- 检查：应该看到 reply_to / reply_nick / reply_text 三列
-- select column_name, data_type from information_schema.columns
--  where table_schema = 'public' and table_name = 'qish_chat' order by ordinal_position;
