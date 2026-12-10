/* Analytics tab: daily volume vs target, results of pushed items, acceptance, followers. Read-only; numbers come from Supabase
   (x_replies / x_posts pushed_at + my_* metrics filled by scripts/metrics_refresh.py, x_account_snapshots). Nothing is invented: no data = empty state. */
window.XA=(()=>{
'use strict';
let K=null,R=[],P=[],S=[],loaded=false,err='';
const TARGET={replies:100,posts:10};
const ET='America/New_York';
const day=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:ET});
const short=d=>{const [y,m,dd]=d.split('-');return +m+'/'+ +dd};
const num=n=>n==null?'0':Math.round(n).toLocaleString('en-US');
const avg=(t,n)=>n?(t/n>=100?Math.round(t/n).toLocaleString('en-US'):(Math.round(t/n*10)/10).toString()):'0';
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'0%';
const trunc=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s};
const MET=[['my_impressions','Impressions'],['my_likes','Likes'],['my_replies','Replies'],['my_reposts','Reposts'],['my_bookmarks','Bookmarks']];
async function pull(table,cols,order){
  let out=[];for(let from=0;from<20000;from+=1000){
    const {data,error}=await K.sb.from(table).select(cols).order(order,{ascending:false}).range(from,from+999);
    if(error)throw error;out=out.concat(data);if(data.length<1000)break}
  return out}
const M='my_impressions,my_likes,my_replies,my_reposts,my_bookmarks,my_metrics_at';
async function load(){
  try{
    [R,P,S]=await Promise.all([
      pull('x_replies','id,status,pushed_at,pushed_reply_url,reply_text,suggested_reply,author_handle,reject_reason,created_at,'+M,'created_at'),
      pull('x_posts','id,status,pushed_at,posted_url,post_text,text,reject_reason,media,created_at,'+M,'created_at'),
      pull('x_account_snapshots','id,taken_at,followers,following,tweet_count','taken_at')]);
    S.sort((a,b)=>new Date(a.taken_at)-new Date(b.taken_at));err=''}
  catch(e){err=e.message||String(e)}
  loaded=true}
const pushedOf=a=>a.filter(r=>r.status==='pushed'&&r.pushed_at);
function perDay(a,n=14){
  const m={};pushedOf(a).forEach(r=>{const d=day(r.pushed_at);m[d]=(m[d]||0)+1});
  const out=[];const base=Date.now();
  for(let i=n-1;i>=0;i--){const d=day(base-i*864e5);out.push({d,n:m[d]||0})}
  return out}
function bars(series,target,label){
  const W=360,H=120,pl=26,pb=16,pt=8,pr=6,iw=W-pl-pr,ih=H-pb-pt;
  const mx=Math.max(target,...series.map(s=>s.n))*1.08,bw=iw/series.length;
  const y=v=>pt+ih-(v/mx)*ih;
  let g=`<line x1="${pl}" y1="${pt+ih}" x2="${W-pr}" y2="${pt+ih}" class="an-ax"/>`;
  series.forEach((s,i)=>{const x=pl+i*bw+bw*.18,w=bw*.64,h=Math.max(0,pt+ih-y(s.n));
    g+=`<rect x="${x.toFixed(1)}" y="${y(s.n).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="an-bar${i===series.length-1?' today':''}${s.n>=target?' hit':''}"><title>${short(s.d)}: ${s.n}</title></rect>`;
    if(i%3===(series.length-1)%3||i===series.length-1)g+=`<text x="${(x+w/2).toFixed(1)}" y="${H-3}" class="an-tx" text-anchor="middle">${short(s.d)}</text>`});
  g+=`<line x1="${pl}" y1="${y(target).toFixed(1)}" x2="${W-pr}" y2="${y(target).toFixed(1)}" class="an-target"/><text x="${pl-4}" y="${(y(target)+3).toFixed(1)}" class="an-tx" text-anchor="end">${target}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="an-svg" role="img" aria-label="${label}, last 14 days against a target of ${target}">${g}</svg>`}
function volume(kind,arr,target,title){
  const s=perDay(arr),today=s[s.length-1].n,p=Math.min(100,today/target*100);
  const tot=s.reduce((a,x)=>a+x.n,0);
  return `<div class="an-card an-vol" data-kind="${kind}"><div class="an-h"><span>${title}</span><span class="an-sub">today (ET)</span></div>
  <div class="an-big"><b data-k="today">${today}</b><span> / ${target} ${kind}</span><em class="an-pc">${Math.round(p)}%</em></div>
  <div class="an-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${today}"><i style="width:${p.toFixed(1)}%" class="${today>=target?'hit':''}"></i></div>
  ${bars(s,target,title)}<div class="an-foot muted">last 14 days: ${tot} pushed, dashed line = ${target} a day</div></div>`}
