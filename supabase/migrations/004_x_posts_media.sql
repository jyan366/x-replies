-- Image posts: array of {url, local_path, alt}. url = GitHub Pages URL (preview in the app), local_path = repo-relative path (the poster resolves it to an absolute file path to upload).
alter table public.x_posts add column if not exists media jsonb not null default '[]'::jsonb;

-- Skip for now: moves a pending card to the back of the pile without rejecting it. Deck order: skipped_at nulls first, then created_at.
alter table public.x_posts add column if not exists skipped_at timestamptz;
grant update (post_text, status, reject_reason, skipped_at) on public.x_posts to authenticated;
