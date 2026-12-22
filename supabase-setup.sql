-- مِداد: جدول حفظ التقدّم وقواعد الحماية
-- انسخ الملفّ كاملًا إلى Supabase > SQL Editor واضغط Run. إعادة تشغيله لا تمسح شيئًا.

create table if not exists public.midad_saves (
  user_id    uuid   primary key default auth.uid() references auth.users (id) on delete cascade,
  progress   jsonb  not null default '{}' check (octet_length(progress::text) <= 20000),
  player     jsonb  check (octet_length(player::text) <= 3000000),
  player_at  bigint not null default 0
);

-- كلّ لاعب يرى ويغيّر صفّه وحده
alter table public.midad_saves enable row level security;
drop policy if exists "midad_saves_own" on public.midad_saves;
create policy "midad_saves_own" on public.midad_saves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- لا وصول لمن لم يدخل بحسابه
revoke all on public.midad_saves from anon, authenticated;
grant select, insert, update on public.midad_saves to authenticated;
