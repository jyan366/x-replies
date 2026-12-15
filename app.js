(()=>{
'use strict';
const C=window.XR_CONFIG;
const sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit',storageKey:'xr-auth'}});
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON={
  x:'<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  chat:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5z"/></svg>',
  media:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3V9z"/></svg>',
  close:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
const SECS=['replies','posts','analytics'];
let section=(()=>{const h=location.hash.slice(1);if(SECS.includes(h))return h;if(!h||h.includes('access_token')){const s=localStorage.getItem('xr-section');if(SECS.includes(s))return s}return'replies'})();
let rows=[],me=null,tab='swipe',swipeF='all',statusF='all',query='',undoStack=[],front=[],drafts={},busy=false;

/* ---------- helpers ---------- */
const fmtN=n=>n==null?'0':n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':n>=1e3?(n/1e3).toFixed(1).replace(/\.0$/,'')+'K':String(n);
const ago=t=>{if(!t)return'';const s=(Date.now()-new Date(t))/1e3;if(s<60)return'now';if(s<3600)return Math.floor(s/60)+'m';if(s<86400)return Math.floor(s/3600)+'h';if(s<604800)return Math.floor(s/86400)+'d';return new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})};
const full=t=>t?new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET':'';
const initials=n=>(String(n||'?').replace(/[^\p{L}\p{N} ]/gu,'').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('')||'?').toUpperCase();
const avatar=(r,cls='')=>{const u=r.author_avatar_url?r.author_avatar_url.replace('_normal.','_bigger.'):'';return u?`<img class="av ${cls}" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=&quot;av ${cls}&quot;>${esc(initials(r.author_name))}</div>'">`:`<div class="av ${cls}">${esc(initials(r.author_name))}</div>`};
const catChip=r=>`<span class="chip ${r.category==='build'?'build':'target'}">${r.category==='build'?'Build':'Target'}</span>${r.post_type?`<span class="chip">${esc(r.post_type)}</span>`:''}`;
const mediaChip=r=>r.media_note&&!/^(none|text|no media|n\/a)$/i.test(r.media_note.trim())?`<span class="chip">${ICON.media}${esc(r.media_note)}</span>`:'';
const statusPill=r=>r.status==='accepted'&&r.push_error?`<span class="pill error">Push failed</span>`:`<span class="pill ${r.status}">${r.status[0].toUpperCase()+r.status.slice(1)}</span>`;
const replyOf=r=>drafts[r.id]??r.reply_text??r.suggested_reply??'';
let toastT;function toast(msg,action){const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${action?'<button type="button">'+esc(action.label)+'</button>':''}`;if(action)t.querySelector('button').onclick=()=>{t.classList.remove('on');action.fn()};t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),action?5000:2600)}
const show=id=>{['#boot','#auth','#denied','#app'].forEach(s=>$(s).hidden=s!==id)};

/* ---------- auth ---------- */
let authEmail='';
function authMsg(m,err){const e=$('#authMsg');e.textContent=m||'';e.classList.toggle('err',!!err)}
async function sendCode(){
  authEmail=$('#email').value.trim().toLowerCase();if(!authEmail)return;
  const b=$('#sendBtn');b.disabled=true;authMsg('Sending…');
  const {error}=await sb.auth.signInWithOtp({email:authEmail,options:{shouldCreateUser:false,emailRedirectTo:location.origin+location.pathname}});
  b.disabled=false;
  if(error){authMsg(/signups? not allowed|not found|otp_disabled/i.test(error.message)?"That email doesn't have access.":/rate|seconds/i.test(error.message)?'Please wait a minute before asking for another code.':error.message,true);return}
  $('#emailForm').hidden=true;$('#codeForm').hidden=false;$('#authSub').innerHTML=`We emailed a code to <b>${esc(authEmail)}</b>.`;authMsg('');setTimeout(()=>$('#code').focus(),50);
}
$('#emailForm').onsubmit=e=>{e.preventDefault();sendCode()};
$('#resend').onclick=()=>{$('#email').value=authEmail;sendCode()};
$('#changeEmail').onclick=()=>{$('#codeForm').hidden=true;$('#emailForm').hidden=false;$('#authSub').textContent='Sign in with your email to review replies.';authMsg('')};
$('#codeForm').onsubmit=async e=>{e.preventDefault();const token=$('#code').value.replace(/\D/g,'');if(token.length<6)return;
  const b=$('#verifyBtn');b.disabled=true;authMsg('Checking…');
  const {error}=await sb.auth.verifyOtp({email:authEmail,token,type:'email'});b.disabled=false;
  if(error){authMsg(/expired|invalid/i.test(error.message)?'That code is wrong or expired. Try again or resend.':error.message,true);return}
  authMsg('')};
$('#code').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,8);if(e.target.value.length===6)setTimeout(()=>{if($('#code').value.length===6)$('#codeForm').requestSubmit()},350)});
$$('[data-signout]').forEach(b=>b.onclick=async()=>{await sb.auth.signOut();location.hash='';rows=[];route(null)});

let routing=null;
async function route(session){
  if(!session){me=null;show('#auth');return}
  if(me&&me.id===session.user.id&&!$('#app').hidden)return;
  me=session.user;
  const {data:ok,error}=await sb.rpc('x_replies_is_admin');
  if(error||!ok){$('#deniedEmail').textContent=me.email;show('#denied');return}
  $('#meBtn').textContent=initials(me.email.split('@')[0].replace(/[._-]/g,' '));$('#meEmail').textContent=me.email;
  if(location.hash.includes('access_token'))history.replaceState(null,'',location.pathname);
  await Promise.all([load(),XP.load()]);show('#app');setSection(section);
}
sb.auth.onAuthStateChange((ev,session)=>{clearTimeout(routing);routing=setTimeout(()=>route(session),0)});

/* ---------- data ---------- */
async function load(){
  const {data,error}=await sb.from('x_replies').select('*').order('posted_at',{ascending:false});
  if(error){toast('Could not load: '+error.message);return}
  rows=data;
}
async function save(id,patch){
  const {data,error}=await sb.from('x_replies').update(patch).eq('id',id).select();
  if(error||!data||!data.length){toast('Save failed'+(error?': '+error.message:''));return null}
  const i=rows.findIndex(r=>r.id===id);if(i>=0)rows[i]=data[0];return data[0];
}

/* ---------- render ---------- */
function counts(){
  const c={pending:0,accepted:0,pushed:0,rejected:0};rows.forEach(r=>c[r.status]++);
  $('#sRep').textContent=c.pending;
  if(section==='replies'){$('#cPending').textContent=c.pending;$('#cQueue').textContent=c.accepted;$('#cAll').textContent=rows.length}
  window.XP&&XP.counts(section==='posts');
  $$('#statusFilter button').forEach(b=>{const s=b.dataset.s;b.querySelector('i').textContent=s==='all'?rows.length:c[s]});
  return c;
}
function render(){counts();if(section==='analytics'){XA.render();return}if(section==='posts'){XP.render(tab);return}if(tab==='swipe')renderDeck();if(tab==='queue')renderQueue();if(tab==='all')renderAll()}
function setTab(t){tab=t;hideReason();$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$$('.panel').forEach(p=>p.classList.toggle('active',p.id===(section==='analytics'?'p-analytics':'p-'+(section==='posts'?'p':'')+t)));render()}
function setSection(s){section=s;try{localStorage.setItem('xr-section',s)}catch(e){}
  history.replaceState(null,'',location.pathname+(s==='replies'?'':'#'+s));document.body.classList.toggle('is-analytics',s==='analytics');closeSheet();
  $$('.sections button').forEach(b=>{const on=b.dataset.section===s;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});setTab(tab);if(s==='analytics')XA.load().then(()=>{if(section==='analytics')XA.render()})}
$$('.sections button').forEach(b=>b.onclick=()=>setSection(b.dataset.section));
$$('.tab').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$$('[data-goto]').forEach(b=>b.onclick=()=>setTab(b.dataset.goto));
$('#meBtn').onclick=e=>{e.stopPropagation();$('#meMenu').hidden=!$('#meMenu').hidden};
document.addEventListener('click',e=>{if(!e.target.closest('.me'))$('#meMenu').hidden=true});
$('#refreshBtn').onclick=async()=>{await Promise.all([load(),XP.load(),section==='analytics'?XA.load():0]);render();toast('Up to date')};


/* ---------- media ---------- */
const mediaOf=r=>Array.isArray(r.media)?r.media.filter(m=>m&&(m.preview_url||m.url)):[];
const PLAY='<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>';
function mediaHTML(r,mode){
  const m=mediaOf(r);if(!m.length)return'';
  if(mode==='thumbs')return `<div class="mthumbs">${m.slice(0,4).map((x,i)=>`<span class="mthumb">${x.preview_url?`<img src="${esc(x.preview_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${x.type!=='photo'?`<i class="play sm">${PLAY}</i>`:''}${i===3&&m.length>4?`<i class="more">+${m.length-4}</i>`:''}</span>`).join('')}</div>`;
  const n=Math.min(m.length,4),cls=m.length===1?'one':'g'+n;
  return `<div class="media ${cls} m-${mode}" data-n="${m.length}">`+m.slice(0,4).map((x,i)=>{
    const badge=x.type==='photo'?'':`<i class="play">${PLAY}</i>${x.type==='animated_gif'?'<i class="gif">GIF</i>':''}`;
    const src=x.source==='quoted'?'<i class="src">Quoted post</i>':x.source==='link'?'<i class="src">Link preview</i>':'';
    const more=i===3&&m.length>4?`<i class="more">+${m.length-4}</i>`:'';
    return `<button type="button" class="mitem" data-mi="${i}" aria-label="${x.type==='photo'?'View image':'Play video'}">${x.preview_url?`<img src="${esc(x.preview_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false">`:''}${badge}${src}${more}</button>`}).join('')+'</div>';
}
function bindMedia(scope,r){
  scope.querySelectorAll('.mitem').forEach(b=>b.onclick=e=>{e.stopPropagation();openViewer(r,+b.dataset.mi)});
}
let viewer=[];
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}};
function openViewer(r,i){
  const m=mediaOf(r);viewer=m;const V=$('#viewer');
  const x=m[i];const vid=x.type!=='photo'&&x.url;
  V.innerHTML=`<button class="vclose" aria-label="Close">${ICON.close}</button>
  ${m.length>1?`<button class="vnav prev" aria-label="Previous">‹</button><button class="vnav next" aria-label="Next">›</button><span class="vcount">${i+1} / ${m.length}</span>`:''}
  <div class="vstage">${vid?`<video src="${esc(x.url)}" poster="${esc(x.preview_url||'')}" controls autoplay ${x.type==='animated_gif'?'loop muted playsinline':'playsinline'} preload="metadata"></video>`:`<img src="${esc(x.preview_url||x.url)}" alt="" referrerpolicy="no-referrer">`}</div>
  <div class="vfoot">${x.source==='quoted'?'<span>From the quoted post</span>':x.source==='link'?`<span>Link preview${host(x.link)?': '+esc(host(x.link)):''}</span>`:'<span></span>'}${x.type!=='photo'&&!x.url?`<a href="${esc(r.post_url)}" target="_blank" rel="noopener">Watch on X ${ICON.x}</a>`:''}<a href="${esc(r.post_url)}" target="_blank" rel="noopener">Open post on X ${ICON.x}</a></div>`;
  V.hidden=false;V.classList.remove('gallery');
  V.onclick=e=>{if(e.target===V||e.target.classList.contains('vstage'))closeViewer()};
  V.querySelector('.vclose').onclick=closeViewer;
  const pv=V.querySelector('.prev'),nx=V.querySelector('.next');
  if(pv){pv.onclick=e=>{e.stopPropagation();openViewer(r,(i-1+m.length)%m.length)};nx.onclick=e=>{e.stopPropagation();openViewer(r,(i+1)%m.length)}}
}
function closeViewer(){const V=$('#viewer');const v=V.querySelector('video');if(v)v.pause();V.hidden=true;V.innerHTML=''}

/* ---------- swipe ---------- */
function pendingList(){
  let p=rows.filter(r=>r.status==='pending'&&(swipeF==='all'||r.category===swipeF));
  const fi=id=>{const i=front.indexOf(id);return i<0?1e9:i};
  return p.sort((a,b)=>fi(a.id)-fi(b.id)||new Date(b.posted_at)-new Date(a.posted_at));
}
function cardHTML(r){
  const txt=replyOf(r);
  return `<div class="card-head">${avatar(r)}<div class="who"><div class="nm">${esc(r.author_name||r.author_handle)}</div><div class="hd">@${esc(r.author_handle)} · <span title="${esc(full(r.posted_at))}">${esc(ago(r.posted_at))}</span></div></div></div>
  <div class="chips">${catChip(r)}${mediaChip(r)}</div>
  <div class="post-wrap"><div class="post-body">${esc(r.post_text||r.gist||'')}</div>
  ${mediaHTML(r,'swipe')}</div>
  <div class="post-meta"><div class="stats"><span title="Views">${ICON.eye}${fmtN(r.views)}</span><span title="Likes">${ICON.heart}${fmtN(r.likes)}</span><span title="Replies">${ICON.chat}${fmtN(r.replies)}</span></div><a class="open-x" href="${esc(r.post_url)}" target="_blank" rel="noopener">Open on X ${ICON.x}</a></div>
  <div class="reply-box"><div class="reply-label"><span>Your reply</span><span class="cc">${[...txt].length}/280</span></div><textarea class="reply" rows="3" data-id="${r.id}" aria-label="Reply text">${esc(txt)}</textarea></div>
  <div class="stamp yes">REPLY</div><div class="stamp no">SKIP</div>`;
}
function renderDeck(){
  const list=pendingList(),deck=$('#deck');
  $('#swipeLeft').textContent=list.length;
  $('#btnUndo').disabled=!undoStack.length;
  $('#btnAccept').disabled=$('#btnReject').disabled=!list.length;
  $('#deckEmpty').hidden=!!list.length;
  $('#deckEmptyText').textContent=swipeF==='all'?'No pending posts left to review.':`No pending ${swipeF==='build'?'builds':'targets'}.`;
  deck.innerHTML='';
  list.slice(0,3).reverse().forEach((r,i,a)=>{const el=document.createElement('article');const depth=a.length-1-i;el.className='card'+(depth===1?' behind':depth===2?' behind2':'');el.dataset.id=r.id;el.innerHTML=cardHTML(r);deck.appendChild(el);if(depth===0)bindCard(el,r);bindMedia(el,r)});
}
function bindCard(el,r){
  const ta=el.querySelector('.reply'),cc=el.querySelector('.cc');
  ta.addEventListener('input',()=>{drafts[r.id]=ta.value;const n=[...ta.value].length;cc.textContent=n+'/280';cc.classList.toggle('over',n>280)});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();decide('accepted')}});
  let sx=0,sy=0,dx=0,dy=0,pid=null,drag=false;const yes=el.querySelector('.stamp.yes'),no=el.querySelector('.stamp.no');
  el.addEventListener('pointerdown',e=>{if(busy||e.button>0||e.target.closest('textarea,a'))return;sx=e.clientX;sy=e.clientY;dx=dy=0;pid=e.pointerId;drag=false});
  el.addEventListener('pointermove',e=>{if(pid!==e.pointerId)return;dx=e.clientX-sx;dy=e.clientY-sy;
    if(!drag){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){drag=true;el.setPointerCapture(pid);el.classList.remove('anim');const s=getSelection();s&&s.removeAllRanges()}else if(Math.abs(dy)>12){pid=null;return}else return}
    e.preventDefault();el.style.transform=`translate(${dx}px,${dy*.15}px) rotate(${dx/18}deg)`;const p=Math.min(1,Math.abs(dx)/110);yes.style.opacity=dx>0?p:0;no.style.opacity=dx<0?p:0});
  const end=e=>{if(pid!==e.pointerId)return;pid=null;if(!drag){const mi=e.type==='pointerup'&&e.target.closest('.mitem');if(mi)openViewer(r,+mi.dataset.mi);return}drag=false;const th=Math.min(120,el.offsetWidth*.28);
    if(e.type!=='pointercancel'&&Math.abs(dx)>th)decide(dx>0?'accepted':'rejected');else{el.classList.add('anim');el.style.transform='';yes.style.opacity=no.style.opacity=0}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}
