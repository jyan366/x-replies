"""Run SQL on the project via the Supabase Management API. Usage: python3 scripts/sql.py file.sql  (or SQL on stdin)"""
import json,os,sys,urllib.request
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','.secrets')
ref=open(os.path.join(D,'project_ref')).read().strip()
sql=open(sys.argv[1]).read() if len(sys.argv)>1 else sys.stdin.read()
r=urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref}/database/query',json.dumps({'query':sql}).encode(),{'Authorization':'Bearer '+os.environ['SUPABASE_ACCESS_TOKEN'],'Content-Type':'application/json','User-Agent':'xr'})
import time
for i in range(8):
  try:print(urllib.request.urlopen(r).read().decode());break
  except urllib.error.HTTPError as e:
    if e.code in (502,503,504,429) and i<7:time.sleep(5*(i+1));continue
    print(e.code,e.read().decode()[:2000]);sys.exit(1)
