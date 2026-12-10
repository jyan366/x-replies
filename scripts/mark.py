#!/usr/bin/env python3
"""Record the outcome of posting one reply.
  python3 scripts/mark.py <id|post_id> pushed <reply_url>   -> status pushed, pushed_at now, pushed_reply_url, clears push_error
  python3 scripts/mark.py <id|post_id> error  <message>     -> push_error set, status stays accepted"""
import sys,json,datetime,_sb
if len(sys.argv)<4 or sys.argv[2] not in('pushed','error'):raise SystemExit(__doc__)
rid,what,arg=sys.argv[1],sys.argv[2],' '.join(sys.argv[3:])
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
body={'status':'pushed','pushed_at':now,'pushed_reply_url':arg,'push_error':None} if what=='pushed' else {'push_error':arg[:2000]}
rows=_sb.call('PATCH',_sb.id_filter(rid)+'&select=id,post_id,status,pushed_reply_url,push_error',body)
if not rows:raise SystemExit('no row matched '+rid)
print(json.dumps(rows[0]))