async function decide(status){
  if(busy)return;const el=$('#deck .card:last-child');if(!el)return;const r=rows.find(x=>x.id===el.dataset.id);if(!r)return;
  busy=true;const reply=(el.querySelector('.reply').value||'').trim();
  if(status==='accepted'&&!reply){busy=false;toast('Write a reply first');el.querySelector('.reply').focus();return}
  const prev={status:r.status,reply_text:r.reply_text};
  el.classList.add('anim');const dir=status==='accepted'?1:-1;el.style.transform=`translate(${dir*(el.offsetWidth*1.4)}px,30px) rotate(${dir*22}deg)`;el.style.opacity='0';
  el.querySelector(status==='accepted'?'.stamp.yes':'.stamp.no').style.opacity=1;
  const nextBehind=el.previousElementSibling;if(nextBehind){nextBehind.classList.add('anim');nextBehind.classList.remove('behind')}
  const patch={status};if(reply!==r.reply_text)patch.reply_text=reply;
  Object.assign(r,patch);delete drafts[r.id];front=front.filter(x=>x!==r.id);
  undoStack.push({id:r.id,prev});if(undoStack.length>50)undoStack.shift();
  await new Promise(res=>setTimeout(res,260));busy=false;render();
  const saved=await save(r.id,patch);
  if(!saved){Object.assign(r,prev);undoStack.pop();render();return}
  counts();toast(status==='accepted'?'Added to queue':'Skipped',{label:'Undo',fn:undo});if(status==='rejected')askReason('x_replies',r.id,['Not my voice','Too generic','Too salesy','Wrong post'])
}
async function undo(){
  const u=undoStack.pop();if(!u)return;hideReason();const r=rows.find(x=>x.id===u.id);if(!r)return;
  const patch={status:'pending'};if(u.prev.reply_text!==r.reply_text)patch.reply_text=u.prev.reply_text;
  Object.assign(r,patch);front.unshift(r.id);if(tab!=='swipe')setTab('swipe');else render();
  const s=await save(r.id,patch);if(!s){toast('Undo failed');await load();render()}
}
$('#btnAccept').onclick=()=>decide('accepted');$('#btnReject').onclick=()=>decide('rejected');$('#btnUndo').onclick=undo;
$$('#swipeFilter button').forEach(b=>b.onclick=()=>{swipeF=b.dataset.f;$$('#swipeFilter button').forEach(x=>x.classList.toggle('on',x===b));renderDeck()});
document.addEventListener('keydown',e=>{
  if(!$('#viewer').hidden){if(window.XP&&XP.viewerOpen&&XP.viewerOpen()&&e.key==='ArrowDown'){e.preventDefault();closeViewer();return}if(e.key==='Escape')closeViewer();else if(e.key==='ArrowLeft')$('#viewer .prev')?.click();else if(e.key==='ArrowRight')$('#viewer .next')?.click();return}
  if($('#app').hidden||!$('#sheet').hidden&&e.key!=='Escape')return;
  if(e.key==='Escape'){closeSheet();return}
  if(e.target.closest('input,textarea,select')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(section==='analytics')return;
  if(section==='posts'){if(window.XP&&XP.key(e,tab))return}
  else if(tab==='swipe'){if(e.key==='ArrowRight'){e.preventDefault();decide('accepted')}else if(e.key==='ArrowLeft'){e.preventDefault();decide('rejected')}else if(e.key==='u'||e.key==='U'){e.preventDefault();undo()}}
  if(e.key==='1')setTab('swipe');if(e.key==='2')setTab('queue');if(e.key==='3')setTab('all');
});

/* ---------- reply editor (queue + sheet) ---------- */
function bindReplyEditor(ta,r,savedEl){
  let t;const cc=ta.closest('.reply-box')?.querySelector('.cc');
  const go=async()=>{const v=ta.value.trim();if(!v||v===r.reply_text)return;const s=await save(r.id,{reply_text:v});if(s&&savedEl){savedEl.classList.add('on');setTimeout(()=>savedEl.classList.remove('on'),1500)}};
  ta.addEventListener('input',()=>{if(cc){const n=[...ta.value].length;cc.textContent=n+'/280';cc.classList.toggle('over',n>280)}clearTimeout(t);t=setTimeout(go,900)});
  ta.addEventListener('blur',()=>{clearTimeout(t);go()});
}
async function setStatus(r,status,extra={}){const prev=r.status;const s=await save(r.id,{status,...extra});if(s){toast(`Moved to ${status}`,prev!==status?{label:'Undo',fn:async()=>{hideReason();await save(r.id,{status:prev});render()}}:null);render();if(status==='rejected'&&prev!=='rejected'&&$('#sheet').hidden)askReason('x_replies',r.id,['Not my voice','Too generic','Too salesy','Wrong post'])}return s}

/* ---------- queue ---------- */
function renderQueue(){
  const q=rows.filter(r=>r.status==='accepted').sort((a,b)=>new Date(a.decided_at||0)-new Date(b.decided_at||0));
  const last=rows.filter(r=>r.pushed_at).sort((a,b)=>new Date(b.pushed_at)-new Date(a.pushed_at))[0];
  $('#queueSub').textContent=`${q.length} ready`;$('#nextRun').textContent=last?`· last push ${ago(last.pushed_at)} ago`:'';
  const L=$('#queueList');
  if(!q.length){L.innerHTML=`<div class="empty small" style="grid-column:1/-1"><h3>Queue is empty</h3><p class="muted">Swipe right on a post to add its reply here.</p><button class="btn" data-goto2="swipe">Start swiping</button></div>`;L.querySelector('[data-goto2]').onclick=()=>setTab('swipe');return}
  L.innerHTML='';
  q.forEach(r=>{const el=document.createElement('div');el.className='qcard';el.dataset.id=r.id;const txt=r.reply_text||'';
    el.innerHTML=`<div class="card-head">${avatar(r,'sm')}<div class="who"><div class="nm">${esc(r.author_name)}</div><div class="hd">@${esc(r.author_handle)} · ${esc(ago(r.posted_at))}</div></div><a class="open-x" href="${esc(r.post_url)}" target="_blank" rel="noopener">${ICON.x}</a></div>
    <div class="excerpt" title="Tap to expand">${esc(r.post_text||r.gist)}</div>
    ${mediaHTML(r,'thumbs')}
    ${r.push_error?`<div class="err-note">Last push failed: ${esc(r.push_error)}</div>`:''}
    <div class="reply-box"><div class="reply-label"><span>Reply</span><span class="cc">${[...txt].length}/280</span></div><textarea class="reply" rows="3" aria-label="Reply text">${esc(txt)}</textarea></div>
    <div class="qactions"><span class="saved">Saved</span><button class="btn sm" data-a="pending">Back to pending</button><button class="btn sm danger" data-a="rejected">Reject</button></div>`;
    el.querySelector('.excerpt').onclick=e=>e.currentTarget.classList.toggle('open');
    bindMedia(el,r);
    el.querySelectorAll('.mthumb').forEach((t,i)=>t.onclick=()=>openViewer(r,i));
    bindReplyEditor(el.querySelector('.reply'),r,el.querySelector('.saved'));
    el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>setStatus(r,b.dataset.a));
    L.appendChild(el)});
}

