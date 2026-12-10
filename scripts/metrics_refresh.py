#!/usr/bin/env python3
"""Refresh engagement metrics of our own pushed replies/posts and snapshot the account's follower count.

There is NO X API credential on the box that this script can use by itself, so there are two ways to feed it:

A) Routine / MCP way (works today, no credential in this script). Three steps:
     1. python3 scripts/metrics_refresh.py --list             -> JSON {"chunks":[[id,...<=100],...], "n":N}  (pushed in the last 7 days)
     2. For every chunk call the X MCP tool get_posts_by_ids {ids:[...], post.fields:["public_metrics","non_public_metrics","created_at"]}
        and save each result to a file (CallDynamicTool write_to_file=true is fine, trailing "X reads left" text is ignored);
        call get_users_me (or get_users_by_username jakeryanirl) with user.fields ["public_metrics"] and save it as the account file.
     3. python3 scripts/metrics_refresh.py --from-json chunk1.json [chunk2.json ...] --account me.json
B) Direct API way (only if you set X_BEARER_TOKEN in the environment, or put it in .secrets/x_bearer):
     python3 scripts/metrics_refresh.py --fetch
   (not usable on this box today: no token is stored here.)

Input formats accepted by --from-json: an X API v2 payload {"data":[{id,public_metrics:{impression_count,like_count,reply_count,repost_count (or retweet_count),quote_count,bookmark_count},non_public_metrics?}]},
a bare list of those post objects, or simple rows {id, impressions, likes, replies, reposts, bookmarks}. Several JSON values / extra text in one file are fine.
Account file: X user payload {"data":{"public_metrics":{followers_count,following_count,tweet_count}}} or {followers, following, tweet_count}.

What it writes (service role): x_replies / x_posts my_impressions, my_likes, my_replies, my_reposts, my_bookmarks, my_metrics_at for the pushed rows it got numbers for
(reposts = retweet_count + quote_count; impressions prefer non_public_metrics.impression_count, else public_metrics.impression_count; a metric the API did not return stays untouched),
and one row in x_account_snapshots when account data was supplied. Nothing is ever invented: ids X did not return are left alone.
Flags: --days N (default 7), --dry-run, --list, --from-json, --account FILE, --fetch."""
import sys,re,json,os,datetime,urllib.request,urllib.parse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import _sb
args=sys.argv[1:]
def flag(n):return n in args
def opt(n,d=None):
    return args[args.index(n)+1] if n in args and args.index(n)+1<len(args) else d
def multi(n):
    out=[];i=args.index(n)+1 if n in args else len(args)
    while i<len(args) and not args[i].startswith('--'):out.append(args[i]);i+=1
    return out
DAYS=int(opt('--days','7'));DRY=flag('--dry-run')
ID=re.compile(r'status/(\d+)')
def tid(url):
    m=ID.search(url or '');return m.group(1) if m else None
def pushed(days=DAYS):
    since=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=days)).isoformat()
    q=lambda col:'select=id,pushed_at,'+col+'&status=eq.pushed&pushed_at=gte.'+urllib.parse.quote(since)
    out=[]
    for table,col in (('x_replies','pushed_reply_url'),('x_posts','posted_url')):
        for r in _sb.call('GET',q(col),table=table):
            t=tid(r.get(col))
            if t:out.append({'table':table,'row':r['id'],'tweet':t,'pushed_at':r['pushed_at']})
    return out
def objs(path):
    """all JSON values found in a file (tolerates leading/trailing text)"""
    s=open(path).read();dec=json.JSONDecoder();i=0;out=[]
    while i<len(s):
        if s[i] in '{[':
            try:v,j=dec.raw_decode(s,i);out.append(v);i=j;continue
            except ValueError:pass
        i+=1
    return out
def posts_in(v):
    if isinstance(v,list):
        for x in v:yield from posts_in(x)
    elif isinstance(v,dict):
        if 'id' in v and any(k in v for k in ('public_metrics','non_public_metrics','organic_metrics','impressions','likes')):yield v
        else:
            for k in ('data','posts','tweets','result'):
                if k in v:yield from posts_in(v[k])