function sum(a,k){return a.reduce((t,r)=>t+(r[k]||0),0)}
function measured(a){return pushedOf(a).filter(r=>r.my_metrics_at)}
function results(){
  const mr=measured(R),mp=measured(P),nr=pushedOf(R).length,np=pushedOf(P).length;
  const all=[...mr,...mp];const upd=all.map(r=>+new Date(r.my_metrics_at)).sort((a,b)=>b-a)[0];
  if(!all.length)return `<div class="an-card an-res"><div class="an-h"><span>Results</span></div><div class="an-empty">No numbers yet. They appear after the first <code>metrics_refresh.py</code> run on pushed items.</div></div>`;
  const row=([k,l])=>`<tr><th>${l}</th><td data-m="r-${k}">${num(sum(mr,k))}</td><td class="muted">${mr.length?avg(sum(mr,k),mr.length):'-'}</td><td data-m="p-${k}">${mp.length?num(sum(mp,k)):'-'}</td><td class="muted">${mp.length?avg(sum(mp,k),mp.length):'-'}</td></tr>`;
  return `<div class="an-card an-res"><div class="an-h"><span>Results</span><span class="an-sub">measured ${mr.length} of ${nr} replies, ${mp.length} of ${np} posts${upd?' · updated '+(K.ago(upd)==='now'?'just now':K.ago(upd)+' ago'):''}</span></div>
  <table class="an-t"><thead><tr><th></th><th>Replies</th><th>avg each</th><th>Posts</th><th>avg each</th></tr></thead><tbody>${MET.map(row).join('')}</tbody></table>
  ${np?'':'<div class="an-note muted">No posts pushed yet, so there are no post numbers.</div>'}</div>`}
function top(kind,arr,title){
  const urlK=kind==='replies'?'pushed_reply_url':'posted_url';
  const t=measured(arr).filter(r=>r[urlK]).sort((a,b)=>(b.my_impressions||0)-(a.my_impressions||0)).slice(0,10);
  if(!t.length)return `<div class="an-card an-top" data-kind="${kind}"><div class="an-h"><span>${title}</span><span class="an-sub">by impressions</span></div><div class="an-empty">${kind==='posts'?'No posts pushed and measured yet.':'Nothing measured yet.'}</div></div>`;
  const mx=Math.max(1,t[0].my_impressions||0);
  return `<div class="an-card an-top" data-kind="${kind}"><div class="an-h"><span>${title}</span><span class="an-sub">by impressions</span></div><ol class="an-list">${t.map(r=>{
    const txt=kind==='replies'?(r.reply_text||r.suggested_reply):(r.post_text||r.text||(Array.isArray(r.media)&&r.media.length?'(image post)':''));
    const who=kind==='replies'&&r.author_handle?`<span class="muted">@${K.esc(String(r.author_handle).replace(/^@/,''))}</span> `:'';
    return `<li><a href="${K.esc(r[urlK])}" target="_blank" rel="noopener"><span class="an-txt">${who}${K.esc(trunc(txt,90))}</span><span class="an-bar2"><i style="width:${Math.max(3,(r.my_impressions||0)/mx*100).toFixed(0)}%"></i></span></a><span class="an-nums"><b>${num(r.my_impressions)}</b><span class="muted"> views · ${num(r.my_likes)} likes · ${num(r.my_replies)} replies</span></span></li>`}).join('')}</ol></div>`}
