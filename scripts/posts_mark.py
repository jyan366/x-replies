#!/usr/bin/env python3
"""Record the outcome of publishing one own-profile post (table x_posts).
  python3 scripts/posts_mark.py <id> pushed <post_url>   -> status pushed, pushed_at now, posted_url set, error cleared
  python3 scripts/posts_mark.py <id> error  <message>    -> status error, error set (not retried automatically; Jake can re-queue it in the app)"""
import sys,json,datetime,_sb
if len(sys.argv)<4 or sys.argv[2] not in('pushed','error'):raise SystemExit(__doc__)
rid,what,arg=sys.argv[1],sys.argv[2],' '.join(sys.argv[3:])
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
body={'status':'pushed','pushed_at':now,'posted_url':arg,'error':None} if what=='pushed' else {'status':'error','error':arg[:2000]}
rows=_sb.call('PATCH','id=eq.'+rid+'&select=id,status,posted_url,error',body,table='x_posts')
if not rows:raise SystemExit('no row matched '+rid)
print(json.dumps(rows[0]))
