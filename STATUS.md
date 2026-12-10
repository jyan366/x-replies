# X Replies status

LIVE 2026-12-10 ~09:30 EST
- App: https://jyan366.github.io/x-replies/ (GitHub Pages from `main`, repo https://github.com/jyan366/x-replies)
- Backend: Supabase project `bodegadrop` (ref zarehugqfppivqyivxsb, us-east-1). A new "x-replies" project could not be created: the free plan allows 2 active projects and dogshare-nyc + bodegadrop are both active (API error `free_project_limit`). Jake had offered the same-project option, and that project already hosts other side tables (petal_carts, kanban_cards, pltfrm_*). To move later: pause/upgrade, create the project, run `supabase/migrations/001_x_replies.sql`, update `.secrets/` + `config.js`, rerun `scripts/ingest.py`.
- Data: `public.x_replies`, 70 rows from deep_dive_2026-12-10.json (28 build, 42 target), all pending, batch `deep-dive-2026-12-10`.
- Access: RLS allows select/update only for user ids in `public.x_replies_admins` (checked by security-definer `x_replies_is_admin()`). Only Jake (jakery1999@gmail.com, user 005d03e4-...) is allowlisted. Clients may update only `reply_text` and `status`; no insert/delete. Anon and other users get 0 rows.
- Auth: email OTP. App calls signInWithOtp with shouldCreateUser=false, so it can never create accounts. Shared project auth config changed (BodegaDrop uses password auth, so unaffected): magic-link template now shows a 6-digit `{{ .Token }}` code plus a sign-in link, subject "{{ .Token }} is your X Replies sign-in code", mailer_otp_length 8 -> 6, rate_limit_email_sent 2 -> 30/h, allow list + https://jyan366.github.io/x-replies/**. Email goes via the project's existing Resend SMTP (sender "BodegaDrop" <no-reply@bodegadrop.nyc>, unchanged so BodegaDrop mail is untouched). Public sign-ups stay on at the project level because BodegaDrop needs them; the RLS allowlist is the gate.
- Trigger `x_replies_touch`: updated_at; reply_text defaults to suggested_reply on insert; decided_at set on accept/reject, cleared (with push_error) on back to pending; pushed_at set on pushed.

Posting job helpers (need SUPABASE service_role in .secrets, never committed)
- `python3 scripts/queue.py` -> JSON list of accepted rows (id, post_id, post_url, author_handle, reply_text, ...), oldest decision first
- `python3 scripts/mark.py <id|post_id> pushed <reply_url>` -> status pushed, pushed_at, pushed_reply_url, clears push_error
- `python3 scripts/mark.py <id|post_id> error "<message>"` -> push_error set, status stays accepted
- `python3 scripts/ingest.py <file.json> <batch>` -> inserts new posts as pending; refreshes still-pending rows (keeps Jake's edits); decided rows keep status/reply, only stats refresh

Tests (live GitHub Pages, Chromium, iPhone 14 + 1440x900): `node tests/e2e.js` -> 39/39 pass
- RLS: anon read/update/insert denied; non-allowlisted user reads 0, can't update or self-allowlist; allowlisted user reads 70, can't insert/delete or write push columns; admins table unreadable.
- UI: code sign-in, swipe right (edited reply saved, accepted), swipe left (rejected), undo (back on top, pending), Builds filter, queue shows/edit saves, edit persists after reload, All tab filter/search, detail sheet status change, Back to pending, desktop ←/→/U keys, queue Reject, non-allowlisted user sees "No access", no page scroll on phone or desktop.
- Tests never send email (OTP request intercepted; code from admin generateLink), use temp users that are deleted, and restore every row. After run: 70/70 pending, 0 edited, 0 test users.
- Scripts checked on a real row then reset: queue.py, mark.py error, mark.py pushed, ingest.py (idempotent, kept a decided row).
- Not tested: a real sign-in email to Jake's inbox (no email sent to him).
- Screens: shots/phone-0-signin.png ... phone-5-no-access.png, shots/desktop-1-swipe.png ... desktop-4-detail.png

MEDIA PREVIEWS 2026-12-10 ~10:20 EST
- Added `media jsonb` (default []) : array of {type photo|video|animated_gif, url, preview_url, width, height, source?: quoted|link, link?}. Backfilled from X API (3 batched get_posts_by_ids calls with media expansions). Only the media column was written.
- 41/70 rows have media: own photos/videos/GIF 53 items, 5 from quoted posts, 3 link-card images. 29 rows have no media on X.
- App: media on Swipe card (capped height, text scrolls above), small thumbs in Queue, detail sheet (media above text). Tap opens full-screen viewer; videos/GIFs play inline from mp4; prev/next for multiple.
- ingest.py stores `media` from input JSON (never wipes existing media when absent; never touches status/decisions).
- Fixed a CSS clash: media mode class "sheet" collided with the detail panel's .sheet (position:fixed).
