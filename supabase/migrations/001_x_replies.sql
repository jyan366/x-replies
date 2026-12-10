-- X Replies: private triage table for Jake's X replies.
-- Lives in the shared bodegadrop Supabase project (free plan was at its 2 active project limit).
create table if not exists public.x_replies_admins(
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);
alter table public.x_replies_admins enable row level security;
revoke all on public.x_replies_admins from anon, authenticated;

create or replace function public.x_replies_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.x_replies_admins where user_id = auth.uid())
$$;
revoke all on function public.x_replies_is_admin() from public;
grant execute on function public.x_replies_is_admin() to authenticated;

create table if not exists public.x_replies(
  id uuid primary key default gen_random_uuid(),
  post_id text not null unique,
  post_url text,
  author_name text,
  author_handle text,
  author_avatar_url text,
  posted_at timestamptz,
  category text check (category in ('build','target')),
  post_type text,
  gist text,
  post_text text,
  media_note text,
  views int,
  likes int,
  replies int,
  suggested_reply text,
  reply_text text,
  status text not null default 'pending' check (status in ('pending','accepted','pushed','rejected')),
  decided_at timestamptz,
  pushed_at timestamptz,
  pushed_reply_url text,
  push_error text,
  batch text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists x_replies_status_idx on public.x_replies(status, posted_at desc);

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
    if new.status = 'pushed' and new.pushed_at is null then new.pushed_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists x_replies_touch on public.x_replies;
create trigger x_replies_touch before insert or update on public.x_replies
  for each row execute function public.x_replies_touch();

alter table public.x_replies enable row level security;
revoke all on public.x_replies from anon, authenticated;
grant select on public.x_replies to authenticated;
grant update (reply_text, status) on public.x_replies to authenticated;
drop policy if exists x_replies_admin_select on public.x_replies;
drop policy if exists x_replies_admin_update on public.x_replies;
create policy x_replies_admin_select on public.x_replies for select to authenticated using (public.x_replies_is_admin());
create policy x_replies_admin_update on public.x_replies for update to authenticated
  using (public.x_replies_is_admin()) with check (public.x_replies_is_admin());
