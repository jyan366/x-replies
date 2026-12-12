/* Posts tab: Jake's own post drafts, previewed as they will look on his X profile. Loaded before app.js; app.js calls XP.init(core). */
window.XP=(()=>{
'use strict';
let K=null,viewMode=(()=>{try{return localStorage.getItem('xr-posts-all-view')==='grid'?'grid':'list'}catch(e){return'list'}})(),rows=[],swipeF='all',statusF='all',query='',undoStack=[],front=[],drafts={},busy=false,editing=null;
const ME=()=>Object.assign({name:'Jake Ryan',handle:'jakeryanirl',avatar:'',verified:true},(window.XR_CONFIG||{}).ME||{});
const BADGE='<svg class="vbadge" viewBox="0 0 24 24" role="img" aria-label="Verified"><path fill="#1d9bf0" stroke="none" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"/></svg>';
const XI={
 reply:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5z"/></svg>',
 repost:'<svg viewBox="0 0 24 24"><path d="M4 11V9a3 3 0 0 1 3-3h11M15 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3"/></svg>',
 like:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 views:'<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
 save:'<svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-4-5 4V4z"/></svg>',
 share:'<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>',
 dots:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>'
};
const textOf=r=>drafts[r.id]??r.post_text??r.text??'';
const cnt=s=>[...s].length;
const srcInfo=u=>{const m=/x\.com\/([^/]+)\/status\//.exec(u||'');return m?{label:'@'+m[1]+"'s post",ok:true}:{label:u?'Trend page on X':'',ok:!!u}};
const imgs=r=>Array.isArray(r.media)?r.media.filter(m=>m&&m.url):[];
function mediaGrid(r){
  const all=imgs(r),m=all.slice(0,4);if(!m.length)return'';
  return `<div class="xmedia n${m.length}" data-n="${all.length}">`+m.map((x,i)=>`<button type="button" class="xm" data-mi="${i}" aria-label="Open image ${i+1} of ${all.length} full size"><img src="${K.esc(x.url)}" alt="${K.esc(x.alt||'')}" loading="lazy" draggable="false">${i===3&&all.length>4?`<i class="more">+${all.length-4}</i>`:''}</button>`).join('')+'</div>'}
/* Full-screen image viewer: swipe left/right (touch or mouse) or arrow buttons / keyboard to move, swipe down or X to close. */
let VG=null,vgMoved=false;
function viewerClose(){const V=K.$('#viewer');V.hidden=true;V.innerHTML='';V.classList.remove('gallery');VG=null;document.body.classList.remove('viewer-open')}
function viewerGo(i){if(!VG)return;const n=VG.m.length;openImg(VG.r,((i%n)+n)%n)}
function openImg(r,i){
  const m=imgs(r),V=K.$('#viewer');if(!m.length)return;i=((i%m.length)+m.length)%m.length;const x=m[i];VG={r,i,m};
  V.innerHTML=`<button class="vclose" aria-label="Close">${K.ICON.close}</button>${m.length>1?`<button class="vnav prev" aria-label="Previous image">‹</button><button class="vnav next" aria-label="Next image">›</button><span class="vcount" aria-live="polite">${i+1} / ${m.length}</span>`:''}
  <div class="vstage"><img src="${K.esc(x.url)}" alt="${K.esc(x.alt||'')}" draggable="false"></div><div class="vfoot">${m.length>1?`<div class="vdots" aria-hidden="true">${m.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>`:''}<span>${K.esc(x.alt||'')}</span></div>`;
  V.hidden=false;V.classList.add('gallery');document.body.classList.add('viewer-open');
  V.onclick=e=>{if(vgMoved){vgMoved=false;return}if(e.target===V||e.target.classList.contains('vstage'))viewerClose()};
  V.querySelector('.vclose').onclick=e=>{e.stopPropagation();viewerClose()};
  const pv=V.querySelector('.prev'),nx=V.querySelector('.next');if(pv){pv.onclick=e=>{e.stopPropagation();viewerGo(i-1)};nx.onclick=e=>{e.stopPropagation();viewerGo(i+1)}}
  [m[i+1],m[i-1]].forEach(y=>{if(y){const im=new Image();im.src=y.url}});
}
function bindViewerGestures(){
  const V=K.$('#viewer');let pid=null,sx=0,sy=0,dx=0,dy=0,mode=null,t0=0;
  const img=()=>V.querySelector('.vstage img');
  const reset=()=>{const im=img();if(im){im.style.transition='transform .18s ease,opacity .18s ease';im.style.transform='';im.style.opacity=''}V.style.transition='background .18s ease';V.style.background=''};
  /* Keep every pointer/touch event inside the viewer so the swipe deck underneath never sees it. */
  ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','touchcancel','mousedown','mousemove','mouseup','click'].forEach(t=>V.addEventListener(t,e=>e.stopPropagation(),{passive:t!=='touchmove'}));
  V.addEventListener('pointerdown',e=>{if(!V.classList.contains('gallery')||e.button>0||e.target.closest('.vnav,.vclose,a'))return;pid=e.pointerId;sx=e.clientX;sy=e.clientY;dx=dy=0;mode=null;t0=Date.now();vgMoved=false});
  V.addEventListener('pointermove',e=>{if(pid!==e.pointerId)return;dx=e.clientX-sx;dy=e.clientY-sy;
    if(!mode){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;mode=Math.abs(dx)>Math.abs(dy)?'x':dy>0?'down':'scroll';vgMoved=true;try{V.setPointerCapture(pid)}catch(_){}}
    const im=img();if(!im)return;im.style.transition='none';
    if(mode==='x'){const multi=VG&&VG.m.length>1;im.style.transform=`translateX(${multi?dx:dx*.2}px)`}
    else if(mode==='down'){im.style.transform=`translateY(${dy}px) scale(${Math.max(.8,1-dy/1200)})`;im.style.opacity=String(Math.max(.4,1-dy/500));V.style.transition='none';V.style.background=`rgba(5,12,26,${Math.max(.3,.92-dy/600)})`}});
  const end=e=>{if(pid!==e.pointerId)return;pid=null;if(!mode){return}const m0=mode;mode=null;if(e.type==='pointercancel'){reset();return}
    const fast=Date.now()-t0<300,W=V.clientWidth;
    if(m0==='x'&&VG&&VG.m.length>1&&(Math.abs(dx)>Math.min(60,W*.18)||(fast&&Math.abs(dx)>25))&&Math.abs(dx)>Math.abs(dy)){viewerGo(VG.i+(dx<0?1:-1));return}
    if(m0==='down'&&(dy>90||(fast&&dy>40))){viewerClose();V.style.background='';return}
    reset();setTimeout(()=>{vgMoved=false},350)};
  V.addEventListener('pointerup',end);V.addEventListener('pointercancel',end);
}
function bindMedia(scope,r){scope.querySelectorAll('.xm').forEach(b=>{b.onclick=e=>{e.stopPropagation();openImg(r,+b.dataset.mi)};b.addEventListener('pointerdown',e=>e.stopPropagation())})}
const hasImg=r=>imgs(r).length>0;
const noMedia=r=>!r.media_note||/^(none|text|no media|n\/a)$/i.test(r.media_note.trim());
const pill=r=>r.status==='error'?'<span class="pill error">Failed</span>':`<span class="pill ${r.status}">${r.status==='pushed'?'Posted':r.status[0].toUpperCase()+r.status.slice(1)}</span>`;
function avatarHTML(){const m=ME(),ini=(m.name.split(/\s+/).map(w=>w[0]).slice(0,2).join('')||'?').toUpperCase();
  return m.avatar?`<img class="av xav-img" src="${K.esc(m.avatar)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=&quot;av xav-img&quot;>${K.esc(ini)}</div>'">`:`<div class="av xav-img">${K.esc(ini)}</div>`}
function xpost(r,o={}){
  const m=ME(),txt=textOf(r);
  return `<div class="xpost${o.compact?' compact':''}"><div class="xav">${avatarHTML()}</div><div class="xmain">
   <div class="xh"><span class="xn">${K.esc(m.name)}</span>${m.verified?BADGE:''}<span class="xu">@${K.esc(m.handle)}</span><span class="xd">· now</span><span class="xdots">${XI.dots}</span></div>
   <div class="xtext" data-id="${r.id}" ${o.edit?'tabindex="0" role="textbox" aria-label="Post text, tap to edit" title="Tap to edit"':''}>${K.esc(txt)||(hasImg(r)?'<span class="muted">Add a caption (optional)</span>':'<span class="muted">Empty post</span>')}</div>
   ${mediaGrid(r)}
   <div class="xicons" aria-hidden="true"><span>${XI.reply}</span><span>${XI.repost}</span><span>${XI.like}</span><span>${XI.views}</span><span class="r"><i>${XI.save}</i><i>${XI.share}</i></span></div>
  </div></div>`}
function trendBox(r){
  const si=srcInfo(r.trend_source_url);
  return `<div class="trendbox">
   <div class="tb-row"><span class="tb-k">Trend</span><span class="tb-v"><b>${K.esc(r.trend||'')}</b></span></div>
   ${si.ok?`<div class="tb-row"><span class="tb-k">Source</span><span class="tb-v"><a href="${K.esc(r.trend_source_url)}" target="_blank" rel="noopener">${K.esc(si.label)} ${K.ICON.x}</a></span></div>`:''}
   ${r.why?`<div class="tb-row"><span class="tb-k">Why</span><span class="tb-v">${K.esc(r.why)}</span></div>`:''}
   ${r.broad_alt?`<div class="tb-row altrow"><span class="tb-k">Broad</span><span class="tb-v">${K.esc(r.broad_alt.replace(/^Broad version:\s*/i,''))}</span></div>`:''}
   ${noMedia(r)?'':`<div class="mnote">${K.ICON.media}<span><b>Needs:</b> ${K.esc(r.media_note)}</span></div>`}
  </div>`}
const audChip=r=>r.audience==='amazon'?'<span class="chip aud amazon" title="Amazon / eCom niche">Amazon</span>':r.audience==='broad'?'<span class="chip aud broad" title="Broad viral">Broad</span>':'';
const chipRow=r=>`${audChip(r)}<span class="chip build">${K.esc(r.trend||'Trend')}</span>${hasImg(r)?`<span class="chip img">${K.ICON.media}${imgs(r).length>1?imgs(r).length+' images':'Image'}</span>`:''}${noMedia(r)?'':`<span class="chip warn">${K.ICON.media}Needs media</span>`}`;

/* ---------- data ---------- */
async function load(){
  const {data,error}=await K.sb.from('x_posts').select('*').order('created_at',{ascending:true}).order('id');
  if(error){K.toast('Could not load posts: '+error.message);return}
  rows=data;
}
async function save(id,patch){
  const {data,error}=await K.sb.from('x_posts').update(patch).eq('id',id).select();
  if(error||!data||!data.length){K.toast('Save failed'+(error?': '+error.message:''));return null}
  const i=rows.findIndex(r=>r.id===id);if(i>=0)rows[i]=data[0];return data[0];
}
function counts(active){
  const c={pending:0,accepted:0,pushed:0,rejected:0,error:0};rows.forEach(r=>c[r.status]++);
  K.$('#sPost').textContent=c.pending;
  if(active){K.$('#cPending').textContent=c.pending;K.$('#cQueue').textContent=c.accepted+c.error;K.$('#cAll').textContent=rows.length}
  K.$$('#pStatusFilter button').forEach(b=>{const s=b.dataset.s;b.querySelector('i').textContent=s==='all'?rows.length:c[s]});
  return c;
}
function render(tab){counts(true);if(tab==='swipe')renderDeck();if(tab==='queue')renderQueue();if(tab==='all')renderAll()}

/* ---------- swipe ---------- */
function pendingList(){return rows.filter(r=>r.status==='pending'&&(swipeF==='all'||(swipeF==='text'?noMedia(r)&&!hasImg(r):swipeF==='images'?hasImg(r):!noMedia(r)))).sort((a,b)=>{const fi=id=>{const i=front.indexOf(id);return i<0?1e9:i};const sk=r=>r.skipped_at?new Date(r.skipped_at).getTime():0;return fi(a.id)-fi(b.id)||sk(a)-sk(b)||new Date(a.created_at)-new Date(b.created_at)||(a.id<b.id?-1:1)})}
function cardHTML(r){
  const n=cnt(textOf(r));
  return `<div class="chips pchips">${chipRow(r)}</div>
  <div class="post-wrap xwrap">${xpost(r,{edit:true})}${trendBox(r)}</div>
  <div class="reply-box xfoot"><div class="reply-label"><span>Tap the post text to edit</span><span class="cc${n>280?' over':''}">${n}/280</span></div></div>
  <div class="stamp yes">POST</div><div class="stamp no">SKIP</div><div class="stamp later">LATER</div>`}
function renderDeck(){
  const list=pendingList(),deck=K.$('#pDeck');
  K.$('#pSwipeLeft').textContent=list.length;K.$('#pBtnUndo').disabled=!undoStack.length;K.$('#pBtnAccept').disabled=K.$('#pBtnReject').disabled=!list.length;K.$('#pBtnSkip').disabled=list.length<2;
  K.$('#pDeckEmpty').hidden=!!list.length;
  K.$('#pDeckEmptyText').textContent=swipeF==='all'?'No pending post drafts left to review.':swipeF==='text'?'No pending text-only drafts.':swipeF==='images'?'No pending image posts.':'No pending drafts that need media.';
  deck.innerHTML='';editing=null;
  list.slice(0,3).reverse().forEach((r,i,a)=>{const el=document.createElement('article');const depth=a.length-1-i;el.className='card pcard'+(depth===1?' behind':depth===2?' behind2':'');el.dataset.id=r.id;el.innerHTML=cardHTML(r);deck.appendChild(el);if(depth===0)bindCard(el,r);bindMedia(el,r)});
}
function startEdit(el,r){
  const t=el.querySelector('.xtext');if(!t||editing)return;editing=r.id;
  const ta=document.createElement('textarea');ta.className='xedit';ta.value=textOf(r);ta.setAttribute('aria-label','Post text');
  t.replaceWith(ta);const fit=()=>{ta.style.height='auto';ta.style.height=Math.max(60,ta.scrollHeight)+'px'};fit();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
  const cc=el.querySelector('.cc');
  ta.addEventListener('input',()=>{drafts[r.id]=ta.value;fit();const n=cnt(ta.value);if(cc){cc.textContent=n+'/280';cc.classList.toggle('over',n>280)}});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();decide('accepted')}else if(e.key==='Escape'){e.stopPropagation();ta.blur()}});
  ta.addEventListener('blur',()=>{editing=null;const d=document.createElement('div');d.className='xtext';d.dataset.id=r.id;d.tabIndex=0;d.setAttribute('role','textbox');d.title='Tap to edit';d.textContent=textOf(r)||'';if(!textOf(r))d.innerHTML=hasImg(r)?'<span class="muted">Add a caption (optional)</span>':'<span class="muted">Empty post</span>';if(ta.isConnected)ta.replaceWith(d)});
}
function bindCard(el,r){
  let sx=0,sy=0,dx=0,dy=0,pid=null,drag=false,up=false;const yes=el.querySelector('.stamp.yes'),no=el.querySelector('.stamp.no'),later=el.querySelector('.stamp.later');
  /* swipe up = skip for now. Only when the drag starts on the post preview (CSS: .pcard .xpost has touch-action:none); a vertical drag on the trend details below still scrolls them. */
  let inPost=false;const canUp=()=>inPost;
  el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('xtext')){e.preventDefault();startEdit(el,r)}});
  el.addEventListener('pointerdown',e=>{if(busy||e.button>0||e.target.closest('textarea,a'))return;sx=e.clientX;sy=e.clientY;dx=dy=0;pid=e.pointerId;drag=false;up=false;inPost=!!e.target.closest('.xpost')});
  el.addEventListener('pointermove',e=>{if(pid!==e.pointerId)return;dx=e.clientX-sx;dy=e.clientY-sy;
    if(!drag){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){drag=true;el.setPointerCapture(pid);el.classList.remove('anim');const s=getSelection();s&&s.removeAllRanges()}else if(dy<-12&&-dy>Math.abs(dx)*1.5&&canUp()&&!e.target.closest('textarea')){drag=true;up=true;el.setPointerCapture(pid);el.classList.remove('anim');const s=getSelection();s&&s.removeAllRanges()}else if(Math.abs(dy)>12){pid=null;return}else return}
    e.preventDefault();if(up){el.style.transform=`translate(${dx*.3}px,${Math.min(0,dy)}px)`;if(later)later.style.opacity=Math.min(1,-dy/90);return}el.style.transform=`translate(${dx}px,${dy*.15}px) rotate(${dx/18}deg)`;const p=Math.min(1,Math.abs(dx)/110);yes.style.opacity=dx>0?p:0;no.style.opacity=dx<0?p:0});
  const end=e=>{if(pid!==e.pointerId)return;pid=null;
    if(!drag){if(e.type==='pointerup'&&e.target.closest('.xtext'))startEdit(el,r);return}
    drag=false;if(up){up=false;if(later)later.style.opacity=0;if(e.type!=='pointercancel'&&dy<-90)decide('skip');else{el.classList.add('anim');el.style.transform=''}return}
    const th=Math.min(120,el.offsetWidth*.28);
    if(e.type!=='pointercancel'&&Math.abs(dx)>th)decide(dx>0?'accepted':'rejected');else{el.classList.add('anim');el.style.transform='';yes.style.opacity=no.style.opacity=0}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}