/* ---------- all ---------- */
function renderAll(){
  const qq=query.toLowerCase();
  const list=rows.filter(r=>(statusF==='all'||r.status===statusF)&&(!qq||[r.author_name,r.author_handle,r.post_text,r.gist,r.reply_text,r.post_type].join(' ').toLowerCase().includes(qq)));
  const tb=$('#allTable tbody');$('#allEmpty').hidden=!!list.length;
  tb.innerHTML=list.map(r=>`<tr data-id="${r.id}"><td><div class="cell-post">${avatar(r,'sm')}<div class="t"><div class="n">${esc(r.author_name)} <span class="muted">@${esc(r.author_handle)}</span></div><div class="clamp2">${esc(r.gist||r.post_text)}</div></div></div></td>
  <td class="td-reply hide-sm"><div class="clamp2">${esc(r.reply_text)}</div>${r.status==='pushed'&&r.pushed_reply_url?`<a href="${esc(r.pushed_reply_url)}" target="_blank" rel="noopener" class="open-x" onclick="event.stopPropagation()">View reply ${ICON.x}</a>`:''}</td>
  <td>${statusPill(r)}</td><td class="td-date hide-sm" title="${esc(full(r.posted_at))}">${esc(ago(r.posted_at))}</td></tr>`).join('');
  tb.querySelectorAll('tr').forEach(tr=>tr.onclick=()=>openSheet(tr.dataset.id));
}
$('#q').addEventListener('input',e=>{query=e.target.value;renderAll()});
$$('#statusFilter button').forEach(b=>b.onclick=()=>{statusF=b.dataset.s;$$('#statusFilter button').forEach(x=>x.classList.toggle('on',x===b));renderAll()});

