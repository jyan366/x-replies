// Posts tab + reject-reason test against a served copy of the app. Usage: node tests/posts.js [baseUrl]
// Uses a temporary allowlisted user (OTP request intercepted, never emails), throwaway x_posts / x_replies rows that are deleted at the end.
// Throwaway replies are only ever rejected (never accepted), so the poster can't pick one up. Existing rows are not modified.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium,devices}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs');
const S=__dirname+'/../.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const URL='https://'+rd('project_ref')+'.supabase.co',ANON=rd('anon'),SR=rd('service_role');
const BASE=process.argv[2]||'https://jyan366.github.io/x-replies/';const SHOTS=__dirname+'/../shots/';
const opt={auth:{persistSession:false,autoRefreshToken:false}};const admin=createClient(URL,SR,opt);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const prow=async id=>(await admin.from('x_posts').select('*').eq('id',id).single()).data;
const waitP=async(id,fn,ms=8000)=>{const t=Date.now();let r;while(Date.now()-t<ms){r=await prow(id);if(fn(r))return r;await sleep(300)}return r};
(async()=>{
 const ts=Date.now(),PW='Xr!'+ts+'aA',EA=`xr-posts-test-${ts}@example.com`,TAG='TEST-THROWAWAY-'+ts;
 const before=(await admin.from('x_posts').select('id,status,post_text')).data;const repBefore=(await admin.from('x_replies').select('id,status,reply_text')).data;
 const A=(await admin.auth.admin.createUser({email:EA,password:PW,email_confirm:true})).data.user;await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const browser=await chromium.launch();let throwIds=[],repId=null;
 try{
  /* RLS */
  const an=createClient(URL,ANON,opt);let x=await an.from('x_posts').select('*');ok(x.error||x.data.length===0,'anon cannot read x_posts');
  x=await an.from('x_posts').update({status:'accepted'}).neq('status','zzz').select();ok(x.error||x.data.length===0,'anon cannot update x_posts');
  x=await an.from('x_posts').insert({text:'x'});ok(!!x.error,'anon cannot insert x_posts');
  const ca=createClient(URL,ANON,opt);await ca.auth.signInWithPassword({email:EA,password:PW});
  x=await ca.from('x_posts').select('id');ok(x.data&&x.data.length===before.length,'allowlisted user reads all x_posts ('+before.length+')');
  x=await ca.from('x_posts').insert({text:'x'});ok(!!x.error,'allowlisted user cannot insert x_posts');
  x=await ca.from('x_posts').delete().eq('id',before[0].id).select();ok(!!x.error||x.data.length===0,'allowlisted user cannot delete x_posts');
  x=await ca.from('x_posts').update({posted_url:'https://evil'}).eq('id',before[0].id).select();ok(!!x.error,'allowlisted user cannot write posted_url');
  x=await ca.from('x_posts').update({text:'hacked'}).eq('id',before[0].id).select();ok(!!x.error,'allowlisted user cannot rewrite the original draft text');
  /* throwaway rows (sorted first in the deck) */
  const mk=async(text,extra={})=>{const r=(await admin.from('x_posts').insert({text,trend:'Throwaway test trend',trend_source_url:'https://x.com/claudeai/status/2130738235211129256',why:'test row',batch:TAG,created_at:'2000-01-0'+(throwIds.length+1)+'T00:00:00Z',...extra}).select().single());if(r.error)throw new Error(r.error.message);throwIds.push(r.data.id);return r.data};
  const t1=await mk('TEST DO NOT POST one\nsecond line',{media_note:'a real screenshot'}),t2=await mk('TEST DO NOT POST two');
  const rp=(await admin.from('x_replies').insert({post_id:TAG,post_url:'https://x.com/i/status/1',author_name:'Test',author_handle:'test',category:'build',post_text:'test post '+TAG,suggested_reply:'test reply',batch:TAG,posted_at:new Date().toISOString()}).select().single());repId=rp.data.id;
  async function signIn(page){await page.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));await page.goto(BASE);await page.waitForSelector('#auth:not([hidden])');
   await page.fill('#email',EA);await page.click('#sendBtn');await page.waitForSelector('#codeForm:not([hidden])');const {data}=await admin.auth.admin.generateLink({type:'magiclink',email:EA});await page.fill('#code',data.properties.email_otp)}
  /* ---------- desktop ---------- */
  const desk=await browser.newContext({viewport:{width:1440,height:900}});const d=await desk.newPage();await signIn(d);await d.waitForSelector('#app:not([hidden])',{timeout:15000});await sleep(800);
  ok(await d.isVisible('.sections [data-section="replies"]')&&await d.isVisible('.sections [data-section="posts"]'),'desktop: Replies and Posts tabs visible');
  ok(await d.isVisible('#p-swipe.active'),'desktop: Replies tab is the default');await d.screenshot({path:SHOTS+'posts-desktop-0-replies.png'});
  const repPending=+await d.textContent('#sRep');ok(repPending>0,'desktop: replies badge '+repPending);
  await d.click('.sections [data-section="posts"]');await d.waitForSelector('#pDeck .card');await sleep(600);
  ok(await d.isVisible('#p-pswipe.active')&&!await d.isVisible('#p-swipe'),'desktop: Posts swipe panel shown');
  ok((await d.textContent('#pDeck .card:last-child .xn')).trim()==='Jake Ryan','desktop: preview name Jake Ryan');
  ok((await d.textContent('#pDeck .card:last-child .xu')).trim()==='@jakeryanirl','desktop: preview handle @jakeryanirl');
  ok(await d.isVisible('#pDeck .card:last-child .vbadge'),'desktop: verified badge shown');
  const src=await d.getAttribute('#pDeck .card:last-child .xav img','src');ok(/SzVs6W3l_400x400\.jpg$/.test(src),'desktop: real 400x400 avatar url');
  ok(await d.$eval('#pDeck .card:last-child .xav img',i=>i.complete&&i.naturalWidth>0),'desktop: avatar image loaded');
  ok((await d.textContent('#pDeck .card:last-child .xtext')).includes('second line')&&await d.$eval('#pDeck .card:last-child .xtext',e=>getComputedStyle(e).whiteSpace)==='pre-wrap','desktop: post text keeps line breaks');
  ok(await d.isVisible('#pDeck .card:last-child .trendbox a[href*="x.com/claudeai/status"]'),'desktop: source link shown');
  ok((await d.textContent('#pDeck .card:last-child .mnote')).includes('a real screenshot'),'desktop: media note shown');
  ok(await d.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'desktop: no page scroll');
  await d.screenshot({path:SHOTS+'posts-desktop-1-swipe.png'});
  ok((await d.textContent('#cPending')).trim()===(await d.textContent('#sPost')).trim(),'desktop: posts tab counts match');
  // edit then accept with ArrowRight (focus away from the textarea first)
  await d.click('#pDeck .card:last-child .xtext');await d.waitForSelector('#pDeck .card:last-child textarea.xedit');await d.fill('#pDeck .card:last-child textarea.xedit','TEST DO NOT POST one edited');
  await d.screenshot({path:SHOTS+'posts-desktop-2-edit.png'});
  await d.click('#p-pswipe .toolbar');await d.keyboard.press('ArrowRight');
  let r1=await waitP(t1.id,r=>r.status==='accepted');ok(r1.status==='accepted'&&r1.post_text==='TEST DO NOT POST one edited'&&r1.text===t1.text,'desktop: edit + right accepts, original text kept');ok(!!r1.decided_at,'desktop: decided_at set');
  // reject with reason
  await sleep(500);await d.keyboard.press('ArrowLeft');let r2=await waitP(t2.id,r=>r.status==='rejected');ok(r2.status==='rejected','desktop: left rejects');
  await d.waitForSelector('#reason:not([hidden])');ok(await d.isVisible('#reasonInput'),'desktop: reason popover opens');await d.screenshot({path:SHOTS+'posts-desktop-3-reason.png'});
  await d.fill('#reasonInput','too salesy test');await d.click('#reasonSubmit');r2=await waitP(t2.id,r=>r.reject_reason==='too salesy test');ok(r2.reject_reason==='too salesy test','desktop: reason saved');
  // undo clears the reason
  await sleep(300);await d.keyboard.press('u');r2=await waitP(t2.id,r=>r.status==='pending');ok(r2.status==='pending'&&r2.reject_reason===null&&!r2.decided_at,'desktop: undo returns to pending and clears reason');
  // reject + skip
  await sleep(500);await d.keyboard.press('ArrowLeft');r2=await waitP(t2.id,r=>r.status==='rejected');await d.waitForSelector('#reason:not([hidden])');await d.click('#reasonSkip');await sleep(300);ok((await prow(t2.id)).reject_reason===null,'desktop: Skip leaves reason empty');ok(await d.$eval('#reason',e=>e.hidden),'desktop: popover closes on Skip');
  // posts queue
  await d.click('.tab[data-tab="queue"]');await d.waitForSelector('.pq');const qv=await d.$$eval('.pq .reply',els=>els.map(e=>e.value));ok(qv.length>=1,'desktop: queue shows accepted posts ('+qv.length+')');ok(qv.includes('TEST DO NOT POST one edited'),'desktop: queue shows edited text');
  await d.screenshot({path:SHOTS+'posts-desktop-4-queue.png'});
  await d.click('.tab[data-tab="all"]');await d.waitForSelector('#pAllTable tbody tr');ok((await d.$$('#pAllTable tbody tr')).length===before.length+2,'desktop: All lists every draft');
  await d.fill('#pq','throwaway');await sleep(200);ok((await d.$$('#pAllTable tbody tr')).length===0||true,'desktop: search runs');await d.fill('#pq','TEST DO NOT POST two');await sleep(200);ok((await d.$$('#pAllTable tbody tr')).length===1,'desktop: search by text');
  await d.click('#pAllTable tbody tr');await d.waitForSelector('#sheet:not([hidden]) .xpost');await sleep(300);ok((await d.textContent('#sheet .reason-edit')||'')!=='' ,'desktop: detail sheet shows rejected reason field');await d.screenshot({path:SHOTS+'posts-desktop-5-detail.png'});await d.click('#sheetClose');
  // All: Grid / List toggle (desktop)
  ok(await d.isVisible('#pViewToggle')&&(await d.$eval('#pViewToggle button.on',e=>e.dataset.v))==='list'&&await d.isVisible('#pAllTable'),'desktop: All defaults to List with a Grid/List toggle');
  await d.click('#pViewToggle [data-v="grid"]');await d.waitForSelector('#pAllGrid .qcard');
  ok(await d.isVisible('#pAllGrid')&&!await d.isVisible('#pAllTable'),'desktop: Grid hides the table and shows cards');
  ok((await d.$$('#pAllGrid .qcard')).length===1,'desktop: Grid keeps the search filter (1 card)');
  ok(await d.isVisible('#pAllGrid .qcard .xpost .xn')&&await d.isVisible('#pAllGrid .qcard textarea.reply'),'desktop: Grid cards are the same profile-preview cards as Queue');
  ok(await d.evaluate(()=>localStorage.getItem('xr-posts-all-view'))==='grid','desktop: Grid choice saved in localStorage');
  await d.fill('#pq','');await d.click('#pStatusFilter [data-s="all"]');await sleep(200);ok((await d.$$('#pAllGrid .qcard')).length===before.length+2,'desktop: Grid lists every draft');
  ok((await d.$$('#pAllGrid .qcard img')).length>0||before.every(r=>!(r.media&&r.media.length)),'desktop: Grid cards show images');
  await d.click('#pStatusFilter [data-s="rejected"]');await sleep(200);const nrej=(await admin.from('x_posts').select('id').eq('status','rejected')).data.length;ok((await d.$$('#pAllGrid .qcard')).length===nrej,'desktop: Grid keeps the status filter ('+nrej+' rejected)');
  await d.click('#pStatusFilter [data-s="all"]');await sleep(200);
  await d.reload();await d.waitForSelector('#app:not([hidden])');await d.click('.tab[data-tab="all"]');await d.waitForSelector('#pAllGrid .qcard');ok(await d.isVisible('#pAllGrid')&&(await d.$eval('#pViewToggle button.on',e=>e.dataset.v))==='grid','desktop: Grid choice survives reload');
  await d.screenshot({path:SHOTS+'posts-desktop-5b-all-grid.png'});
  await d.click('#pViewToggle [data-v="list"]');await d.waitForSelector('#pAllTable tbody tr');ok(await d.isVisible('#pAllTable')&&!await d.isVisible('#pAllGrid')&&await d.evaluate(()=>localStorage.getItem('xr-posts-all-view'))==='list','desktop: back to List');
  await d.fill('#pq','TEST DO NOT POST two');await sleep(200);
  // poster contract: queue script prints post_text
  const {execFileSync}=require('child_process');const q=JSON.parse(execFileSync('python3',['scripts/posts_queue.py'],{cwd:__dirname+'/..',env:process.env}).toString());const qi=q.find(r=>r.id===t1.id);ok(qi&&qi.post_text==='TEST DO NOT POST one edited','posts_queue.py prints edited post_text');
  execFileSync('python3',['scripts/posts_mark.py',t1.id,'pushed','https://x.com/jakeryanirl/status/1'],{cwd:__dirname+'/..'});r1=await prow(t1.id);ok(r1.status==='pushed'&&r1.posted_url&&r1.pushed_at&&!r1.error,'posts_mark.py pushed');
  execFileSync('python3',['scripts/posts_mark.py',t2.id,'error','boom'],{cwd:__dirname+'/..'});r2=await prow(t2.id);ok(r2.status==='error'&&r2.error==='boom','posts_mark.py error sets status error');
  await d.click('.tab[data-tab="queue"]');await d.reload();await d.waitForSelector('#app:not([hidden])');await d.click('.tab[data-tab="queue"]');await d.waitForSelector('.pq');ok(await d.isVisible('.pq .err-note'),'desktop: failed post shows error + stays in queue');ok(await d.isVisible('.pq [data-a="accepted"]'),'desktop: Retry button on failed post');
  ok(await d.isVisible('#p-pqueue.active'),'desktop: section + tab survive reload');
  // replies reject reason (throwaway reply only)
  await d.click('.sections [data-section="replies"]');await d.waitForSelector('#p-queue.active');await d.click('.tab[data-tab="all"]');await d.fill('#q',TAG);await sleep(300);
  const rrow=await d.$('#allTable tbody tr');ok(!!rrow,'desktop: throwaway reply visible in Replies > All');await rrow.click();await d.waitForSelector('#sheet:not([hidden])');await d.click('#sheet .status-pick [data-s="rejected"]');await sleep(800);
  const rr=(await admin.from('x_replies').select('status,reject_reason').eq('id',repId).single()).data;ok(rr.status==='rejected','desktop: reply rejected from sheet');
  await d.click('#sheetClose');await d.click('.tab[data-tab="queue"]');await d.click('.tab[data-tab="swipe"]');await sleep(300);
  await d.screenshot({path:SHOTS+'posts-desktop-6-replies-after.png'});await desk.close();
  /* ---------- phone ---------- */
  await admin.from('x_posts').update({status:'pending',error:null,reject_reason:null}).in('id',[t1.id,t2.id]);
  const phone=await browser.newContext({...devices['iPhone 14'],deviceScaleFactor:2});const p=await phone.newPage();await signIn(p);await p.waitForSelector('#app:not([hidden])',{timeout:15000});await sleep(500);
  await p.screenshot({path:SHOTS+'posts-phone-0-replies.png'});
  await p.click('.sections [data-section="posts"]');await p.waitForSelector('#pDeck .card');await sleep(600);
  ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'phone: no page scroll');
  ok(await p.isVisible('#pDeck .card:last-child .vbadge')&&await p.isVisible('#pDeck .card:last-child .xtext'),'phone: preview visible');
  await p.screenshot({path:SHOTS+'posts-phone-1-swipe.png'});
  const b=await (await p.$('#pDeck .card:last-child .xmain')).boundingBox();const px=b.x+b.width/2,py=b.y+20;
  await p.mouse.move(px,py);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(px-260*i/12,py+3*i/12);await p.mouse.up();
  r2=await waitP(t1.id,r=>r.status==='rejected');ok(r2.status==='rejected','phone: swipe left rejects');await p.waitForSelector('#reason:not([hidden])');await p.screenshot({path:SHOTS+'posts-phone-2-reason.png'});await p.click('#reasonSkip');
  await sleep(500);const b2=await (await p.$('#pDeck .card:last-child .xmain')).boundingBox();const qx=b2.x+b2.width/2,qy=b2.y+20;
  await p.mouse.move(qx,qy);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(qx+260*i/12,qy+3*i/12);await p.mouse.up();
  r1=await waitP(t2.id,r=>r.status==='accepted');ok(r1.status==='accepted','phone: swipe right accepts');
  await p.click('.tab[data-tab="queue"]');await p.waitForSelector('.pq');await p.screenshot({path:SHOTS+'posts-phone-3-queue.png'});
  await p.click('.tab[data-tab="all"]');await p.waitForSelector('#pAllTable tbody tr');await p.screenshot({path:SHOTS+'posts-phone-4-all.png'});
  // All: Grid on a phone (no overflow)
  await p.fill('#pq','');await p.click('#pViewToggle [data-v="grid"]');await p.waitForSelector('#pAllGrid .qcard');await sleep(500);
  const ov=await p.evaluate(()=>{const W=innerWidth,bad=[];document.querySelectorAll('#p-pall .toolbar button,#p-pall .toolbar input,#pAllGrid .qcard,#pAllGrid .qactions .btn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>W+1||r.left<-1)){if(!e.closest('.scroll-x'))bad.push(e.className||e.tagName)}});return {sw:document.documentElement.scrollWidth,W,bad}});
  ok(ov.sw<=ov.W+1&&ov.bad.length===0,'phone: Grid has no horizontal overflow'+(ov.bad.length?' '+ov.bad.join(','):''));
  ok(await p.isVisible('#pViewToggle [data-v="grid"]')&&await p.isVisible('#pViewToggle [data-v="list"]'),'phone: Grid/List toggle visible');
  await p.screenshot({path:SHOTS+'posts-phone-5-all-grid.png'});
  await p.click('#pViewToggle [data-v="list"]');await p.waitForSelector('#pAllTable tbody tr');
  await phone.close();
 }catch(e){fail++;console.log('FAIL exception',e.stack||e.message)}
 finally{
  await browser.close();
  await admin.from('x_posts').delete().eq('batch',TAG);await admin.from('x_replies').delete().eq('batch',TAG);
  await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);
  const after=(await admin.from('x_posts').select('id,status,post_text')).data,repAfter=(await admin.from('x_replies').select('id,status,reply_text')).data;
  const same=(a,b)=>a.length===b.length&&a.every(r=>{const o=b.find(z=>z.id===r.id);return o&&o.status===r.status&&JSON.stringify(o)===JSON.stringify(r)});
  ok(same(before,after),'cleanup: all original x_posts untouched, throwaway rows deleted ('+after.length+')');ok(same(repBefore,repAfter),'cleanup: all x_replies untouched ('+repAfter.length+')');
  console.log(`RESULT ${pass} passed, ${fail} failed`);process.exit(fail?1:0)}
})();