async function decide(status){
  if(busy)return;const el=K.$('#pDeck .card:last-child');if(!el)return;const r=rows.find(x=>x.id===el.dataset.id);if(!r)return;
  const ta=el.querySelector('textarea.xedit');if(ta)drafts[r.id]=ta.value;
  const txt=(textOf(r)||'').trim();
  const skip=status==='skip';
  if(status==='accepted'&&!txt&&!hasImg(r)){K.toast('Write the post first');return}
  if(skip&&pendingList().length<2){K.toast('This is the only card left');return}
  busy=true;const prev={status:r.status,post_text:r.post_text,skipped_at:r.skipped_at||null};
  el.classList.add('anim');const dir=status==='accepted'?1:-1;
  el.style.transform=skip?`translate(0,${-(el.offsetHeight*1.1)}px)`:`translate(${dir*(el.offsetWidth*1.4)}px,30px) rotate(${dir*22}deg)`;el.style.opacity='0';
  el.querySelector(skip?'.stamp.later':status==='accepted'?'.stamp.yes':'.stamp.no').style.opacity=1;
  const nb=el.previousElementSibling;if(nb){nb.classList.add('anim');nb.classList.remove('behind')}
  const patch=skip?{skipped_at:new Date().toISOString()}:{status};if(!skip&&txt!==(r.post_text||''))patch.post_text=txt;
  Object.assign(r,patch);if(!skip||!ta)delete drafts[r.id];front=front.filter(x=>x!==r.id);
  undoStack.push({id:r.id,prev,skip});if(undoStack.length>50)undoStack.shift();
  await new Promise(res=>setTimeout(res,260));busy=false;K.render();
  const saved=await save(r.id,patch);
  if(!saved){Object.assign(r,prev);undoStack.pop();K.render();return}
  counts(true);K.toast(skip?'Skipped for now, back at the end':status==='accepted'?'Queued to post':'Skipped',{label:'Undo',fn:undo});
  if(status==='rejected')K.askReason('x_posts',r.id,['Not my voice','Too salesy','Boring','Wrong topic','Needs real numbers']);
}
async function undo(){
  const u=undoStack.pop();if(!u)return;const r=rows.find(x=>x.id===u.id);if(!r)return;K.hideReason();
  const patch={};if(!u.skip)patch.status='pending';if((u.prev.post_text||'')!==(r.post_text||''))patch.post_text=u.prev.post_text;
  if((u.prev.skipped_at||null)!==(r.skipped_at||null))patch.skipped_at=u.prev.skipped_at||null;
  Object.assign(r,patch);front.unshift(r.id);if(K.getTab()!=='swipe')K.setTab('swipe');else K.render();
  const s=await save(r.id,patch);if(!s){K.toast('Undo failed');await load();K.render()}
}
function key(e,tab){
  if(tab!=='swipe')return false;
  if(e.key==='ArrowRight'){e.preventDefault();decide('accepted');return true}
  if(e.key==='ArrowLeft'){e.preventDefault();decide('rejected');return true}
  if(e.key==='ArrowDown'||e.key==='s'||e.key==='S'){e.preventDefault();decide('skip');return true}
  if(e.key==='u'||e.key==='U'){e.preventDefault();undo();return true}
  return false;
}

