#!/usr/bin/env python3
"""Insert post drafts from a JSON list as pending.
  python3 scripts/posts_ingest.py <file.json> <batch>
Each item: {text, trend, trend_source_url, why, media_note (optional/null)}.
Rows keep the file order (created_at is staggered by 1 ms each; the app shows pending drafts oldest first).
Drafts whose exact `text` already exists are skipped (so re-running is safe); nothing existing is ever modified."""
import sys,json,datetime,_sb
if len(sys.argv)<3:raise SystemExit(__doc__)
items=json.load(open(sys.argv[1]));batch=sys.argv[2]
F=['text','trend','trend_source_url','why','media_note']
ex={r['text'] for r in _sb.call('GET','select=text',table='x_posts')}
new=[]
T0=datetime.datetime.now(datetime.timezone.utc)
for it in items:
    if not it.get('text') or it['text'] in ex:continue
    row={k:(it.get(k) or None) for k in F};row.update(batch=batch,status='pending',created_at=(T0+datetime.timedelta(milliseconds=len(new))).isoformat());new.append(row);ex.add(it['text'])
for i in range(0,len(new),100):_sb.call('POST','',new[i:i+100],'return=minimal',table='x_posts')
print(json.dumps({'inserted':len(new),'skipped_existing':len(items)-len(new),'total_in_file':len(items)}))
