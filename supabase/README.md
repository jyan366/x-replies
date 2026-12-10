# Supabase
Runs in the shared `bodegadrop` project (see STATUS.md for why). Apply with `python3 scripts/sql.py supabase/migrations/001_x_replies.sql` (needs SUPABASE_ACCESS_TOKEN and `.secrets/project_ref`).
Allowlist a user: `insert into public.x_replies_admins(user_id,note) values('<auth user id>','who');`
