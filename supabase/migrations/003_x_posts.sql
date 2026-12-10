-- X Posts: Jake's own post drafts (viral-trend ideas) triaged in the same app as replies.
-- Same conventions as x_replies: only allowlisted admins can read; they can only change post_text, status and reject_reason.
create table if not exists public.x_posts(
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  text text not null,                 -- suggested draft
  post_text text,                     -- Jake's editable final (defaults to text)
  trend text,                         -- short label of the trend it rides
  trend_source_url text,              -- the viral post (or trend page) it rides
  why text,                           -- one line: why this trend, with the real engagement
  media_note text,                    -- what screenshot/media the post needs, and any [placeholder] to fill, or null
  status text not null default 'pending' check (status in ('pending','accepted','pushed','rejected','error')),
  reject_reason text,
  posted_url text,
  error text,
  batch text,
  decided_at timestamptz,
  pushed_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists x_posts_status_idx on public.x_posts(status, created_at);

create or replace function public.x_posts_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.post_text is null then new.post_text := new.text; end if;
  elsif new.status is distinct from old.status then
    if new.status in ('accepted','rejected') then new.decided_at := now();
    elsif new.status = 'pending' then new.decided_at := null; new.error := null;
    end if;
    if new.status <> 'rejected' then new.reject_reason := null; end if;
    if new.status = 'pushed' and new.pushed_at is null then new.pushed_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists x_posts_touch on public.x_posts;
create trigger x_posts_touch before insert or update on public.x_posts
  for each row execute function public.x_posts_touch();

alter table public.x_posts enable row level security;
revoke all on public.x_posts from anon, authenticated;
grant select on public.x_posts to authenticated;
grant update (post_text, status, reject_reason) on public.x_posts to authenticated;
drop policy if exists x_posts_admin_select on public.x_posts;
drop policy if exists x_posts_admin_update on public.x_posts;
create policy x_posts_admin_select on public.x_posts for select to authenticated using (public.x_replies_is_admin());
create policy x_posts_admin_update on public.x_posts for update to authenticated
  using (public.x_replies_is_admin()) with check (public.x_replies_is_admin());

-- Replies: optional reason when Jake skips a reply
alter table public.x_replies add column if not exists reject_reason text;
grant update (reply_text, status, reject_reason) on public.x_replies to authenticated;
-- (x_replies_touch is unchanged; clear the reason when a reply goes back to pending)
create or replace function public.x_replies_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.reply_text is null then new.reply_text := new.suggested_reply; end if;
  elsif new.status is distinct from old.status then
    if new.status in ('accepted','rejected') then new.decided_at := now();
    elsif new.status = 'pending' then new.decided_at := null; new.push_error := null;
    end if;
    if new.status <> 'rejected' then new.reject_reason := null; end if;
    if new.status = 'pushed' and new.pushed_at is null then new.pushed_at := now(); end if;
  end if;
  return new;
end $$;