/* ---------- detail sheet ---------- */
function openSheet(id){
  const r=rows.find(x=>x.id===id);if(!r)return;const S=$('#sheet');const txt=r.reply_text||'';
  S.innerHTML=`<div class="sheet-head">${avatar(r)}<div class="who"><div class="nm">${esc(r.author_name)}</div><div class="hd">@${esc(r.author_handle)} · ${esc(full(r.posted_at))}</div></div><button class="icon-btn" id="sheetClose" aria-label="Close">${ICON.close}</button></div>
  <div class="sheet-body">
    <div class="chips" style="padding:0">${catChip(r)}${mediaChip(r)}${statusPill(r)}</div>
    ${mediaHTML(r,'sheet')}
    <div class="post-body">${esc(r.post_text)}</div>
    ${r.gist?`<div class="gist">${esc(r.gist)}</div>`:''}
    <div class="post-meta" style="padding:0;border:0"><div class="stats"><span>${ICON.eye}${fmtN(r.views)}</span><span>${ICON.heart}${fmtN(r.likes)}</span><span>${ICON.chat}${fmtN(r.replies)}</span></div><a class="open-x" href="${esc(r.post_url)}" target="_blank" rel="noopener">Open on X ${ICON.x}</a></div>
    <dl class="kv">${r.decided_at?`<dt>Decided</dt><dd>${esc(full(r.decided_at))}</dd>`:''}${r.pushed_at?`<dt>Pushed</dt><dd>${esc(full(r.pushed_at))}${r.pushed_reply_url?` · <a href="${esc(r.pushed_reply_url)}" target="_blank" rel="noopener">View reply</a>`:''}</dd>`:''}${r.push_error?`<dt>Push error</dt><dd style="color:var(--red)">${esc(r.push_error)}</dd>`:''}<dt>Batch</dt><dd>${esc(r.batch||'')}</dd></dl>
    ${r.suggested_reply&&r.suggested_reply!==r.reply_text?`<div><div class="reply-label"><span>Original suggestion</span></div><div class="gist">${esc(r.suggested_reply)}</div></div>`:''}
  </div>
  <div class="sheet-foot">
    <div class="reply-box" style="padding:0;background:none;border:0"><div class="reply-label"><span>Reply</span><span class="cc">${[...txt].length}/280</span></div><textarea class="reply" rows="3" ${r.status==='pushed'?'readonly':''}>${esc(txt)}</textarea></div>
    <div class="status-pick">${['pending','accepted','pushed','rejected'].map(s=>`<button data-s="${s}" class="${r.status===s?'on':''}">${s[0].toUpperCase()+s.slice(1)}</button>`).join('')}</div>
    <span class="saved" style="margin:0">Saved</span>
  </div>`;
  bindReplyEditor(S.querySelector('.reply'),r,S.querySelector('.saved'));
  bindMedia(S,r);
  S.querySelectorAll('.status-pick button').forEach(b=>b.onclick=async()=>{const ta=S.querySelector('.reply');const extra=ta.value.trim()&&ta.value.trim()!==r.reply_text?{reply_text:ta.value.trim()}:{};if(b.dataset.s===r.status&&!extra.reply_text)return;if(b.dataset.s==='pushed'&&!confirm('Mark as pushed? Only do this if the reply is already live on X.'))return;const s=await setStatus(r,b.dataset.s,extra);if(s)openSheet(r.id)});
  S.querySelector('#sheetClose').onclick=closeSheet;
  S.hidden=false;$('#sheetBg').hidden=false;
}
function closeSheet(){const a=document.activeElement;if(a&&a.blur)a.blur();$('#sheet').hidden=true;$('#sheetBg').hidden=true;if(section==='posts'){if(window.XP)XP.render(tab)}else if(tab==='all')renderAll()}
$('#sheetBg').onclick=closeSheet;

