#!/usr/bin/env python3
"""Insert post drafts from a JSON list as pending.
  python3 scripts/posts_ingest.py <file.json> <batch> [--front]
Each item: {text, trend, trend_source_url, why, media_note (optional/null), media (optional list of {url, local_path, alt})}.
`text` may be '' for an image-only post (media required then).
Rows keep the file order (created_at is staggered by 1 ms each; the app shows pending drafts oldest first).
--front puts the new rows BEFORE every existing row (created_at just earlier than the oldest row), so they show first in the Swipe deck.
Drafts already present (same text and same first image) are skipped, so re-running is safe; nothing existing is ever modified."""
import sys,json,datetime,_sb
args=[a for a in sys.argv[1:] if not a.startswith('--')];front='--front' in sys.argv
if len(args)<2:raise SystemExit(__doc__)
items=json.load(open(args[0]));batch=args[1]
F=['text','trend','trend_source_url','why','media_note','audience','broad_alt']
key=lambda t,m:(t or '')+'|'+((m or [{}])[0].get('local_path') or (m or [{}])[0].get('url') or '')
old=_sb.call('GET','select=text,media,created_at',table='x_posts')
ex={key(r['text'],r.get('media')) for r in old}
new=[]
for it in items:
    m=it.get('media') or []
    if not (it.get('text') or m) or key(it.get('text'),m) in ex:continue
    row={k:(it.get(k) or None) for k in F};row['text']=it.get('text') or ''
    for x in m:
        assert x.get('url') and x.get('local_path'),'media needs url and local_path'
    row['media']=m;row.update(batch=batch,status='pending');new.append(row);ex.add(key(it.get('text'),m))
if front and old:
    t0=min(datetime.datetime.fromisoformat(r['created_at'].replace('Z','+00:00')) for r in old)-datetime.timedelta(milliseconds=len(new)+5)
else:
    t0=datetime.datetime.now(datetime.timezone.utc)
for i,row in enumerate(new):row['created_at']=(t0+datetime.timedelta(milliseconds=i)).isoformat()
for i in range(0,len(new),100):_sb.call('POST','',new[i:i+100],'return=minimal',table='x_posts')
print(json.dumps({'inserted':len(new),'skipped_existing':len(items)-len(new),'total_in_file':len(items),'front':front}))
