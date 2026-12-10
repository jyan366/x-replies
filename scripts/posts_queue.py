#!/usr/bin/env python3
"""Print accepted (not yet posted) own-profile posts as JSON, oldest decision first.
post_text is what Jake approved (his edit, falling back to the original draft in `text`).
Usage: python3 scripts/posts_queue.py"""
import json,_sb
rows=_sb.call('GET','select=id,text,post_text,trend,media_note,decided_at,error&status=eq.accepted&order=decided_at.asc.nullslast',table='x_posts')
for r in rows:r['post_text']=(r.get('post_text') or '').strip() or r['text']
print(json.dumps(rows,indent=1,ensure_ascii=False))
