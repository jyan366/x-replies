import sys,json,re
for f in sys.argv[1:]:
    t=open(f).read()
    i=t.find('{"data"')
    if i<0: print(f,'no data');print(t[:300]);continue
    d,_=json.JSONDecoder().raw_decode(t[i:])
    us={u['id']:u['username'] for u in d.get('includes',{}).get('users',[])}
    rows=sorted(d['data'],key=lambda p:-p['public_metrics']['like_count'])
    print('==',f[-12:],len(rows))
    for p in rows[:12]:
        m=p['public_metrics'];print(m['like_count'],m['impression_count'],p['created_at'][5:16],'@'+us.get(p['author_id'],'?'),p['id'],'|',p['text'][:200].replace('\n',' / '))
