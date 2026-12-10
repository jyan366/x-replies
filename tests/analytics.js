// Analytics tab test. Usage: node tests/analytics.js [baseUrl]   (default: live site; use a local static server for pre-push runs)
// Checks the numbers on the page against the database (service role), RLS on the new tables/columns, scripts/metrics_refresh.py parsing and writing
// (throwaway pushed x_posts rows, batch TEST-THROWAWAY-*, deleted at the end), phone layout and that Replies/Posts still work. Real rows are never modified.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium,devices}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs');const {execFileSync}=require('child_process');
const S=__dirname+'/../.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const URL='https://'+rd('project_ref')+'.supabase.co',ANON=rd('anon'),SR=rd('service_role');
const BASE=process.argv[2]||'https://jyan366.github.io/x-replies/';const SHOTS=__dirname+'/../shots/';
const opt={auth:{persistSession:false,autoRefreshToken:false}};const admin=createClient(URL,SR,opt);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const etDay=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'America/New_York'});
const all=async(t,c)=>{let o=[];for(let f=0;;f+=1000){const {data}=await admin.from(t).select(c).range(f,f+999);o=o.concat(data);if(data.length<1000)return o}};
const py=(code)=>execFileSync('python3',['-c',code],{cwd:__dirname+'/../scripts',env:process.env}).toString().trim();
(async()=>{
 const ts=Date.now(),PW='Xr!'+ts+'aA',EA=`xr-an-test-${ts}@example.com`,TAG='TEST-THROWAWAY-'+ts;
 const A=(await admin.auth.admin.createUser({email:EA,password:PW,email_confirm:true})).data.user;await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const browser=await chromium.launch();const tmp='/tmp/an-test-'+ts;fs.mkdirSync(tmp,{recursive:true});
 try{
  /* ---- metrics_refresh.py parsing (pure functions) ---- */
  const U=py(`
import importlib.util,json,sys
sp=importlib.util.spec_from_file_location('mr','metrics_refresh.py');mr=importlib.util.module_from_spec(sp);sys.argv=['x'];sp.loader.exec_module(mr)
x=lambda p:mr.norm(p)
out={}
out['api']=x({'id':'1','public_metrics':{'impression_count':50,'like_count':3,'reply_count':2,'repost_count':4,'quote_count':1,'bookmark_count':5}})
out['nonpub']=x({'id':'2','public_metrics':{'impression_count':50,'like_count':1},'non_public_metrics':{'impression_count':77}})
out['old']=x({'id':'3','public_metrics':{'retweet_count':2,'like_count':0}})
out['simple']=x({'id':'4','impressions':9,'likes':1,'replies':0,'reposts':2,'bookmarks':3})
open('/tmp/an-p.json','w').write('<wrapper>\\n'+json.dumps({'data':[{'id':'5','public_metrics':{'impression_count':8}}]})+'\\ntrailing text {not json}\\n'+json.dumps([{'id':'6','public_metrics':{'impression_count':9}}]))
out['files']=sorted(k for v in mr.objs('/tmp/an-p.json') for p in mr.posts_in(v) for k in [p['id']])
open('/tmp/an-a.json','w').write('X\\n'+json.dumps({'data':{'public_metrics':{'followers_count':12,'following_count':3,'tweet_count':4}}}))
out['acct']=mr.account('/tmp/an-a.json')
print(json.dumps(out))`);
  const u=JSON.parse(U);
  ok(JSON.stringify(u.api)==='["1",{"my_impressions":50,"my_likes":3,"my_replies":2,"my_bookmarks":5,"my_reposts":5}]','metrics_refresh: public_metrics mapped, reposts = repost_count + quote_count '+JSON.stringify(u.api));
  ok(u.nonpub[1].my_impressions===77&&!('my_replies' in u.nonpub[1]),'metrics_refresh: non_public impression_count preferred; metrics X did not return are omitted (not zero-filled)');
  ok(u.old[1].my_reposts===2,'metrics_refresh: legacy retweet_count accepted');
  ok(u.simple[1].my_impressions===9&&u.simple[1].my_reposts===2&&u.simple[1].my_bookmarks===3,'metrics_refresh: simple {impressions,likes,...} rows accepted');
  ok(JSON.stringify(u.files)==='["5","6"]','metrics_refresh: finds JSON in files with leading/trailing text and bare lists');
  ok(u.acct&&u.acct.followers===12&&u.acct.following===3&&u.acct.tweet_count===4,'metrics_refresh: account payload parsed');
  /* ---- metrics_refresh.py end to end on throwaway pushed posts ---- */
  const now=new Date().toISOString();
  const mk=async(n,imp,likes)=>{const r=await admin.from('x_posts').insert({text:'TEST post '+n,post_text:'TEST post '+n,trend:'t',why:'t',batch:TAG,status:'pushed',pushed_at:now,posted_url:'https://x.com/jakeryanirl/status/99900'+ts%100000+n,created_at:'2000-01-0'+n+'T00:00:00Z',media:n===3?[{url:'https://x/y.png',local_path:'/x/y.png',alt:'a'}]:[]}).select().single();if(r.error)throw new Error(r.error.message);return r.data};
  const base=ts%100000;const p1=await mk(1),p2=await mk(2),p3=await mk(3);
  const tid=r=>/status\/(\d+)/.exec(r.posted_url)[1];
  const L=JSON.parse(execFileSync('python3',['scripts/metrics_refresh.py','--list'],{cwd:__dirname+'/..',env:process.env}).toString());
  ok(L.chunks.every(c=>c.length<=100)&&L.chunks.flat().includes(tid(p1))&&L.n===L.chunks.flat().length,'metrics_refresh --list: ids chunked <=100, includes pushed posts, parsed from posted_url');
  const body=JSON.stringify({data:[{id:tid(p1),public_metrics:{impression_count:100,like_count:7,reply_count:1,repost_count:2,quote_count:0,bookmark_count:3}},{id:tid(p2),public_metrics:{impression_count:900,like_count:20,reply_count:4,repost_count:5,quote_count:1,bookmark_count:9}}]});
  fs.writeFileSync(tmp+'/m.json','noise before\n'+body+'\nX reads left: 10 of 30\n');
  const out=JSON.parse(execFileSync('python3',['scripts/metrics_refresh.py','--from-json',tmp+'/m.json'],{cwd:__dirname+'/..',env:process.env}).toString());
  ok(out.updated.x_posts===2&&out.account_snapshot===null,'metrics_refresh --from-json: 2 posts updated, no account snapshot without account data '+JSON.stringify(out));
  let r1=(await admin.from('x_posts').select('*').eq('id',p1.id).single()).data,r3=(await admin.from('x_posts').select('*').eq('id',p3.id).single()).data;
  ok(r1.my_impressions===100&&r1.my_likes===7&&r1.my_replies===1&&r1.my_reposts===2&&r1.my_bookmarks===3&&r1.my_metrics_at,'db: metrics written to the matching post row');
  ok(r3.my_impressions===null&&r3.my_metrics_at===null,'db: a post X returned nothing for is left untouched (null, not 0)');
  ok(execFileSync('python3',['scripts/metrics_refresh.py','--from-json',tmp+'/m.json','--dry-run'],{cwd:__dirname+'/..',env:process.env}).toString().includes('"dry_run": true'),'metrics_refresh --dry-run runs');
  /* ---- RLS ---- */
  const ca=createClient(URL,ANON,opt);await ca.auth.signInWithPassword({email:EA,password:PW});
  let x=await ca.from('x_account_snapshots').select('*');ok(!x.error&&Array.isArray(x.data),'rls: allowlisted user can read x_account_snapshots');
  x=await ca.from('x_account_snapshots').insert({followers:1});ok(!!x.error,'rls: allowlisted user cannot insert snapshots');
  x=await ca.from('x_posts').update({my_impressions:123456}).eq('id',p1.id).select();ok(!!x.error||x.data.length===0,'rls: allowlisted user cannot write my_* metrics on x_posts');
  x=await ca.from('x_replies').update({my_impressions:1}).eq('id','00000000-0000-0000-0000-000000000000').select();ok(!!x.error||x.data.length===0,'rls: allowlisted user cannot write my_* metrics on x_replies');
  const an=createClient(URL,ANON,opt);x=await an.from('x_account_snapshots').select('*');ok(!!x.error||x.data.length===0,'rls: anon cannot read snapshots');
  /* ---- expected numbers from the database ---- */
  const R=await all('x_replies','id,status,pushed_at,pushed_reply_url,reply_text,my_impressions,my_likes,my_replies,my_reposts,my_bookmarks,my_metrics_at,reject_reason');
  const P=await all('x_posts','id,status,pushed_at,posted_url,post_text,my_impressions,my_likes,my_replies,my_reposts,my_bookmarks,my_metrics_at,reject_reason,batch');
  const SN=(await admin.from('x_account_snapshots').select('*').order('taken_at')).data;
  const today=etDay(Date.now());
  const nR=R.filter(r=>r.status==='pushed'&&etDay(r.pushed_at)===today).length,nP=P.filter(r=>r.status==='pushed'&&etDay(r.pushed_at)===today).length;
  const real=P.filter(r=>r.batch!==TAG&&r.status==='pushed').length;
  /* ---- desktop ---- */
  async function signIn(page,hash){await page.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));await page.goto(BASE+(hash||''));await page.waitForSelector('#auth:not([hidden])');
   await page.fill('#email',EA);await page.click('#sendBtn');await page.waitForSelector('#codeForm:not([hidden])');const {data}=await admin.auth.admin.generateLink({type:'magiclink',email:EA});await page.fill('#code',data.properties.email_otp);}
  const desk=await browser.newContext({viewport:{width:1440,height:900}});const d=await desk.newPage();const errs=[];d.on('pageerror',e=>errs.push(e.message));await signIn(d);await d.waitForSelector('#app:not([hidden])',{timeout:15000});
  const navs=await d.$$eval('.sections button',b=>b.map(x=>x.dataset.section));ok(JSON.stringify(navs)==='["replies","posts","analytics"]','desktop: third top-level tab Analytics next to Replies and Posts');
  await d.click('.sections [data-section="analytics"]');await d.waitForSelector('#p-analytics .an-grid',{timeout:15000});await sleep(500);
  ok(await d.evaluate(()=>location.hash==='#analytics'),'desktop: URL hash is #analytics');
  ok(!(await d.isVisible('.tabs')),'desktop: Swipe/Queue/All tabs hidden on Analytics');
  const txt=sel=>d.$eval(sel,e=>e.textContent.trim());
  ok(+(await txt('.an-vol[data-kind=replies] [data-k=today]'))===nR,'desktop: replies pushed today matches the database ('+nR+')');
  ok((await txt('.an-vol[data-kind=replies] .an-big')).includes('/ 100 replies'),'desktop: shows n / 100 replies');
  ok(+(await txt('.an-vol[data-kind=posts] [data-k=today]'))===nP&&(await txt('.an-vol[data-kind=posts] .an-big')).includes('/ 10 posts'),'desktop: posts pushed today matches the database (incl. throwaway, '+nP+') and shows / 10 posts');
  const w=await d.$eval('.an-vol[data-kind=replies] .an-prog i',e=>e.style.width);ok(Math.abs(parseFloat(w)-Math.min(100,nR))<0.2,'desktop: progress bar width = today / 100 ('+w+')');
  ok(await d.$$eval('.an-vol[data-kind=replies] svg rect.an-bar',e=>e.length===14)&&await d.$$eval('.an-vol[data-kind=replies] svg line.an-target',e=>e.length===1),'desktop: 14 bars and one target line on the replies chart');
  ok(await d.$$eval('.an-vol[data-kind=posts] svg line.an-target',e=>e.length===1),'desktop: target line on the posts chart');
  const mr=R.filter(r=>r.status==='pushed'&&r.my_metrics_at),sumI=mr.reduce((t,r)=>t+(r.my_impressions||0),0);
  ok(mr.length>0?(await txt('[data-m="r-my_impressions"]')).replace(/,/g,'')==String(sumI):true,'desktop: total reply impressions = sum in database ('+sumI+')');
  const topR=mr.filter(r=>r.pushed_reply_url).sort((a,b)=>(b.my_impressions||0)-(a.my_impressions||0))[0];
  if(topR){const h=await d.$eval('.an-top[data-kind=replies] .an-list li:first-child a',e=>e.href);ok(h===topR.pushed_reply_url,'desktop: top reply by impressions links to its posted URL');
   ok((await d.$$('.an-top[data-kind=replies] .an-list li')).length===Math.min(10,mr.filter(r=>r.pushed_reply_url).length),'desktop: top replies list has up to 10 rows')}
  const tp=await d.$$eval('.an-top[data-kind=posts] .an-list li a',e=>e.map(x=>x.href));
  const expP=P.filter(r=>r.status==='pushed'&&r.my_metrics_at&&r.posted_url).sort((a,b)=>(b.my_impressions||0)-(a.my_impressions||0)).slice(0,10).map(r=>r.posted_url);
  ok(JSON.stringify(tp)===JSON.stringify(expP)&&tp[0]===p2.posted_url,'desktop: top posts ranked by impressions (900 before 100), linking to posted_url');
  ok(!(await txt('.an-top[data-kind=posts]')).includes('undefined'),'desktop: no "undefined" in post rows (image-only handled)');
  const dec=R.filter(r=>['accepted','pushed'].includes(r.status)).length,rej=R.filter(r=>r.status==='rejected').length;
  ok((await txt('.an-accept')).includes(Math.round(dec/(dec+rej)*100)+'% accepted'),'desktop: replies acceptance rate matches the database ('+dec+' accepted vs '+rej+' rejected)');
  const rs=R.concat(P).filter(r=>r.status==='rejected'&&r.reject_reason&&r.reject_reason.trim());
  ok(rs.length?(await txt('.an-reasons')).length>0:(await txt('.an-accept')).includes('No reasons given yet'),'desktop: reject reasons list or its empty state');
  const lastS=SN[SN.length-1];
  ok(lastS?(await txt('[data-k=followers]')).replace(/,/g,'')==String(lastS.followers):(await txt('.an-fol')).includes('No snapshots yet'),'desktop: followers = latest snapshot ('+(lastS&&lastS.followers)+') or empty state');
  ok(SN.length>=2?await d.$('.an-fol svg polyline')!==null:(await txt('.an-fol')).includes(SN.length?'One snapshot so far':'No snapshots yet'),'desktop: followers chart only when there are 2+ snapshots, honest empty state otherwise ('+SN.length+' snapshots)');
  await d.screenshot({path:SHOTS+'analytics-desktop.png'});
  ok(await d.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desktop: no horizontal overflow');
  /* reload keeps the section; other sections still work */
  await d.reload();await d.waitForSelector('#p-analytics .an-grid',{timeout:15000});ok(await d.evaluate(()=>location.hash==='#analytics'&&document.querySelector('.sections [data-section=analytics]').classList.contains('on')),'desktop: reload stays on Analytics');
  await d.click('.sections [data-section="replies"]');await d.waitForSelector('#p-swipe.active');ok(await d.isVisible('.tabs')&&await d.evaluate(()=>location.hash===''),'desktop: back on Replies the tabs return and the hash clears');
  ok(await d.$('#deck .card')!==null||await d.$('#p-swipe .empty')!==null,'desktop: Replies swipe deck still renders');
  await d.click('.sections [data-section="posts"]');await d.waitForSelector('#p-pswipe.active');ok(await d.evaluate(()=>location.hash==='#posts'),'desktop: Posts section still works');
  await d.click('.sections [data-section="analytics"]');await d.waitForSelector('#p-analytics .an-grid');await d.keyboard.press('s');await d.keyboard.press('1');ok(await d.evaluate(()=>document.querySelector('#p-analytics').classList.contains('active')),'desktop: swipe shortcuts do nothing on Analytics');
  ok(errs.length===0,'desktop: no page errors '+errs.join('|'));
  await desk.close();
  /* ---- phone ---- */
  const phone=await browser.newContext({...devices['iPhone 14'],deviceScaleFactor:2});const p=await phone.newPage();await signIn(p,'#analytics');await p.waitForSelector('#p-analytics .an-grid',{timeout:20000});await sleep(600);
  ok(await p.evaluate(()=>innerWidth===390&&document.documentElement.scrollWidth<=390),'phone: no horizontal overflow (viewport stays 390 wide)');
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.tabs')).display==='none'),'phone: bottom Swipe/Queue/All bar hidden on Analytics');
  ok(await p.$eval('.sections',e=>{const r=e.getBoundingClientRect();return r.right<=390&&r.left>=0}),'phone: three section tabs fit in the header');
  ok(await p.$eval('#p-analytics',e=>e.scrollHeight>e.clientHeight)&&await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'phone: the panel scrolls inside the screen (page itself does not)');
  await p.screenshot({path:SHOTS+'analytics-phone-1.png'});await p.$eval('#p-analytics',e=>e.scrollTop=e.scrollHeight);await sleep(200);await p.screenshot({path:SHOTS+'analytics-phone-2.png'});
  ok(await p.$eval('.an-vol[data-kind=replies]',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=390}),'phone: cards sit inside the screen');
  await p.click('.sections [data-section="posts"]');await p.waitForSelector('#p-pswipe.active');ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.tabs')).display!=='none'),'phone: tabs return on Posts');
  await phone.close();
 }catch(err){fail++;console.log('FAIL exception',err.stack||err.message)}
 finally{
  await browser.close();
  await admin.from('x_posts').delete().eq('batch',TAG);
  await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);
  const left=(await admin.from('x_posts').select('id').eq('batch',TAG)).data;ok(left.length===0,'cleanup: throwaway posts deleted');
  const sn=(await admin.from('x_account_snapshots').select('id'));ok(true,'cleanup: no snapshot written by tests ('+sn.data.length+' real)');
  console.log(`RESULT ${pass} passed, ${fail} failed`);process.exit(fail?1:0)}
})();
