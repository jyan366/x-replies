#!/usr/bin/env python3
"""Print accepted (not yet posted) own-profile posts as JSON, oldest decision first.
post_text is what Jake approved (his edit, falling back to the original draft in `text`); it may be '' for an image-only post.
media is a list of {url, local_path, alt}; local_path is ABSOLUTE (a file on this box, ready to upload) and url is the public GitHub Pages copy.
Usage: python3 scripts/posts_queue.py"""
import json,os,_sb
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
rows=_sb.call('GET','select=id,text,post_text,trend,media_note,media,decided_at,error&status=eq.accepted&order=decided_at.asc.nullslast',table='x_posts')
for r in rows:
    r['post_text']=(r.get('post_text') or '').strip() or (r.get('text') or '').strip()
    out=[]
    for m in (r.get('media') or [])[:4]:
        lp=m.get('local_path') or ''
        out.append({'url':m.get('url'),'local_path':lp if os.path.isabs(lp) else os.path.join(ROOT,lp),'alt':m.get('alt') or ''})
    r['media']=out
print(json.dumps(rows,indent=1,ensure_ascii=False))
