// Mobile multi-image viewer test (390x844, touch). Usage: node tests/viewer_mobile.js [baseUrl]   (default: live site). Temporary allowlisted user, read-only on rows; checks rows are unchanged apart from concurrent activity.
const T='/workspace/x-replies-tools/node_modules/';
const {chromium}=require(T+'playwright');const {createClient}=require(T+'@supabase/supabase-js');const fs=require('fs');
const S='/workspace/x-replies/.secrets/',rd=f=>fs.readFileSync(S+f,'utf8').trim();
const URL='https://'+rd('project_ref')+'.supabase.co',SR=rd('service_role');
const BASE=process.argv[2]||'http://localhost:8765/';const OUT=__dirname+'/../shots/';
const admin=createClient(URL,SR,{auth:{persistSession:false,autoRefreshToken:false}});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const IRISH='2261cbd7-8022-49bf-9e44-0b1cb19d135e';
(async()=>{
 const ts=Date.now(),EA=`xr-viewer-test-${ts}@example.com`;
 const snap=async()=>JSON.stringify([(await admin.from('x_posts').select('id,status,skipped_at,post_text').order('id')).data,(await admin.from('x_replies').select('id,status,reply_text').order('id')).data]);
 const before=await snap();
 const A=(await admin.auth.admin.createUser({email:EA,email_confirm:true})).data.user;await admin.from('x_replies_admins').insert({user_id:A.id,note:'temporary test user'});
 const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome'});const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const cdp=await ctx.newCDPSession(p);
  async function swipe(x0,y0,x1,y1,steps=12){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});for(let k=1;k<=steps;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*k/steps,y:y0+(y1-y0)*k/steps}]});await sleep(16)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(350)}
  await p.route('**/auth/v1/otp**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));await p.goto(BASE);await p.waitForSelector('#auth:not([hidden])');
  await p.fill('#email',EA);await p.click('#sendBtn');await p.waitForSelector('#codeForm:not([hidden])');const {data}=await admin.auth.admin.generateLink({type:'magiclink',email:EA});await p.fill('#code',data.properties.email_otp);
  await p.waitForSelector('#app:not([hidden])',{timeout:15000});
  await p.click('.sections [data-section="posts"]');await p.waitForSelector('#pDeck .card');await sleep(800);
  // find the Irish post in the deck without deciding anything: use All > Grid
  await p.click('.tab[data-tab="all"]');await p.click('#pViewToggle [data-v="grid"]');await p.waitForSelector('#pAllGrid .pq');await sleep(800);
  const card=`#pAllGrid .pq[data-id="${IRISH}"]`;
  ok(!!(await p.$(card)),'grid: Irish translator card present in All grid');
  const tiles=await p.$$(card+' .xm');ok(tiles.length===4,'grid: card shows 4 tiles ('+tiles.length+')');
  ok(await p.$eval(card+' .xmedia',e=>e.classList.contains('n4')),'grid: card uses 2x2 layout');
  const more=await p.$eval(card+' .xm .more',e=>e.textContent).catch(()=>null);ok(more==='+2','grid: 4th tile shows +2 ('+more+')');
  await p.$(card).then(c=>c.scrollIntoViewIfNeeded());await sleep(300);
  await p.screenshot({path:OUT+'card-plus2.png'});
  const five=await p.$$eval('#pAllGrid .pq .xmedia',els=>els.map(e=>[+e.dataset.n,e.querySelector('.more')?.textContent||'']).filter(x=>x[0]>4));console.log('  cards with >4 images:',JSON.stringify(five));
  // tap 4th tile -> viewer at image 4
  await p.tap(card+' .xm[data-mi="3"]');await p.waitForSelector('#viewer:not([hidden])');await sleep(500);
  const vc=()=>p.$eval('#viewer .vcount',e=>e.textContent.trim()).catch(()=>null);
  ok(await vc()==='4 / 6','viewer: tapping 4th tile opens at 4 / 6 ('+await vc()+')');
  ok(await p.$$eval('#viewer .vdots i',e=>e.length)===6,'viewer: 6 dots');
  ok(await p.$eval('#viewer .vdots i.on',e=>[...e.parentNode.children].indexOf(e))===3,'viewer: 4th dot active');
  await swipe(300,420,80,420);ok(await vc()==='5 / 6','viewer: swipe left -> 5 / 6 ('+await vc()+')');
  ok(await p.$eval('#viewer img',i=>i.src.includes('irish-translator-5')),'viewer: image 5 loaded');
  await swipe(300,420,80,420);ok(await vc()==='6 / 6','viewer: swipe left -> 6 / 6 ('+await vc()+')');
  await swipe(300,420,80,420);ok(await vc()==='1 / 6','viewer: swipe left past end wraps to 1 / 6 ('+await vc()+')');
  await swipe(90,420,310,420);ok(await vc()==='6 / 6','viewer: swipe right -> 6 / 6 ('+await vc()+')');
  await p.tap('#viewer .prev');await sleep(300);ok(await vc()==='5 / 6','viewer: prev arrow -> 5 / 6 ('+await vc()+')');
  await p.tap('#viewer .next');await sleep(300);ok(await vc()==='6 / 6','viewer: next arrow -> 6 / 6 ('+await vc()+')');
  await p.keyboard.press('ArrowLeft');await sleep(300);ok(await vc()==='5 / 6','viewer: keyboard left -> 5 / 6 ('+await vc()+')');
  await p.keyboard.press('ArrowRight');await sleep(300);ok(await vc()==='6 / 6','viewer: keyboard right -> 6 / 6 ('+await vc()+')');
  await p.screenshot({path:OUT+'viewer-irish-mobile.png'});
  ok(await p.evaluate(()=>document.body.classList.contains('viewer-open')),'viewer: body scroll locked while open');
  // small drag should not change image nor close
  await swipe(200,420,180,425);ok(!(await p.$eval('#viewer',e=>e.hidden))&&await vc()==='6 / 6','viewer: tiny drag keeps viewer open on same image');
  await p.tap('#viewer .vclose');await sleep(300);ok(await p.$eval('#viewer',e=>e.hidden),'viewer: X closes');
  // reopen at first image by tapping tile 1, swipe down closes
  await p.tap(card+' .xm[data-mi="0"]');await p.waitForSelector('#viewer:not([hidden])');await sleep(400);ok(await vc()==='1 / 6','viewer: tapping 1st tile opens at 1 / 6 ('+await vc()+')');
  await swipe(195,350,195,560);ok(await p.$eval('#viewer',e=>e.hidden),'viewer: swipe down closes');
  // reopen, Escape closes
  await p.tap(card+' .xm[data-mi="1"]');await p.waitForSelector('#viewer:not([hidden])');await sleep(300);ok(await vc()==='2 / 6','viewer: tapping 2nd tile opens at 2 / 6');
  await p.keyboard.press('Escape');ok(await p.$eval('#viewer',e=>e.hidden),'viewer: Escape closes');
  // single-image post viewer: no counter
  const one=await p.$('#pAllGrid .pq .xmedia.n1 .xm');
  if(one){await one.scrollIntoViewIfNeeded();await one.tap();await p.waitForSelector('#viewer:not([hidden])');await sleep(300);ok(!(await p.$('#viewer .vcount'))&&!(await p.$('#viewer .vdots')),'viewer: single image has no counter/dots');await swipe(195,350,195,560);ok(await p.$eval('#viewer',e=>e.hidden),'viewer: swipe down closes single image');}

  // ---- Posts swipe deck: viewer swipe must not decide the card
  await p.click('.tab[data-tab="swipe"]');await p.click('#pSwipeFilter [data-f="images"]');await p.waitForSelector('#pDeck .card');await sleep(800);
  const top=()=>p.$eval('#pDeck .card:last-child',e=>e.dataset.id);
  const top0=await top();const st0=(await admin.from('x_posts').select('status,skipped_at').eq('id',top0).single()).data;
  const xm=await p.$('#pDeck .card:last-child .xm');
  if(xm){await xm.tap();await p.waitForSelector('#viewer:not([hidden])');await sleep(400);
   await swipe(320,420,60,420);await swipe(60,420,320,420);await swipe(195,300,195,380);
   ok(!(await p.$eval('#viewer',e=>e.hidden)),'deck: viewer still open after horizontal swipes and short down drag');
   await swipe(195,300,195,600);ok(await p.$eval('#viewer',e=>e.hidden),'deck: swipe down closes viewer');
   await sleep(600);const st1=(await admin.from('x_posts').select('status,skipped_at').eq('id',top0).single()).data;
   ok(await top()===top0&&st1.status===st0.status&&st1.skipped_at===st0.skipped_at,'deck: viewer swipes did not accept/reject/skip the top post card');
  } else ok(false,'deck: top image card has media');
  // deck still swipes normally? skip that to avoid status writes; check pointer handlers still attached by dragging below threshold
  const box=await p.$eval('#pDeck .card:last-child .xpost .xh',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x,y:box.y}]});for(let k=1;k<=6;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+k*8,y:box.y}]});await sleep(16)}
  const tf=await p.$eval('#pDeck .card:last-child',e=>e.style.transform);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(400);
  ok(/translate/.test(tf),'deck: card still follows a horizontal drag after viewer use ('+tf+')');ok(await top()===top0,'deck: short drag did not decide');

  // ---- Replies tab media viewer still works
  await p.click('.sections [data-section="replies"]');await sleep(800);
  let rm=await p.$('#deck .card:last-child .mitem');
  if(!rm){await p.click('#swipeFilter [data-f="all"]');await sleep(500);rm=await p.$('#deck .card:last-child .mitem')}
  if(rm){await rm.tap();await sleep(600);ok(!(await p.$eval('#viewer',e=>e.hidden)),'replies: tap media opens viewer');ok(!(await p.$eval('#viewer',e=>e.classList.contains('gallery'))),'replies: viewer keeps its own look (no gallery class)');
   await p.screenshot({path:OUT+'replies-viewer.png'});
   await p.tap('#viewer .vclose');await sleep(300);ok(await p.$eval('#viewer',e=>e.hidden),'replies: X closes viewer');}
  else console.log('  note: no replies card with media on top; checking replies queue');
  // Replies queue thumbs
  await p.click('.tab[data-tab="queue"]');await sleep(800);
  // Posts queue grid card
  await p.click('.sections [data-section="posts"]');await p.click('.tab[data-tab="queue"]');await sleep(800);
  const qc=await p.$(`#pQueueList .pq[data-id="${IRISH}"]`);
  if(qc){ok(await qc.$eval('.xm .more',e=>e.textContent).catch(()=>null)==='+2','posts queue: Irish card shows +2');await qc.$eval('.xm[data-mi="3"]',e=>e.click());await p.waitForSelector('#viewer:not([hidden])');await sleep(400);ok(await vc()==='4 / 6','posts queue: viewer opens at tapped image');await p.tap('#viewer .vclose');}
  else console.log('  note: Irish post not in Posts queue (status '+(await admin.from('x_posts').select('status').eq('id',IRISH).single()).data.status+')');
  console.log('console/page errors:',errors.length?errors.join(' | '):'none');
 } finally {
  await browser.close();
  await admin.from('x_replies_admins').delete().eq('user_id',A.id);await admin.auth.admin.deleteUser(A.id);
  const after=await snap();ok(after===before,'db: no x_posts / x_replies status or text changed');
  console.log(`RESULT ${pass} passed, ${fail} failed`);
 }
})().catch(e=>{console.error(e);process.exit(1)});