function acc(){
  const f=a=>{const ok=a.filter(r=>['accepted','pushed'].includes(r.status)).length,no=a.filter(r=>r.status==='rejected').length;return {ok,no,n:ok+no}};
  const fr=f(R),fp=f(P);
  const line=(l,x)=>x.n?`<div class="an-acc"><div class="an-accl"><span>${l}</span><b>${pct(x.ok,x.n)} accepted</b></div><div class="an-split"><i class="ok" style="width:${x.ok/x.n*100}%"></i><i class="no" style="width:${x.no/x.n*100}%"></i></div><div class="muted an-accn">${x.ok} accepted · ${x.no} rejected</div></div>`:`<div class="an-acc"><div class="an-accl"><span>${l}</span><b class="muted">no decisions yet</b></div></div>`;
  const rs={};[...R,...P].filter(r=>r.status==='rejected'&&r.reject_reason&&r.reject_reason.trim()).forEach(r=>{const k=r.reject_reason.trim().toLowerCase();rs[k]=(rs[k]||0)+1});
  const top=Object.entries(rs).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5);
  return `<div class="an-card an-accept"><div class="an-h"><span>Acceptance</span><span class="an-sub">approved vs rejected</span></div>${line('Replies',fr)}${line('Posts',fp)}
  <div class="an-h2">Top reject reasons</div>${top.length?`<ul class="an-reasons">${top.map(([k,v])=>`<li><span>${K.esc(trunc(k,60))}</span><b>${v}</b></li>`).join('')}</ul>`:'<div class="an-empty small">No reasons given yet.</div>'}</div>`}
function followers(){
  if(!S.length)return `<div class="an-card an-fol"><div class="an-h"><span>Followers</span><span class="an-sub">@jakeryanirl</span></div><div class="an-empty">No snapshots yet. Each <code>metrics_refresh.py</code> run adds one.</div></div>`;
  const last=S[S.length-1],first=S[0],d=last.followers-first.followers;
  let chart='';
  if(S.length>=2){
    const W=360,H=110,pl=34,pr=8,pt=10,pb=16,t0=+new Date(first.taken_at),t1=+new Date(last.taken_at)||t0+1,lo=Math.min(...S.map(s=>s.followers)),hi=Math.max(...S.map(s=>s.followers)),pad=Math.max(1,(hi-lo)*.2);
    const X=t=>pl+(t1===t0?0:(t-t0)/(t1-t0))*(W-pl-pr),Y=v=>pt+(H-pt-pb)*(1-(v-(lo-pad))/((hi+pad)-(lo-pad)));
    const pts=S.map(s=>`${X(+new Date(s.taken_at)).toFixed(1)},${Y(s.followers).toFixed(1)}`).join(' ');
    chart=`<svg viewBox="0 0 ${W} ${H}" class="an-svg" role="img" aria-label="Followers over time"><polyline points="${pts}" class="an-line"/>${S.map(s=>`<circle cx="${X(+new Date(s.taken_at)).toFixed(1)}" cy="${Y(s.followers).toFixed(1)}" r="2.6" class="an-dot"><title>${s.followers} on ${K.full(s.taken_at)}</title></circle>`).join('')}<text x="${pl-4}" y="${pt+4}" class="an-tx" text-anchor="end">${hi}</text><text x="${pl-4}" y="${H-pb}" class="an-tx" text-anchor="end">${lo}</text><text x="${pl}" y="${H-3}" class="an-tx">${short(day(first.taken_at))}</text><text x="${W-pr}" y="${H-3}" class="an-tx" text-anchor="end">${short(day(last.taken_at))}</text></svg>`}
  else chart=`<div class="an-empty small">One snapshot so far. The trend line appears after the next refresh.</div>`;
  return `<div class="an-card an-fol"><div class="an-h"><span>Followers</span><span class="an-sub">@jakeryanirl · ${S.length} snapshot${S.length>1?'s':''}</span></div>
  <div class="an-big"><b data-k="followers">${num(last.followers)}</b>${S.length>1?`<em class="an-pc ${d>=0?'up':'down'}">${d>=0?'+':''}${d} since ${short(day(first.taken_at))}</em>`:''}</div>${chart}
  <div class="an-foot muted">${last.following!=null?num(last.following)+' following · ':''}${last.tweet_count!=null?num(last.tweet_count)+' posts · ':''}as of ${K.full(last.taken_at)}</div></div>`}
function render(){
  const el=K.$('#p-analytics');if(!el)return;
  if(!loaded){el.innerHTML='<div class="an-empty" style="margin:40px auto">Loading analytics…</div>';return}
  if(err){el.innerHTML=`<div class="an-card"><div class="an-empty">Could not load analytics: ${K.esc(err)}</div></div>`;return}
  el.innerHTML=`<div class="an-grid">
   ${volume('replies',R,TARGET.replies,'Replies pushed')}${volume('posts',P,TARGET.posts,'Posts pushed')}${followers()}
   ${results()}${acc()}
   ${top('replies',R,'Top 10 replies')}${top('posts',P,'Top 10 posts')}</div>`}
function init(core){K=core}
return {init,load,render,_state:()=>({R,P,S})};
})();
