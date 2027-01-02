-- Wrap auth.uid() in scalar subqueries so Postgres can evaluate it once per statement.
-- This preserves the existing ownership rules while avoiding per-row auth function calls.
alter policy "Users add approved ad favorites"
on public.ad_favorites
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.ads a
    where a.id = ad_id and a.status = 'approved'
  )
);

alter policy "Users read their own ad favorites"
on public.ad_favorites
using (user_id = (select auth.uid()));

alter policy "Users remove their own ad favorites"
on public.ad_favorites
using (user_id = (select auth.uid()));