/* ---------- post editor (queue + sheet) ---------- */
function bindEditor(ta,r,savedEl){
  let t;const cc=ta.closest('.reply-box')?.querySelector('.cc');
  const fit=()=>{ta.style.height='auto';ta.style.height=Math.min(260,Math.max(84,ta.scrollHeight))+'px'};fit();
  const go=async()=>{const v=ta.value.trim();if(!v||v===(r.post_text||''))return;const s=await save(r.id,{post_text:v});if(s&&savedEl){savedEl.classList.add('on');setTimeout(()=>savedEl.classList.remove('on'),1500)}};
  ta.addEventListener('input',()=>{fit();if(cc){const n=cnt(ta.value);cc.textContent=n+'/280';cc.classList.toggle('over',n>280)}clearTimeout(t);t=setTimeout(go,900)});
  ta.addEventListener('blur',()=>{clearTimeout(t);go()});
}
async function setStatus(r,status,extra={}){
  const prev=r.status;const s=await save(r.id,{status,...extra});
  if(s){K.toast(status==='pending'?'Back to pending':status==='accepted'?'Queued to post':status==='rejected'?'Skipped':`Moved to ${status}`,prev!==status?{label:'Undo',fn:async()=>{K.hideReason();await save(r.id,{status:prev});K.render()}}:null);K.render();
    if(status==='rejected'&&prev!=='rejected'&&K.$('#sheet').hidden)K.askReason('x_posts',r.id,['Not my voice','Too salesy','Boring','Wrong topic','Needs real numbers'])}
  return s}

