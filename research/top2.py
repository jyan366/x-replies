import sys,json
for f in sys.argv[1:]:
    t=open(f).read();i=t.find('{"data"')
    if i<0: print(f[-10:],t[:150].replace('\n',' '));continue
    d,_=json.JSONDecoder().raw_decode(t[i:])
    print('==',f[-12:],len(d['data']))
    for p in sorted(d['data'],key=lambda p:-p['public_metrics']['like_count'])[:6]:
        m=p['public_metrics'];print(m['like_count'],m['impression_count'],p['created_at'][5:16],p['id'],'|',p['text'][:260].replace('\n',' / '))
