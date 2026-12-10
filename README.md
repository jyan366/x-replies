# X Replies

Private triage app for X replies: swipe through candidate posts, edit the suggested reply, accept or reject. Accepted replies go to a queue that a posting job picks up every 30 minutes.

- App: plain HTML/CSS/JS at the repo root (`index.html`, `style.css`, `app.js`), supabase-js vendored in `vendor/`.
- Hosting: GitHub Pages from `main`.
- Backend: Supabase table `public.x_replies` (`supabase/migrations/001_x_replies.sql`). RLS lets only user ids in `x_replies_admins` read or update rows; anon and other users get nothing. Clients can only change `reply_text` and `status`.
- Sign-in: email one-time code (magic link in the same email as a fallback). No new accounts can be created from this app.
- Scripts (need `.secrets/`, never committed): `scripts/queue.py`, `scripts/mark.py`, `scripts/ingest.py`, `scripts/sql.py`.

Statuses: `pending` -> `accepted` (queued) -> `pushed`, or `rejected`.