/* ---------- queue ---------- */
function renderQueue(){
  const q=rows.filter(r=>r.status==='accepted'||r.status==='error').sort((a,b)=>new Date(a.decided_at||0)-new Date(b.decided_at||0));
  const last=rows.filter(r=>r.pushed_at).sort((a,b)=>new Date(b.pushed_at)-new Date(a.pushed_at))[0];
  K.$('#pQueueSub').textContent=`${q.length} ready`;K.$('#pNextRun').textContent=last?`· last posted ${K.ago(last.pushed_at)} ago`:'';
  const L=K.$('#pQueueList');
  if(!q.length){L.innerHTML=`<div class="empty small" style="grid-column:1/-1"><h3>Queue is empty</h3><p class="muted">Swipe right on a draft to queue it for posting.</p><button class="btn" data-g>Start swiping</button></div>`;L.querySelector('[data-g]').onclick=()=>K.setTab('swipe');return}
  L.innerHTML='';
  q.forEach(r=>L.appendChild(postCard(r)));
}
/* One readable profile-preview card, used by the Queue and by All in Grid mode. Queued/failed posts get the Queue actions; other statuses get the actions that make sense for them. */
function postCard(r){
  const el=document.createElement('div');el.className='qcard pq';el.dataset.id=r.id;const txt=r.post_text||r.text||'';const live=r.status==='pushed';
  const acts=r.status==='accepted'||r.status==='error'?`${r.status==='error'?'<button class="btn sm" data-a="accepted">Retry</button>':''}<button class="btn sm" data-a="pending">Back to pending</button><button class="btn sm danger" data-a="rejected">Reject</button>`
    :r.status==='pending'?'<button class="btn sm" data-a="accepted">Queue it</button><button class="btn sm danger" data-a="rejected">Reject</button>'
    :r.status==='rejected'?'<button class="btn sm" data-a="pending">Back to pending</button>'
    :`${r.posted_url?`<a class="btn sm" href="${K.esc(r.posted_url)}" target="_blank" rel="noopener">View post</a>`:''}`;
  el.innerHTML=`${xpost({...r,post_text:txt},{compact:true})}
    <div class="qmeta">${r.status==='accepted'?'':pill(r)}${chipRow(r)}</div>
    ${noMedia(r)?'':`<div class="mnote q"><span>${K.ICON.media}</span><span><b>Needs:</b> ${K.esc(r.media_note)}</span></div>`}
    ${r.status==='error'?`<div class="err-note">Posting failed: ${K.esc(r.error||'unknown error')}</div>`:''}
    ${r.status==='rejected'&&r.reject_reason?`<div class="muted small-t" style="padding:0 16px">Reason: ${K.esc(r.reject_reason)}</div>`:''}
    <div class="reply-box"><div class="reply-label"><span>${live?'Posted text':'Edit post'}</span><span class="cc">${cnt(txt)}/280</span></div><textarea class="reply" rows="3" aria-label="Post text" ${live?'readonly':''}>${K.esc(txt)}</textarea></div>
    <div class="qactions"><span class="saved">Saved</span>${acts}</div>`;
  if(!live)bindEditor(el.querySelector('.reply'),r,el.querySelector('.saved'));bindMedia(el,r);
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>setStatus(r,b.dataset.a));
  return el}

