// Read-only check of media previews on the live site. Signs in with a temporary allowlisted user (no email sent), opens media,
// never swipes or edits. Deletes the temp user at the end.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium,devices}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs');
const S=__dirname+'/../.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const U='https://'+rd('project_ref')+'.supabase.co',ANON=rd('anon');
const admin=createClient(U,rd('service_role'),{auth:{persistSession:false}});
const BASE=process.argv[2]||'https://jyan366.github.io/x-replies/',SHOTS=__dirname+'/../shots/';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};
(async()=>{
 const ts=Date.now(),email=`xr-test-m-${ts}@example.com`,PW='Xr!'+ts+'aA';
 const A=(await admin.auth.admin.createUser({email,password:PW,email_confirm:true})).data.user;
 await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const rows=(await admin.from('x_replies').select('id,post_id,status,media,reply_text,decided_at').order('posted_at',{ascending:false})).data;
 const withMedia=rows.filter(r=>r.media&&r.media.length);
 const pend=rows.filter(r=>r.status==='pending'&&r.media&&r.media.length);
 const video=pend.find(r=>r.media.some(m=>m.type==='video')),multi=pend.find(r=>r.media.length>1),quoted=rows.find(r=>r.media&&r.media.some(m=>m.source==='quoted'));
 console.log('rows',rows.length,'with media',withMedia.length,'pending with media',pend.length);
 const b=await chromium.launch();
 async function signIn(p){await p.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await p.goto(BASE);await p.waitForSelector('#auth:not([hidden])');await p.fill('#email',email);await p.click('#sendBtn');await p.waitForSelector('#codeForm:not([hidden])');
  const {data}=await admin.auth.admin.generateLink({type:'magiclink',email});await p.fill('#code',data.properties.email_otp);await p.waitForSelector('#app:not([hidden])',{timeout:15000});await p.waitForSelector('#deck .card')}
 const imgOk=p=>p.$$eval('img[src*="twimg.com"]',els=>els.length&&els.every(e=>e.complete&&e.naturalWidth>0));
 try{
  for(const [name,ctx] of [['phone',await b.newContext({...devices['iPhone 14'],deviceScaleFactor:2})],['desktop',await b.newContext({viewport:{width:1440,height:900}})]]){
   const p=await ctx.newPage();await signIn(p);await p.waitForTimeout(1500);
   // find a pending card with media on top by checking deck; if top has none, report position
   let topId=await p.$eval('#deck .card:last-child',e=>e.dataset.id);const topRow=rows.find(r=>r.id===topId);
   ok(!!(topRow.media&&topRow.media.length)===!!(await p.$('#deck .card:last-child .media')),name+': top swipe card media shown iff row has media');
   if(topRow.media&&topRow.media.length){const h=await p.$eval('#deck .card:last-child .media',e=>e.getBoundingClientRect().height);ok(h>=90,name+': swipe media height '+Math.round(h)+'px');
     const tb=await p.$eval('#deck .card:last-child .post-body',e=>e.getBoundingClientRect().height);ok(tb>=50,name+': post text area height '+Math.round(tb)+'px');
     await p.waitForTimeout(800);await p.screenshot({path:SHOTS+`media-${name}-1-swipe-media.png`});
     await p.$eval('#deck .card:last-child .mitem',e=>e.click());await p.waitForTimeout(1200);
     ok(!(await p.$eval('#viewer',e=>e.hidden)),name+': tap media on swipe card opens viewer');
     await p.screenshot({path:SHOTS+`media-${name}-1b-swipe-viewer.png`});
     await p.click('#viewer .vclose');
     ok((await admin.from('x_replies').select('status').eq('id',topId).single()).data.status===topRow.status,name+': tapping media did not swipe the card');
   }
   ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),name+': no page scroll on swipe tab');
   await p.screenshot({path:SHOTS+`media-${name}-1-swipe-top.png`});
   // open via detail sheet a specific row with media
   await p.click('.tab[data-tab="all"]');await p.waitForSelector('#allTable tbody tr');
   for(const [label,r] of [['video',video],['multi',multi],['quoted',quoted]]){
     if(!r)continue;
     await p.fill('#q','');await p.$eval(`#allTable tbody tr[data-id="${r.id}"]`,tr=>tr.click());
     await p.waitForSelector('#sheet:not([hidden])');await p.waitForTimeout(1200);
     const n=await p.$$eval('#sheet .mitem',e=>e.length);ok(n===Math.min(r.media.length,4),`${name}: sheet shows ${n} media for ${label} row (has ${r.media.length})`);
     await p.screenshot({path:SHOTS+`media-${name}-2-sheet-${label}.png`});
     await p.$eval('#sheet .mitem',e=>e.click());await p.waitForSelector('#viewer:not([hidden])');await p.waitForTimeout(1500);
     if(label==='video'){const v=await p.$('#viewer video');ok(!!v,name+': video plays inline in viewer');}
     else ok(!!(await p.$('#viewer img')),name+': image enlarged in viewer');
     await p.screenshot({path:SHOTS+`media-${name}-3-viewer-${label}.png`});
     await p.click('#viewer .vclose');await p.click('#sheetClose');
   }
   await p.click('.tab[data-tab="queue"]');await p.waitForTimeout(1500);
   const thumbs=await p.$$eval('.qcard .mthumbs',e=>e.length);const qacc=rows.filter(r=>r.status==='accepted');const qmedia=qacc.filter(r=>r.media&&r.media.length).length;
   ok(thumbs===qmedia,`${name}: queue thumbs on ${thumbs} of ${qacc.length} queued items (${qmedia} have media)`);
   await p.screenshot({path:SHOTS+`media-${name}-4-queue.png`});
   // swipe deck: screenshot the first pending-with-media card via filter? just count media in deck
   await ctx.close();
  }
 }catch(e){fail++;console.log('FAIL exception',e.stack)}
 finally{await b.close();await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);
  console.log(`RESULT ${pass} passed, ${fail} failed`)}
})();
