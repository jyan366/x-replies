"""Tiny PostgREST helper using the service_role key from ../.secrets (never commit it)."""
import json,os,time,urllib.request,urllib.parse
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','.secrets')
_r=lambda n:open(os.path.join(D,n)).read().strip()
BASE=f"https://{_r('project_ref')}.supabase.co/rest/v1/"
URL=BASE+"x_replies"
KEY=_r('service_role')
def call(method,query='',body=None,prefer='return=representation',table='x_replies'):
    h={'apikey':KEY,'Authorization':'Bearer '+KEY,'Content-Type':'application/json','Prefer':prefer,'User-Agent':'xr'}
    data=json.dumps(body).encode() if body is not None else None
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(BASE+table+('?'+query if query else ''),data,h,method=method)) as r:
                t=r.read().decode();return json.loads(t) if t else None
        except urllib.error.HTTPError as e:
            if e.code in (502,503,504) and i<5:time.sleep(3*(i+1));continue
            raise SystemExit(f'HTTP {e.code}: {e.read().decode()[:1000]}')
def id_filter(x):
    """Accept the row uuid or the X post_id."""
    import re
    return ('id=eq.' if re.fullmatch(r'[0-9a-f-]{36}',x) else 'post_id=eq.')+urllib.parse.quote(x)
