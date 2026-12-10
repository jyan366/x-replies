-- Analytics: public metrics of our own pushed replies/posts + account follower snapshots.
-- Written only by scripts/metrics_refresh.py (service role). Clients can read, never write.
-- (x_replies already has views/likes/replies for the ORIGINAL post we replied to, so ours are prefixed my_.)
alter table public.x_replies
  add column if not exists my_impressions integer, add column if not exists my_likes integer, add column if not exists my_replies integer,
  add column if not exists my_reposts integer, add column if not exists my_bookmarks integer, add column if not exists my_metrics_at timestamptz;
alter table public.x_posts
  add column if not exists my_impressions integer, add column if not exists my_likes integer, add column if not exists my_replies integer,
  add column if not exists my_reposts integer, add column if not exists my_bookmarks integer, add column if not exists my_metrics_at timestamptz;

create table if not exists public.x_account_snapshots(
  id uuid primary key default gen_random_uuid(),
  taken_at timestamptz not null default now(),
  followers integer not null,
  following integer,
  tweet_count integer
);
create index if not exists x_account_snapshots_taken_idx on public.x_account_snapshots(taken_at);
alter table public.x_account_snapshots enable row level security;
revoke all on public.x_account_snapshots from anon, authenticated;
grant select on public.x_account_snapshots to authenticated;
drop policy if exists x_account_snapshots_admin_select on public.x_account_snapshots;
create policy x_account_snapshots_admin_select on public.x_account_snapshots for select to authenticated using (public.x_replies_is_admin());