/* refresh when returning to the app */
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&me&&!$('#app').hidden&&!document.activeElement.closest?.('textarea,input')&&$('#sheet').hidden){await Promise.all([load(),XP.load()]);render()}});
/* ---------- reason popover (optional note when skipping) ---------- */
let reasonCtx=null;
function hideReason(){reasonCtx=null;$('#reason').hidden=true}
function askReason(table,id,chips){
  /* never pop the reason box over the card: add a small "Why?" button to the toast instead */
  const t=$('#toast');if(!t)return;const b=document.createElement('button');b.type='button';b.textContent='Why?';
  b.onclick=()=>{t.classList.remove('on');openReason(table,id,chips)};
  const first=t.querySelector('button');first?t.insertBefore(b,first):t.appendChild(b);
  t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),5000);
}
function openReason(table,id,chips){
  reasonCtx={table,id};const R=$('#reason'),inp=$('#reasonInput');inp.value='';
  $('#reasonChips').innerHTML=(chips||[]).map(c=>`<button type="button" class="rchip">${esc(c)}</button>`).join('');
  $$('#reasonChips .rchip').forEach(b=>b.onclick=()=>{inp.value=b.textContent;submitReason()});
  R.hidden=false;R.classList.remove('in');void R.offsetWidth;R.classList.add('in');
}
document.addEventListener('pointerdown',e=>{const R=$('#reason');if(R&&!R.hidden&&!R.contains(e.target))hideReason()},true);
async function submitReason(){
  if(!reasonCtx)return;const {table,id}=reasonCtx,v=$('#reasonInput').value.trim();hideReason();if(!v)return;
  const {data,error}=await sb.from(table).update({reject_reason:v}).eq('id',id).select();
  if(error||!data||!data.length){toast('Could not save reason');return}
  const arr=table==='x_posts'?XP.rows():rows;const i=arr.findIndex(r=>r.id===id);if(i>=0)arr[i]=data[0];toast('Reason saved');
}
$('#reasonSkip').onclick=hideReason;$('#reasonSubmit').onclick=submitReason;
$('#reasonInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitReason()}else if(e.key==='Escape'){e.stopPropagation();hideReason()}});
XA.init({sb,$,$$,esc,toast,fmtN,ago,full});
XP.init({sb,$,$$,esc,toast,ICON,fmtN,ago,full,initials,askReason,hideReason,closeSheet,setTab,getTab:()=>tab,getSection:()=>section,render,C});
// expose for tests
window.__xr={get rows(){return rows},load,render,front:id=>{front.unshift(id);render()}};
})();
