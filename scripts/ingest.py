#!/usr/bin/env python3
"""Upsert posts from a JSON list as pending.
  python3 scripts/ingest.py <file.json> <batch>
New post_ids are inserted as pending (reply_text = suggested_reply).
Existing rows still pending get refreshed content/stats; if Jake has not edited the reply, reply_text follows the new suggestion.
Rows already accepted/pushed/rejected are left untouched (only stats are refreshed).
The optional `media` list ([{type: photo|video|animated_gif, url, preview_url, width, height}]) is stored on new rows and refreshed on
existing rows whenever the file has a non-empty media list; a missing/empty media never wipes stored media.
Status, reply_text of decided rows and decided_at are never changed by ingest."""
import sys,json,_sb
if len(sys.argv)<3:raise SystemExit(__doc__)
items=json.load(open(sys.argv[1]));batch=sys.argv[2]
F=['post_id','post_url','author_name','author_handle','author_avatar_url','posted_at','category','post_type','gist','post_text','media_note','views','likes','replies','suggested_reply']
OPT=['media']  # stored only when the input file provides them
ex={r['post_id']:r for r in _sb.call('GET','select=id,post_id,status,suggested_reply,reply_text,author_avatar_url')}
new=[];upd=skip=0
for it in items:
    row={k:it.get(k) for k in F if k in it or k=='post_id'}
    for k in OPT:
        if it.get(k):row[k]=it[k]
    pid=str(row['post_id'])
    row['post_id']=pid
    if pid not in ex:
        row.update(batch=batch,status='pending',reply_text=row['suggested_reply'])
        new.append(row);continue
    e=ex[pid]
    if e['status']=='pending':
        b={k:v for k,v in row.items() if k!='post_id'}
        if e['reply_text'] in (None,'',e['suggested_reply']):b['reply_text']=row['suggested_reply']
        _sb.call('PATCH','id=eq.'+e['id'],b,'return=minimal');upd+=1
    else:
        b={k:row[k] for k in('views','likes','replies') if k in row}
        if 'media' in row:b['media']=row['media']
        if not e.get('author_avatar_url') and it.get('author_avatar_url'):b['author_avatar_url']=it['author_avatar_url']
        _sb.call('PATCH','id=eq.'+e['id'],b,'return=minimal');skip+=1
for i in range(0,len(new),100):_sb.call('POST','',new[i:i+100],'return=minimal')
print(json.dumps({'inserted':len(new),'refreshed_pending':upd,'kept_decided':skip,'total_in_file':len(items)}))