def norm(p):
    pm=p.get('public_metrics') or {};np_=p.get('non_public_metrics') or {};om=p.get('organic_metrics') or {}
    g=lambda *c:next((d[k] for d in c for k in [kk for kk in d] if False),None)
    def first(*pairs):
        for d,k in pairs:
            if isinstance(d.get(k),int):return d[k]
        return None
    m={'my_impressions':first((np_,'impression_count'),(om,'impression_count'),(pm,'impression_count'),(p,'impressions')),
       'my_likes':first((pm,'like_count'),(p,'likes')),'my_replies':first((pm,'reply_count'),(p,'replies')),
       'my_bookmarks':first((pm,'bookmark_count'),(p,'bookmarks'))}
    rt=first((pm,'repost_count'),(pm,'retweet_count'),(p,'reposts'));qt=first((pm,'quote_count'))
    m['my_reposts']=None if rt is None and qt is None else (rt or 0)+(qt or 0)
    return str(p['id']),{k:v for k,v in m.items() if v is not None}
def account(path):
    for v in objs(path):
        d=v.get('data',v) if isinstance(v,dict) else None
        if isinstance(d,dict):
            pm=d.get('public_metrics',d)
            f=pm.get('followers_count',pm.get('followers'))
            if isinstance(f,int):return {'followers':f,'following':pm.get('following_count',pm.get('following')),'tweet_count':pm.get('tweet_count',pm.get('tweet_count'))}
    return None
def fetch_direct():
    tok=os.environ.get('X_BEARER_TOKEN') or (open(os.path.join(_sb.D,'x_bearer')).read().strip() if os.path.exists(os.path.join(_sb.D,'x_bearer')) else None)
    if not tok:raise SystemExit('no X_BEARER_TOKEN and no .secrets/x_bearer: use the --list / --from-json way (see --help text at the top of this file)')
    items=pushed();h={'Authorization':'Bearer '+tok,'User-Agent':'xr'}
    get=lambda u:json.loads(urllib.request.urlopen(urllib.request.Request(u,headers=h)).read().decode())
    got=[];ids=sorted({i['tweet'] for i in items})
    for k in range(0,len(ids),100):
        got.append(get('https://api.x.com/2/tweets?ids='+','.join(ids[k:k+100])+'&tweet.fields=public_metrics,non_public_metrics,created_at'))
    me=get('https://api.x.com/2/users/by/username/jakeryanirl?user.fields=public_metrics')
    return got,me
def main():
    if flag('--list'):
        items=pushed();ids=sorted({i['tweet'] for i in items},key=int)
        print(json.dumps({'n':len(ids),'days':DAYS,'chunks':[ids[k:k+100] for k in range(0,len(ids),100)],'fields':'public_metrics,non_public_metrics,created_at'}));return
    if flag('--fetch'):payloads,acc_v=fetch_direct();accts=[acc_v];srcs=payloads
    else:
        files=multi('--from-json')
        if not files and not opt('--account'):raise SystemExit(__doc__)
        srcs=[v for f in files for v in objs(f)];accts=None
    metrics={}
    for v in srcs:
        for p in posts_in(v):
            k,m=norm(p)
            if m:metrics[k]=m
    items=pushed(36500) if flag('--all') else pushed()
    upd={'x_replies':0,'x_posts':0};now=datetime.datetime.now(datetime.timezone.utc).isoformat()
    for it in items:
        m=metrics.get(it['tweet'])
        if not m:continue
        upd[it['table']]+=1
        if not DRY:_sb.call('PATCH','id=eq.'+it['row'],{**m,'my_metrics_at':now},'return=minimal',table=it['table'])
    snap=None
    af=opt('--account')
    if af:snap=account(af)
    elif accts:
        for a in accts:
            snap=snap or account_from_obj(a)
    if snap and not DRY:_sb.call('POST','',snap,'return=minimal',table='x_account_snapshots')
    print(json.dumps({'tweets_with_numbers':len(metrics),'updated':upd,'pushed_in_window':len(items),'missing_from_input':sum(1 for i in items if i['tweet'] not in metrics),'account_snapshot':snap,'dry_run':DRY}))
def account_from_obj(v):
    d=v.get('data',v);pm=d.get('public_metrics',d)
    return {'followers':pm['followers_count'],'following':pm.get('following_count'),'tweet_count':pm.get('tweet_count')} if isinstance(pm.get('followers_count'),int) else None
if __name__=="__main__":main()
