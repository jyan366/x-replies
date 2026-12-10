-- Media previews: array of {type: photo|video|animated_gif, url, preview_url, width, height, source?: quoted|link}
alter table public.x_replies add column if not exists media jsonb not null default '[]'::jsonb;
