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
- Poster contract (text and image posts): read `python3 scripts/posts_queue.py`. Each accepted row has:
  - `id`, `post_text` (Jake's final text; **may be an empty string for an image-only post**), `trend`, `media_note`, `error`, `decided_at`
  - `media`: list (max 4) of `{url, local_path, alt}`. `local_path` is an **absolute file path on the box** (`/workspace/x-replies/media/posts/<file>`), ready to upload; `url` is the same file on GitHub Pages; `alt` is alt text to set on the upload.
  - Publish `post_text` on @jakeryanirl with the media files attached in list order (one post, up to 4 images). Never publish a post that still contains a `[placeholder]`, or has empty `post_text` and no `media`. Then `posts_mark.py <id> pushed <url>`, or `posts_mark.py <id> error "<msg>"` (status `error` is not retried automatically; the app shows it in the queue with a Retry button).
  - If `media_note` is set and `media` is empty, the post still needs a screenshot from Jake; hold it back.
- Image posts: `public.x_posts.media` is a jsonb array of `{url, local_path, alt}` (migration `004_x_posts_media.sql`). Files live in `media/posts/` (served by GitHub Pages at `https://jyan366.github.io/x-replies/media/posts/<file>`). The app renders them like X: 1 image full width, 2 side by side, 3 as one big plus two small, 4 as a 2x2 grid, rounded corners; tap opens full size. Clients cannot change `media`. Ingest with `python3 scripts/posts_ingest.py <json> <batch> [--front]`; `--front` puts the new rows before all existing ones in the Swipe deck. **Media generation default: Takumi** (decision by Jake, Dec 10 2026). Every media post image (carousels 1080x1350, charts 1080x1080, bingo, terminal cards, memes) is rendered from a JSON spec by `python3 media-gen/make.py <spec.json|specs dir> [-o media/posts]` with no flags; it uses the Takumi HTML/CSS renderer in `media-gen/takumi/` (cream/Space Grotesk/Inter look, no browser; `npm install` runs automatically on first use). Specs for the queue live in `media-gen/specs/`, meme blanks are the real imgflip templates in `media-gen/templates/` (no AI-generated images), and `media-gen/regen_queue.py` re-renders queued rows and rewrites their `media` jsonb. See `media-gen/README.md`. The old PIL generators (`gen_all.py`, `gen_batch2.py`, `slides.py`, `memes*.py`, `lib.py`) are deprecated and only kept for history; the originals of the replaced images stay in `media/posts/` (names without the `tk-` prefix).
- Posts > All has a **Grid / List** toggle (`#pViewToggle`, choice kept in `localStorage` key `xr-posts-all-view`). List is the table; Grid renders the same profile-preview cards as Queue (`postCard()` in `posts.js`), still filtered by the search box and status buttons. Batch 2 of media posts (`2026-12-10-media2`, originally made with the deprecated PIL generators `media-gen/gen_batch2.py`, `media-gen/memes2.py`; re-rendered in Takumi, contact sheets `previews/takumi_regen_sheet*.jpg`) was ingested with `--front`.
- Skip for now: `x_posts.skipped_at` (timestamptz, clients may update it). The Swipe deck orders pending posts by `skipped_at` nulls first, then `created_at`. Skip (button, `S` / `Arrow Down`, or swipe up on the post preview) sets `skipped_at=now()` and leaves status `pending`, so the card goes behind everything else, also after a reload; Undo restores the previous value. Reject is unchanged (swipe left / `Arrow Left`, optional reason).
- Tests: `node tests/posts.js [baseUrl]` `node tests/images_skip.js [baseUrl]` (throwaway rows, cleaned up; images and skip) and `node tests/analytics.js [baseUrl]` (analytics tab and metrics_refresh.py).

## Analytics tab
Third top-level tab (`#analytics`). Read-only cards: replies and posts pushed today (America/New_York) against fixed targets of 100 replies and 10 posts a day, a last-14-days bar chart with a dashed target line, results of pushed items (impressions, likes, replies, reposts, bookmarks: totals and average per item, only over items that have been measured), top 10 replies and top 10 posts by impressions linking to the posted URL, acceptance rates (accepted+pushed vs rejected) with the top reject reasons, and @jakeryanirl followers over time. No data means an empty state, never made-up numbers.

Data: `x_replies.pushed_at` / `x_posts.pushed_at` for volume; metric columns `my_impressions, my_likes, my_replies, my_reposts, my_bookmarks, my_metrics_at` on both tables (prefixed `my_` because `x_replies.views/likes/replies` already hold the stats of the *original* post we replied to); table `x_account_snapshots(taken_at, followers, following, tweet_count)`. Clients can only read them (migration 005); only the service role writes.

### Refreshing the numbers (`scripts/metrics_refresh.py`)
There is no X API credential on the box, so the working route is the X MCP tools (route A). Run it in the 30 minute poster routine after pushing:

1. `python3 scripts/metrics_refresh.py --list` prints `{"n":N,"chunks":[[id,...],...]}`: tweet ids (taken from `pushed_reply_url` / `posted_url`) of everything pushed in the last 7 days, at most 100 ids per chunk (`--days N` to change the window).
2. For each chunk call the X MCP tool `get_posts_by_ids` with `ids` = the chunk and `post.fields` = `["public_metrics","non_public_metrics","created_at"]` (impression_count comes back inside public_metrics), and save each result to a file. Call `get_users_by_username` (`jakeryanirl`, `user.fields` `["public_metrics"]`) and save it too.
3. `python3 scripts/metrics_refresh.py --from-json chunk1.json [chunk2.json ...] --account me.json`

The script accepts raw MCP/API output (extra text before/after the JSON is ignored), writes only the metrics X actually returned, never zero-fills, and inserts one `x_account_snapshots` row when `--account` is given. `--dry-run` shows what it would write. Route B, `python3 scripts/metrics_refresh.py --fetch`, calls the X API v2 directly but needs `X_BEARER_TOKEN` (env) or `.secrets/x_bearer`; it is untested because the box has no token.

