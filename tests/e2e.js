// End-to-end + RLS tests against the live site. Usage: node tests/e2e.js [baseUrl]
// Creates two temporary users (one allowlisted), never sends email (the OTP request is intercepted; codes come from the admin API),
// restores every row it touches, then deletes the temporary users.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium,devices}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs');
const S=__dirname+'/../.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const URL='https://'+rd('project_ref')+'.supabase.co',ANON=rd('anon'),SR=rd('service_role');
const BASE=process.argv[2]||'https://jyan366.github.io/x-replies/';const SHOTS=__dirname+'/../shots/';
const opt={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(URL,SR,opt);
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const row=async id=>(await admin.from('x_replies').select('*').eq('id',id).single()).data;
const waitRow=async(id,fn,ms=8000)=>{const t=Date.now();let r;while(Date.now()-t<ms){r=await row(id);if(fn(r))return r;await sleep(300)}return r};
(async()=>{
 const ts=Date.now(),PW='Xr!'+ts+'aA';const EA=`xr-test-a-${ts}@example.com`,EB=`xr-test-b-${ts}@example.com`;
 const snap=(await admin.from('x_replies').select('id,status,reply_text,decided_at,pushed_at,pushed_reply_url,push_error')).data;
 ok(snap.length===70,'70 rows before tests ('+snap.length+')');
 const A=(await admin.auth.admin.createUser({email:EA,password:PW,email_confirm:true})).data.user;
 const B=(await admin.auth.admin.createUser({email:EB,password:PW,email_confirm:true})).data.user;
 await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const browser=await chromium.launch();
 try{
 /* ---------- RLS via API ---------- */
 const an=createClient(URL,ANON,opt);
 let x=await an.from('x_replies').select('*');ok(!x.error?x.data.length===0:true,'anon cannot read x_replies');
 x=await an.from('x_replies').update({status:'rejected'}).neq('status','zzz').select();ok(x.error||x.data.length===0,'anon cannot update');
 x=await an.from('x_replies').insert({post_id:'anon-'+ts});ok(!!x.error,'anon cannot insert');
 x=await an.rpc('x_replies_is_admin');ok(!!x.error||x.data===false,'anon is not admin');
 const cb=createClient(URL,ANON,opt);await cb.auth.signInWithPassword({email:EB,password:PW});
 x=await cb.from('x_replies').select('*');ok(!x.error&&x.data.length===0,'non-allowlisted user reads 0 rows');
 x=await cb.from('x_replies').update({status:'rejected'}).neq('status','zzz').select();ok(!!x.error||x.data.length===0,'non-allowlisted user cannot update');
 x=await cb.from('x_replies_admins').insert({user_id:B.id});ok(!!x.error,'non-allowlisted user cannot allowlist self');
 x=await cb.rpc('x_replies_is_admin');ok(x.data===false,'non-allowlisted user is_admin false');
 const ca=createClient(URL,ANON,opt);await ca.auth.signInWithPassword({email:EA,password:PW});
 x=await ca.from('x_replies').select('id');ok(x.data&&x.data.length===70,'allowlisted user reads all 70');
 x=await ca.from('x_replies').insert({post_id:'a-'+ts});ok(!!x.error,'allowlisted user cannot insert');
 x=await ca.from('x_replies').delete().eq('id',snap[0].id).select();ok(!!x.error||x.data.length===0,'allowlisted user cannot delete');
 x=await ca.from('x_replies').update({pushed_reply_url:'https://evil'}).eq('id',snap[0].id).select();ok(!!x.error,'allowlisted user cannot write push columns');
 x=await ca.from('x_replies_admins').select('*');ok(!!x.error||x.data.length===0,'admins table not readable by clients');

 /* ---------- UI helpers ---------- */
 async function signIn(page,email){
  await page.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));// never send real email in tests
  await page.goto(BASE);await page.waitForSelector('#auth:not([hidden])');
  await page.fill('#email',email);await page.click('#sendBtn');await page.waitForSelector('#codeForm:not([hidden])');
  const {data}=await admin.auth.admin.generateLink({type:'magiclink',email});
  await page.fill('#code',data.properties.email_otp);
 }
 const topId=p=>p.$eval('#deck .card:last-child',e=>e.dataset.id);
 async function drag(page,dx){const b=await (await page.$('#deck .card:last-child .post-body')).boundingBox();const x=b.x+b.width/2,y=b.y+Math.min(40,b.height/2);
  await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=12;i++)await page.mouse.move(x+dx*i/12,y+3*i/12);await page.mouse.up();await sleep(500)}

 /* ---------- phone ---------- */
 const phone=await browser.newContext({...devices['iPhone 14'],deviceScaleFactor:2});const p=await phone.newPage();
 await p.goto(BASE);await p.waitForSelector('#auth:not([hidden])');await p.screenshot({path:SHOTS+'phone-0-signin.png'});
 await signIn(p,EA);await p.waitForSelector('#app:not([hidden])',{timeout:15000});ok(true,'phone: signed in with emailed-style code');
 await p.waitForSelector('#deck .card');await sleep(800);
 ok(await p.textContent('#swipeLeft')==='70','phone: 70 pending shown');
 const noScroll=await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1);ok(noScroll,'phone: no page scroll');
 await p.screenshot({path:SHOTS+'phone-1-swipe.png'});
 const id1=await topId(p);const EDIT='Test edit '+ts;
 await p.fill('#deck .card:last-child .reply',EDIT);await drag(p,260);
 let r1=await waitRow(id1,r=>r.status==='accepted');ok(r1.status==='accepted'&&r1.reply_text===EDIT,'phone: swipe right accepts with edited reply');
 const id2=await topId(p);ok(id2!==id1,'phone: next card shown');await drag(p,-260);
 let r2=await waitRow(id2,r=>r.status==='rejected');ok(r2.status==='rejected','phone: swipe left rejects');
 ok(await p.textContent('#swipeLeft')==='68','phone: pending count 68');
 await p.click('#btnUndo');r2=await waitRow(id2,r=>r.status==='pending');ok(r2.status==='pending'&&!r2.decided_at,'phone: undo returns post to pending');
 await sleep(400);ok(await topId(p)===id2,'phone: undone card is back on top');
 await p.click('#swipeFilter [data-f="build"]');await sleep(300);const bc=await p.textContent('#swipeLeft');ok(+bc>0&&+bc<69,'phone: Builds filter ('+bc+')');
 await p.click('#swipeFilter [data-f="all"]');
 await p.click('.tab[data-tab="queue"]');await p.waitForSelector('.qcard');
 ok((await p.$$('.qcard')).length===1,'phone: queue shows the accepted post');
 ok(await p.$eval('.qcard .reply',e=>e.value)===EDIT,'phone: queue shows edited reply');
 await p.screenshot({path:SHOTS+'phone-2-queue.png'});
 const EDIT2=EDIT+' v2';await p.fill('.qcard .reply',EDIT2);await p.click('.title-group h2');r1=await waitRow(id1,r=>r.reply_text===EDIT2);ok(r1.reply_text===EDIT2,'phone: queue edit saves');
 await p.reload();await p.waitForSelector('#app:not([hidden])');await p.click('.tab[data-tab="queue"]');await p.waitForSelector('.qcard');
 ok(await p.$eval('.qcard .reply',e=>e.value)===EDIT2,'phone: edit persists after reload (session kept)');
 await p.click('.tab[data-tab="all"]');await p.waitForSelector('#allTable tbody tr');
 ok((await p.$$('#allTable tbody tr')).length===70,'phone: All shows 70');
 await p.click('#statusFilter [data-s="accepted"]');ok((await p.$$('#allTable tbody tr')).length===1,'phone: Accepted filter shows 1');
 await p.click('#statusFilter [data-s="all"]');await p.screenshot({path:SHOTS+'phone-3-all.png'});
 const handle=(await row(id2)).author_handle;await p.fill('#q',handle);await sleep(200);ok((await p.$$('#allTable tbody tr')).length>=1,'phone: search by handle');
 await p.click('#allTable tbody tr');await p.waitForSelector('#sheet:not([hidden])');await sleep(300);await p.screenshot({path:SHOTS+'phone-4-detail.png'});
 await p.click('#sheet .status-pick [data-s="rejected"]');r2=await waitRow(id2,r=>r.status==='rejected');ok(r2.status==='rejected','phone: change status from detail sheet');
 await p.click('#sheetClose');await p.fill('#q','');
 await p.click('.tab[data-tab="queue"]');await p.waitForSelector('.qcard');await p.click('.qcard [data-a="pending"]');
 r1=await waitRow(id1,r=>r.status==='pending');ok(r1.status==='pending','phone: queue Back to pending');
 await phone.close();

 /* ---------- desktop ---------- */
 const desk=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});const d=await desk.newPage();
 await signIn(d,EA);await d.waitForSelector('#app:not([hidden])',{timeout:15000});await d.waitForSelector('#deck .card');await sleep(800);
 await d.screenshot({path:SHOTS+'desktop-1-swipe.png'});
 ok(await d.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'desktop: no page scroll');
 const k1=await topId(d);await d.keyboard.press('ArrowRight');let rk=await waitRow(k1,r=>r.status==='accepted');ok(rk.status==='accepted','desktop: → accepts');
 const k2=await topId(d);await d.keyboard.press('ArrowLeft');let rk2=await waitRow(k2,r=>r.status==='rejected');ok(rk2.status==='rejected','desktop: ← rejects');
 await sleep(300);await d.keyboard.press('u');rk2=await waitRow(k2,r=>r.status==='pending');ok(rk2.status==='pending','desktop: U undoes');
 await d.click('.tab[data-tab="queue"]');await d.waitForSelector('.qcard');await sleep(300);await d.screenshot({path:SHOTS+'desktop-2-queue.png'});
 await d.click('.qcard [data-a="rejected"]');rk=await waitRow(k1,r=>r.status==='rejected');ok(rk.status==='rejected','desktop: queue Reject');
 await d.click('.tab[data-tab="all"]');await d.waitForSelector('#allTable tbody tr');await sleep(300);await d.screenshot({path:SHOTS+'desktop-3-all.png'});
 await d.click('#allTable tbody tr');await d.waitForSelector('#sheet:not([hidden])');await sleep(300);await d.screenshot({path:SHOTS+'desktop-4-detail.png'});
 await desk.close();

 /* ---------- non-allowlisted user in the UI ---------- */
 const nb=await browser.newContext({...devices['iPhone 14']});const n=await nb.newPage();await signIn(n,EB);
 await n.waitForSelector('#denied:not([hidden])',{timeout:15000});ok(true,'non-allowlisted user sees No access screen');await n.screenshot({path:SHOTS+'phone-5-no-access.png'});await nb.close();
 }catch(e){fail++;console.log('FAIL exception',e.message)}
 finally{
  await browser.close();
  // restore every row exactly as it was
  const now=(await admin.from('x_replies').select('id,status,reply_text,decided_at,pushed_at,pushed_reply_url,push_error')).data;const m=new Map(snap.map(s=>[s.id,s]));let fixed=0;
  for(const r of now){const s=m.get(r.id);if(!s)continue;if(['status','reply_text','decided_at','pushed_at','pushed_reply_url','push_error'].some(k=>r[k]!==s[k])){await admin.from('x_replies').update({status:s.status,reply_text:s.reply_text,pushed_at:s.pushed_at,pushed_reply_url:s.pushed_reply_url,push_error:s.push_error}).eq('id',r.id);fixed++}}
  await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);await admin.auth.admin.deleteUser(B.id);
  const fin=(await admin.from('x_replies').select('status')).data;
  console.log(`restored ${fixed} rows; final pending ${fin.filter(r=>r.status==='pending').length}/${fin.length}; test users deleted`);
  console.log(`RESULT ${pass} passed, ${fail} failed`);process.exit(fail?1:0)}
})();
