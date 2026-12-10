# X Replies

Private triage app for X replies: swipe through candidate posts, edit the suggested reply, accept or reject. Accepted replies go to a queue that a posting job picks up every 30 minutes.

- App: plain HTML/CSS/JS at the repo root (`index.html`, `style.css`, `app.js`), supabase-js vendored in `vendor/`.
- Hosting: GitHub Pages from `main`.
- Backend: Supabase table `public.x_replies` (`supabase/migrations/001_x_replies.sql`). RLS lets only user ids in `x_replies_admins` read or update rows; anon and other users get nothing. Clients can only change `reply_text` and `status`.
- Sign-in: email one-time code (magic link in the same email as a fallback). No new accounts can be created from this app.
- Scripts (need `.secrets/`, never committed): `scripts/queue.py`, `scripts/mark.py`, `scripts/ingest.py`, `scripts/sql.py`.

Statuses: `pending` -> `accepted` (queued) -> `pushed`, or `rejected`.

## Posts tab
Top-level tabs: **Replies** and **Posts**. Posts are Jake's own post drafts riding viral trends, previewed as an X post card with his avatar, name, handle and verified badge (profile info in `config.js` `XR_CONFIG.ME`, from the X API users/me). Same swipe / queue / all flow; tap the post text to edit; skipping opens an optional "Reason?" box (also on Replies, saved to `reject_reason`).

- Table `public.x_posts` (`supabase/migrations/003_x_posts.sql`): id, created_at, text (suggested draft), post_text (Jake's editable final), trend, trend_source_url, why, media_note, status (pending/accepted/pushed/rejected/error), reject_reason, posted_url, error, batch, decided_at, pushed_at, updated_at. Clients can only change `post_text`, `status`, `reject_reason`.
- `scripts/posts_ingest.py <json> <batch>` adds pending drafts; `scripts/posts_queue.py` prints accepted posts (use `post_text`); `scripts/posts_mark.py <id> pushed <url>` or `<id> error "<msg>"`.
- Poster contract: read `posts_queue.py`, publish `post_text` on @jakeryanirl (attach the media in `media_note` if any, never publish a post that still contains a `[placeholder]`), then call `posts_mark.py`. An error sets status `error` (not retried automatically; the app shows it in the queue with a Retry button).
- Tests: `node tests/posts.js [baseUrl]` (throwaway rows, cleaned up).