/* ---------- all ---------- */
function renderAll(){
  const qq=query.toLowerCase();
  const list=rows.filter(r=>(statusF==='all'||r.status===statusF)&&(!qq||[r.text,r.post_text,r.trend,r.why].join(' ').toLowerCase().includes(qq)));
  const grid=viewMode==='grid';K.$('#pAllTable').hidden=grid;K.$('#p-pall .table-wrap').classList.toggle('grid',grid);K.$('#pAllGrid').hidden=!grid;K.$('#pAllEmpty').hidden=!!list.length;
  K.$$('#pViewToggle button').forEach(b=>{const on=b.dataset.v===viewMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  if(grid){const G=K.$('#pAllGrid');G.innerHTML='';list.forEach(r=>G.appendChild(postCard(r)));return}
  const tb=K.$('#pAllTable tbody');
  tb.innerHTML=list.map(r=>`<tr data-id="${r.id}"><td><div class="clamp2 pdraft">${hasImg(r)?`<img class="pthumb" src="${K.esc(imgs(r)[0].url)}" alt="">`:''}${K.esc(r.post_text||r.text)||'<span class="muted">(image only)</span>'}</div><div class="muted small-t show-sm">${K.esc(r.trend||'')}</div>${r.status==='pushed'&&r.posted_url?`<a href="${K.esc(r.posted_url)}" target="_blank" rel="noopener" class="open-x" onclick="event.stopPropagation()">View post ${K.ICON.x}</a>`:''}${r.status==='rejected'&&r.reject_reason?`<div class="muted small-t">Reason: ${K.esc(r.reject_reason)}</div>`:''}</td>
  <td class="hide-sm"><div class="clamp2">${audChip(r)} ${K.esc(r.trend||'')}</div></td><td>${pill(r)}</td></tr>`).join('');
  tb.querySelectorAll('tr').forEach(tr=>tr.onclick=()=>openSheet(tr.dataset.id));
}
function bindAll(){
  K.$$('#pViewToggle button').forEach(b=>b.onclick=()=>{viewMode=b.dataset.v==='grid'?'grid':'list';try{localStorage.setItem('xr-posts-all-view',viewMode)}catch(e){}renderAll()});
  K.$('#pq').addEventListener('input',e=>{query=e.target.value;renderAll()});
  K.$$('#pStatusFilter button').forEach(b=>b.onclick=()=>{statusF=b.dataset.s;K.$$('#pStatusFilter button').forEach(x=>x.classList.toggle('on',x===b));renderAll()});
  K.$$('#pSwipeFilter button').forEach(b=>b.onclick=()=>{swipeF=b.dataset.f;K.$$('#pSwipeFilter button').forEach(x=>x.classList.toggle('on',x===b));renderDeck()});
  K.$('#pBtnAccept').onclick=()=>decide('accepted');K.$('#pBtnReject').onclick=()=>decide('rejected');K.$('#pBtnSkip').onclick=()=>decide('skip');K.$('#pBtnUndo').onclick=undo;
}

/* ---------- detail sheet ---------- */
function openSheet(id){
  const r=rows.find(x=>x.id===id);if(!r)return;const S=K.$('#sheet');const txt=r.post_text||r.text||'';
  S.innerHTML=`<div class="sheet-head"><div class="who"><div class="nm">Post draft</div><div class="hd">${audChip(r)} ${K.esc(r.trend||'')}</div></div><button class="icon-btn" id="sheetClose" aria-label="Close">${K.ICON.close}</button></div>
  <div class="sheet-body">
    <div class="chips" style="padding:0">${pill(r)}${noMedia(r)?'':`<span class="chip warn">${K.ICON.media}Needs media</span>`}</div>
    ${xpost({...r,post_text:txt})}
    ${trendBox(r)}
    <dl class="kv">${r.decided_at?`<dt>Decided</dt><dd>${K.esc(K.full(r.decided_at))}</dd>`:''}${r.pushed_at?`<dt>Posted</dt><dd>${K.esc(K.full(r.pushed_at))}${r.posted_url?` · <a href="${K.esc(r.posted_url)}" target="_blank" rel="noopener">View post</a>`:''}</dd>`:''}${r.error?`<dt>Error</dt><dd style="color:var(--red)">${K.esc(r.error)}</dd>`:''}<dt>Batch</dt><dd>${K.esc(r.batch||'')}</dd></dl>
    ${r.status==='rejected'?`<div class="reason-edit"><div class="reply-label"><span>Reason for skipping</span></div><input class="reason-field" maxlength="300" placeholder="Optional" value="${K.esc(r.reject_reason||'')}"></div>`:''}
    ${r.text&&r.text!==txt?`<div><div class="reply-label"><span>Original draft</span></div><div class="gist" style="white-space:pre-wrap">${K.esc(r.text)}</div></div>`:''}
  </div>
  <div class="sheet-foot">
    <div class="reply-box" style="padding:0;background:none;border:0"><div class="reply-label"><span>Post</span><span class="cc">${cnt(txt)}/280</span></div><textarea class="reply" rows="4" ${r.status==='pushed'?'readonly':''}>${K.esc(txt)}</textarea></div>
    <div class="status-pick">${['pending','accepted','pushed','rejected'].map(s=>`<button data-s="${s}" class="${r.status===s?'on':''}">${s==='pushed'?'Posted':s[0].toUpperCase()+s.slice(1)}</button>`).join('')}</div>
    <span class="saved" style="margin:0">Saved</span>
  </div>`;
  bindEditor(S.querySelector('.reply'),r,S.querySelector('.saved'));bindMedia(S,r);
  const rf=S.querySelector('.reason-field');if(rf)rf.addEventListener('blur',()=>{const v=rf.value.trim();if(v!==(r.reject_reason||''))save(r.id,{reject_reason:v||null})});
  S.querySelectorAll('.status-pick button').forEach(b=>b.onclick=async()=>{const ta=S.querySelector('.reply');const v=ta.value.trim();const extra=v&&v!==(r.post_text||'')?{post_text:v}:{};if(b.dataset.s===r.status&&!extra.post_text)return;if(b.dataset.s==='pushed'&&!confirm('Mark as posted? Only do this if the post is already live on X.'))return;const s=await setStatus(r,b.dataset.s,extra);if(s)openSheet(r.id)});
  S.querySelector('#sheetClose').onclick=K.closeSheet;
  S.hidden=false;K.$('#sheetBg').hidden=false;
}

function init(core){K=core;K.K_esc=K.esc;bindAll();bindViewerGestures()}
return {init,load,render,counts,key,rows:()=>rows,viewerOpen:()=>{const V=document.getElementById('viewer');return !!VG&&!V.hidden&&V.classList.contains('gallery')}};
})();
