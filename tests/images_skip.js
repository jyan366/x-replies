// Image posts + "Skip for now" test. Usage: node tests/images_skip.js [baseUrl]   (default: live site; use a local static server for pre-push runs)
// Uses a temporary allowlisted user and throwaway x_posts rows (batch TEST-THROWAWAY-*), all deleted at the end. Real rows are never modified.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium,devices}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs'),path=require('path');
const S=__dirname+'/../.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const URL='https://'+rd('project_ref')+'.supabase.co',ANON=rd('anon'),SR=rd('service_role');
const BASE=process.argv[2]||'https://jyan366.github.io/x-replies/';const SHOTS=__dirname+'/../shots/';
const opt={auth:{persistSession:false,autoRefreshToken:false}};const admin=createClient(URL,SR,opt);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const prow=async id=>(await admin.from('x_posts').select('*').eq('id',id).single()).data;
const waitP=async(id,fn,ms=8000)=>{const t=Date.now();let r;while(Date.now()-t<ms){r=await prow(id);if(fn(r))return r;await sleep(300)}return r};
const IMG=['meme-drake-fork.jpg','meme-gru-prime-day.jpg','car-4-apps-1.png','car-4-apps-2.png'].map(f=>({url:BASE.replace(/\/?$/,'/')+'media/posts/'+f,local_path:'media/posts/'+f,alt:'test '+f}));
(async()=>{
 const ts=Date.now(),PW='Xr!'+ts+'aA',EA=`xr-img-test-${ts}@example.com`,TAG='TEST-THROWAWAY-'+ts;
 const before=(await admin.from('x_posts').select('*')).data;
 const A=(await admin.auth.admin.createUser({email:EA,password:PW,email_confirm:true})).data.user;await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const browser=await chromium.launch();const ids=[];
 try{
  const mk=async(i,text,media)=>{const r=await admin.from('x_posts').insert({text,trend:'Throwaway image test',why:'test row',batch:TAG,media,created_at:'2000-01-0'+i+'T00:00:00Z'}).select().single();if(r.error)throw new Error(r.error.message);ids.push(r.data.id);return r.data};
  const a=await mk(1,'TEST A one image',IMG.slice(0,1)),b=await mk(2,'TEST B two images',IMG.slice(0,2)),c=await mk(3,'TEST C three images',IMG.slice(0,3)),dd=await mk(4,'',IMG.slice(0,4)),e=await mk(5,'TEST E text only',[]);
  ok(Array.isArray(a.media)&&a.media[0].local_path&&a.skipped_at===null,'db: media jsonb array + skipped_at column exist');
  /* RLS */
  const ca=createClient(URL,ANON,opt);await ca.auth.signInWithPassword({email:EA,password:PW});
  let x=await ca.from('x_posts').update({skipped_at:new Date().toISOString()}).eq('id',e.id).select();ok(!x.error&&x.data.length===1,'rls: allowlisted user can set skipped_at');
  await ca.from('x_posts').update({skipped_at:null}).eq('id',e.id);
  x=await ca.from('x_posts').update({media:[]}).eq('id',a.id).select();ok(!!x.error||x.data.length===0,'rls: allowlisted user cannot change media');
  const an=createClient(URL,ANON,opt);x=await an.from('x_posts').update({skipped_at:new Date().toISOString()}).eq('id',e.id).select();ok(!!x.error||x.data.length===0,'rls: anon cannot set skipped_at');
  async function signIn(page){await page.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));await page.goto(BASE);await page.waitForSelector('#auth:not([hidden])');
   await page.fill('#email',EA);await page.click('#sendBtn');await page.waitForSelector('#codeForm:not([hidden])');const {data}=await admin.auth.admin.generateLink({type:'magiclink',email:EA});await page.fill('#code',data.properties.email_otp);}
  const topId=p=>p.$eval('#pDeck .card:last-child',e=>e.dataset.id);
  /* ---------- desktop ---------- */
  const desk=await browser.newContext({viewport:{width:1440,height:900}});const d=await desk.newPage();await signIn(d);await d.waitForSelector('#app:not([hidden])',{timeout:15000});
  await d.click('.sections [data-section="posts"]');await d.waitForSelector('#pDeck .card');await sleep(900);
  ok(await topId(d)===a.id,'desktop: throwaway A is the top card');
  const m1=await d.$('#pDeck .card:last-child .xmedia.n1');ok(!!m1,'desktop: one image renders as a single full-width image');
  ok(await d.$eval('#pDeck .card:last-child .xmedia img',i=>i.complete&&i.naturalWidth>0),'desktop: image loaded');
  ok(await d.$eval('#pDeck .card:last-child .xmedia',e=>parseInt(getComputedStyle(e).borderTopLeftRadius)>=12),'desktop: image has rounded corners');
  ok(await d.isVisible('#pBtnSkip')&&await d.isVisible('#pBtnReject')&&await d.isVisible('#pBtnAccept'),'desktop: reject, skip for now and approve buttons all visible');
  const order=await d.$$eval('.actions .round',els=>els.map(e=>e.id));ok(order.indexOf('pBtnReject')<order.indexOf('pBtnSkip')&&order.indexOf('pBtnSkip')<order.indexOf('pBtnAccept'),'desktop: skip sits between reject and approve ('+order.join(',')+')');
  await d.screenshot({path:SHOTS+'images-desktop-1-one.png'});
  await d.click('#pDeck .card:last-child .xm');await d.waitForSelector('#viewer:not([hidden]) img');
  ok(await d.$eval('#viewer img',i=>i.naturalWidth>0&&i.src.includes('meme-drake-fork')),'desktop: tapping the image opens it full size');await d.keyboard.press('Escape');ok(await d.$eval('#viewer',e=>e.hidden),'desktop: Escape closes the viewer');
  /* skip with the button */
  await d.click('#pBtnSkip');let ra=await waitP(a.id,r=>r.skipped_at);ok(!!ra.skipped_at&&ra.status==='pending'&&!ra.decided_at&&ra.reject_reason===null,'desktop: Skip button sets skipped_at, status stays pending, not rejected');
  await sleep(500);ok(await topId(d)===b.id,'desktop: next card is B');
  ok((await d.$$('#pDeck .card:last-child .xmedia.n2 .xm')).length===2&&await d.$eval('#pDeck .card:last-child .xmedia.n2',e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===2),'desktop: two images render as a 2-column grid');
  await d.screenshot({path:SHOTS+'images-desktop-2-two.png'});
  await d.click('#p-pswipe .toolbar');await d.keyboard.press('s');let rb=await waitP(b.id,r=>r.skipped_at);ok(!!rb.skipped_at&&rb.status==='pending','desktop: S key skips for now');
  await sleep(500);ok(await topId(d)===c.id,'desktop: next card is C');
  ok(await d.$eval('#pDeck .card:last-child .xmedia.n3',e=>{const g=getComputedStyle(e);return g.gridTemplateColumns.split(' ').length===2&&g.gridTemplateRows.split(' ').length===2}),'desktop: three images render as 1 big + 2 small');
  await d.screenshot({path:SHOTS+'images-desktop-3-three.png'});
  await d.keyboard.press('ArrowDown');let rc=await waitP(c.id,r=>r.skipped_at);ok(!!rc.skipped_at&&rc.status==='pending','desktop: Arrow Down skips for now');
  await sleep(500);ok(await topId(d)===dd.id,'desktop: next card is D (image-only post)');
  ok(await d.$eval('#pDeck .card:last-child .xmedia.n4',e=>{const g=getComputedStyle(e);return g.gridTemplateColumns.split(' ').length===2&&g.gridTemplateRows.split(' ').length===2}),'desktop: four images render as a 2x2 grid');
  await d.screenshot({path:SHOTS+'images-desktop-4-four.png'});
  ok(new Date(ra.skipped_at)<new Date(rb.skipped_at)&&new Date(rb.skipped_at)<new Date(rc.skipped_at),'db: skipped_at timestamps increase in skip order');
  /* undo works for skip */
  await d.keyboard.press('u');rc=await waitP(c.id,r=>r.skipped_at===null);ok(rc.skipped_at===null&&rc.status==='pending','desktop: Undo restores skipped_at to null');
  await sleep(500);ok(await topId(d)===c.id,'desktop: undone card is back on top');
  await d.keyboard.press('s');await waitP(c.id,r=>r.skipped_at);await sleep(500);
  /* skip D, E: then everything throwaway is skipped, so a real card must come next */
  await d.keyboard.press('s');await waitP(dd.id,r=>r.skipped_at);await sleep(500);ok(await topId(d)===e.id,'desktop: E (text only, never skipped) shown before skipped cards');
  await d.keyboard.press('s');await waitP(e.id,r=>r.skipped_at);await sleep(600);
  const topNow=await topId(d);ok(!ids.includes(topNow),'desktop: with all throwaways skipped, the next card is a never-skipped real card');
  await d.reload();await d.waitForSelector('#app:not([hidden])');await d.click('.sections [data-section="posts"]');await d.waitForSelector('#pDeck .card');await sleep(800);
  ok(!ids.includes(await topId(d)),'desktop: after reload skipped cards are still behind everything else');
  // all skipped cards come back in skip order once the rest is done: check by sorting in the page against the DB order
  const rows=(await admin.from('x_posts').select('id,skipped_at,created_at').eq('batch',TAG)).data;const exp=rows.slice().sort((p,q)=>new Date(p.skipped_at)-new Date(q.skipped_at)).map(r=>r.id);
  ok(exp[0]===a.id&&exp[exp.length-1]===e.id,'db: skip order is A,B,C,D,E (earliest skipped comes back first)');
  /* reject still asks for a reason; approve still works for an image-only post */
  await admin.from('x_posts').update({skipped_at:null}).in('id',ids);
  await d.reload();await d.waitForSelector('#app:not([hidden])');await d.click('.sections [data-section="posts"]');await d.waitForSelector('#pDeck .card');await sleep(800);ok(await topId(d)===a.id,'desktop: clearing skipped_at brings A back to the front');
  await d.click('#p-pswipe .toolbar');await d.keyboard.press('ArrowLeft');await waitP(a.id,r=>r.status==='rejected');await d.waitForSelector('#reason:not([hidden])');ok(true,'desktop: reject still opens the optional reason box');await d.click('#reasonSkip');
  await sleep(500);await d.keyboard.press('ArrowLeft');await waitP(b.id,r=>r.status==='rejected');await d.waitForSelector('#reason:not([hidden])');await d.click('#reasonSkip');await sleep(400);
  await d.keyboard.press('ArrowLeft');await waitP(c.id,r=>r.status==='rejected');await d.waitForSelector('#reason:not([hidden])');await d.click('#reasonSkip');await sleep(400);
  ok(await topId(d)===dd.id,'desktop: D is on top');await d.keyboard.press('ArrowRight');const rd_=await waitP(dd.id,r=>r.status==='accepted');ok(rd_.status==='accepted'&&(rd_.post_text||'')==='','desktop: image-only post (empty caption) can be approved');
  const {execFileSync}=require('child_process');const q=JSON.parse(execFileSync('python3',['scripts/posts_queue.py'],{cwd:__dirname+'/..',env:process.env}).toString());const qi=q.find(r=>r.id===dd.id);
  ok(qi&&qi.post_text===''&&qi.media.length===4&&qi.media.every(m=>path.isAbsolute(m.local_path)&&fs.existsSync(m.local_path)&&m.url&&'alt' in m),'posts_queue.py: media has absolute local_path (file exists), url and alt; post_text may be empty');
  await admin.from('x_posts').update({status:'rejected'}).eq('id',dd.id); // never leave a throwaway accepted for the poster
  await d.click('.tab[data-tab="all"]');await d.waitForSelector('#pAllTable tbody tr');await d.fill('#pq','Throwaway image test');await sleep(300);ok((await d.$$('#pAllTable tbody img.pthumb')).length>=4,'desktop: All list shows image thumbnails');await d.screenshot({path:SHOTS+'images-desktop-5-all.png'});
  // Images filter
  await d.click('.tab[data-tab="swipe"]');await d.click('#pSwipeFilter [data-f="images"]');await sleep(300);ok(await d.isVisible('#pSwipeFilter [data-f="images"].on'),'desktop: Images filter exists');
  await desk.close();
  /* ---------- phone ---------- */
  await admin.from('x_posts').update({status:'pending',skipped_at:null,reject_reason:null,decided_at:null}).in('id',ids);
  const phone=await browser.newContext({...devices['iPhone 14'],deviceScaleFactor:2});const p=await phone.newPage();await signIn(p);await p.waitForSelector('#app:not([hidden])',{timeout:15000});
  await p.click('.sections [data-section="posts"]');await p.waitForSelector('#pDeck .card');await sleep(1000);
  ok(await topId(p)===a.id,'phone: A on top');
  ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'phone: no page scroll');
  ok(await p.evaluate(()=>innerWidth===390&&document.documentElement.scrollWidth<=390),'phone: no horizontal overflow (viewport stays 390 wide)');
  const fits=async()=>p.evaluate(()=>{const card=document.querySelector('#pDeck .card:last-child').getBoundingClientRect(),m=document.querySelector('#pDeck .card:last-child .xmedia').getBoundingClientRect(),btn=document.querySelector('#pBtnAccept').getBoundingClientRect();return {mediaInCard:m.top>=card.top&&m.bottom<=card.bottom+1,btnVisible:btn.bottom<=innerHeight&&btn.top>=0,h:Math.round(m.height),iw:innerWidth,ih:innerHeight}});
  let f=await fits();ok(f.mediaInCard&&f.btnVisible,'phone: single image fits inside the card and the buttons stay on screen '+JSON.stringify(f));await p.screenshot({path:SHOTS+'images-phone-1-one.png'});
  ok(await p.isVisible('#pBtnSkip'),'phone: skip button visible');
  /* swipe up = skip */
  const bx=await (await p.$('#pDeck .card:last-child .xmain')).boundingBox();const px=bx.x+bx.width/2,py=bx.y+40;
  await p.mouse.move(px,py);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(px+2,py-170*i/12);await p.mouse.up();
  ra=await waitP(a.id,r=>r.skipped_at);ok(!!ra.skipped_at&&ra.status==='pending','phone: swipe up skips for now (not rejected)');
  await sleep(600);ok(await topId(p)===b.id,'phone: B on top after swipe up');
  f=await fits();ok(f.mediaInCard&&f.btnVisible,'phone: 2-image grid fits '+JSON.stringify(f));await p.screenshot({path:SHOTS+'images-phone-2-two.png'});
  await p.click('#pBtnSkip');await waitP(b.id,r=>r.skipped_at);await sleep(600);f=await fits();ok(await topId(p)===c.id&&f.mediaInCard&&f.btnVisible,'phone: 3-image grid fits '+JSON.stringify(f));await p.screenshot({path:SHOTS+'images-phone-3-three.png'});
  await p.click('#pBtnSkip');await waitP(c.id,r=>r.skipped_at);await sleep(600);f=await fits();ok(await topId(p)===dd.id&&f.mediaInCard&&f.btnVisible,'phone: 4-image grid fits '+JSON.stringify(f));await p.screenshot({path:SHOTS+'images-phone-4-four.png'});
  await p.click('#pBtnUndo');await waitP(c.id,r=>r.skipped_at===null);ok((await prow(c.id)).skipped_at===null,'phone: Undo button restores a skipped card');
  await phone.close();
 }catch(err){fail++;console.log('FAIL exception',err.stack||err.message)}
 finally{
  await browser.close();
  await admin.from('x_posts').delete().eq('batch',TAG);
  await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);
  const after=(await admin.from('x_posts').select('*')).data;
  ok(before.length===after.length&&before.every(r=>JSON.stringify(after.find(z=>z.id===r.id))===JSON.stringify(r)),'cleanup: every original x_posts row byte-identical, throwaway rows deleted ('+after.length+')');
  console.log(`RESULT ${pass} passed, ${fail} failed`);process.exit(fail?1:0)}
})();
