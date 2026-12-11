"""Hand-drawn 'sketch' style: rough.js (SVG) over a paper background. Needs a real browser (Playwright), JS runs in-page."""
import os, re
from designs import esc, lines, doc, HERE
PAPER, INK, ORANGE, BLUE, YEL = '#FBF6EA', '#1B1A17', '#FF5A1F', '#2457F5', '#FFD84D'
ROUGH = open(os.path.join(HERE, 'vendor', 'rough.js')).read()

BASE = f"""*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{background:{PAPER}}} body{{color:{INK};font-family:'Patrick Hand',cursive}}
.paper{{position:absolute;inset:0;background-image:repeating-linear-gradient(transparent 0 61px, #E7DFCB 61px 63px)}}
svg#rc{{position:absolute;inset:0;width:100%;height:100%;overflow:visible}}
.rel{{position:relative}}
.hl{{position:relative}}
"""
JS = """
const svg=document.getElementById('rc'); const rc=rough.svg(svg);
const R=(el)=>{const b=el.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height}};
const add=(n)=>svg.appendChild(n);
function line(x1,y1,x2,y2,o){add(rc.line(x1,y1,x2,y2,Object.assign({stroke:'#1B1A17',strokeWidth:5,roughness:1.6,seed:3},o||{})))}
function rect(x,y,w,h,o){add(rc.rectangle(x,y,w,h,Object.assign({stroke:'#1B1A17',strokeWidth:5,roughness:1.8,seed:5},o||{})))}
function ell(x,y,w,h,o){add(rc.ellipse(x,y,w,h,Object.assign({stroke:'#1B1A17',strokeWidth:5,roughness:1.8,seed:9},o||{})))}
function under(el,o){for(const b of el.getClientRects()){add(rc.line(b.left-6,b.top+b.height*0.86,b.left+b.width+6,b.top+b.height*0.84,Object.assign({stroke:'#FFD84D',strokeWidth:b.height*0.34,roughness:1.4,seed:11},o||{})))}}
function arrow(x1,y1,x2,y2,o){o=Object.assign({stroke:'#1B1A17',strokeWidth:6,roughness:1.5,seed:4},o||{});add(rc.line(x1,y1,x2,y2,o));
 const a=Math.atan2(y2-y1,x2-x1),L=34;add(rc.line(x2,y2,x2-L*Math.cos(a-0.5),y2-L*Math.sin(a-0.5),o));add(rc.line(x2,y2,x2-L*Math.cos(a+0.5),y2-L*Math.sin(a+0.5),o))}
"""
def page(css, body, script, w, h):
    return doc(BASE + css, f'<div style="position:relative;width:{w}px;height:{h}px;overflow:hidden"><div class="paper"></div><svg id="rc" viewBox="0 0 {w} {h}"></svg>{body}</div>'
               f'<script>{ROUGH}</script><script>{JS}\ndocument.fonts.ready.then(()=>{{{script}\ndocument.body.dataset.ready=1}});</script>')

def carousel_slide(post, i):
    s = post['slides'][i]; n = len(post['slides']); W, H = 1080, 1350
    m = re.match(r'^(\d+)\.\s*(.*)$', s['head']); num, head = (m.group(1), m.group(2)) if m else (None, s['head'])
    hl = s.get('hl'); t = esc(head)
    if hl and esc(hl) in t: t = t.replace(esc(hl), f'<span class="hl" id="hl">{esc(hl)}</span>', 1)
    css = f"""
.top{{position:absolute;left:84px;right:84px;top:80px;display:flex;justify-content:space-between;align-items:center;font-family:'Caveat';font-weight:700;font-size:54px}}
.kick{{color:{BLUE};font-size:52px}}
.pg{{width:130px;height:84px;display:flex;align-items:center;justify-content:center;font-size:52px}}
.num{{position:absolute;left:84px;top:250px;width:250px;height:250px;display:flex;align-items:center;justify-content:center;font-family:'Caveat';font-weight:700;font-size:230px;color:{ORANGE};line-height:1}}
.head{{position:absolute;left:84px;right:84px;top:580px;font-family:'Caveat';font-weight:700;font-size:146px;line-height:1.0}}
.body{{position:absolute;left:84px;right:104px;top:925px;font-size:56px;line-height:1.35;color:#3d3a33}}
.hand{{position:absolute;left:84px;bottom:76px;font-family:'Caveat';font-weight:700;font-size:48px}}
"""
    body = f"""<div class="top"><div class="kick" id="kick">{esc(post['kicker'])}</div><div class="pg" id="pg">{i+1}/{n}</div></div>
<div class="num" id="num">{num or ''}</div><div class="head">{t}</div><div class="body">{esc(s['body'])}</div><div class="hand">{esc(post['handle'])}</div>"""
    script = f"""
rect(30,30,{W-60},{H-60},{{strokeWidth:6,roughness:2.2,seed:2}});
under(document.getElementById('kick'),{{stroke:'#BFD0FF',strokeWidth:22,seed:6}});
const pg=R(document.getElementById('pg'));ell(pg.x+pg.w/2,pg.y+pg.h/2,pg.w+6,pg.h+4);
{"const nm=R(document.getElementById('num'));ell(nm.x+nm.w/2,nm.y+nm.h/2,nm.w-6,nm.h-6,{stroke:'#FF5A1F',strokeWidth:8,seed:12});" if num else ""}
const h=document.getElementById('hl'); if(h) under(h);
{"arrow(%d,%d,%d,%d);" % (W-300, H-100, W-110, H-100) if i < n-1 else "ell(%d,%d,150,90,{stroke:'#FF5A1F',strokeWidth:7});" % (W-190, H-100)}
""" + ("" if i < n-1 else f"\n")
    if i == n-1:
        body += f'<div style="position:absolute;right:112px;bottom:78px;width:150px;text-align:center;font-family:Caveat;font-weight:700;font-size:64px;color:{ORANGE}">done</div>'
    return page(css, body, script, W, H), (W, H)

def bar_chart(post):
    W = H = 1080; bars = post['bars']; mx = max(b['value'] for b in bars)
    css = f"""
.title{{position:absolute;left:84px;top:70px;font-family:'Caveat';font-weight:700;font-size:132px;line-height:1}}
.sub{{position:absolute;left:88px;top:215px;font-family:'Caveat';font-weight:700;font-size:62px;color:{ORANGE}}}
.lbl{{position:absolute;font-family:'Caveat';font-weight:700;font-size:62px;text-align:center;width:360px}}
.note{{position:absolute;font-family:'Patrick Hand';font-size:50px;text-align:center;width:360px}}
.foot{{position:absolute;left:84px;right:84px;bottom:50px;display:flex;justify-content:space-between;font-family:'Caveat';font-weight:700;font-size:46px;color:#5b564a}}
"""
    base_y = 850; max_h = 520; xs = [330, 760]; bw = 230
    items = ''; script = f"line(150,{base_y},960,{base_y},{{strokeWidth:7}});line(150,{base_y},150,330,{{strokeWidth:7,seed:8}});\n"
    for x, b in zip(xs, bars):
        h = round(max_h * b['value'] / mx); y = base_y - h
        col = ORANGE if b['color'] == 'orange' else BLUE
        script += f"rect({x-bw//2},{y},{bw},{h},{{fill:'{col}',fillStyle:'hachure',hachureGap:12,fillWeight:5,stroke:'{col}',strokeWidth:5,seed:{20+b['value']}}});\n"
        items += f'<div class="note" style="left:{x-180}px;top:{y-82}px">{esc(b["note"])}</div><div class="lbl" style="left:{x-180}px;top:{base_y+30}px">{esc(b["label"])}</div>'
    script += "arrow(430,290,300,340,{strokeWidth:5});\n"
    items += f'<div class="sub" style="left:450px;top:240px;font-size:56px"></div>'
    body = f"""<div class="title">{esc(post['title'])}</div><div class="sub">({esc(post['subtitle'])})</div>{items}<div class="foot"><div>{esc(post['handle'])}</div><div>{esc(post['footer'])}</div></div>"""
    script = script.replace("arrow(430,290,300,340,{strokeWidth:5});\n", "")
    return page(css, body, script, W, H), (W, H)

def bingo(post):
    W = H = 1080; hi = post.get('highlight', 4)
    x0, y0, cw, ch = 90, 230, 300, 250
    cells = ''
    script = ''
    for k, c in enumerate(post['cells']):
        r, cc = divmod(k, 3); x = x0 + cc*cw; y = y0 + r*ch
        cells += f'<div class="c" style="left:{x}px;top:{y}px;width:{cw}px;height:{ch}px">{lines(c)}</div>'
        if k == hi:
            script += f"rect({x+10},{y+10},{cw-20},{ch-20},{{fill:'#FFD84D',fillStyle:'hachure',hachureGap:9,fillWeight:4,stroke:'#FF5A1F',strokeWidth:6,seed:31}});\nell({x+cw/2},{y+ch/2},{cw-30},{ch-40},{{stroke:'#FF5A1F',strokeWidth:6,seed:33}});\n"
    for k in range(4):
        script += f"line({x0},{y0+k*ch},{x0+3*cw},{y0+k*ch},{{strokeWidth:6,seed:{40+k}}});line({x0+k*cw},{y0},{x0+k*cw},{y0+3*ch},{{strokeWidth:6,seed:{50+k}}});\n"
    css = f"""
.title{{position:absolute;left:0;right:0;top:60px;text-align:center;font-family:'Caveat';font-weight:700;font-size:150px;line-height:1}}
.c{{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Patrick Hand';font-size:44px;line-height:1.15;padding:0 18px;z-index:2}}
.foot{{position:absolute;left:0;right:0;bottom:46px;text-align:center;font-family:'Caveat';font-weight:700;font-size:44px;color:#5b564a}}
"""
    body = f"""<div class="title" id="t">{esc(post['title'])}</div>{cells}<div class="foot">{esc(post['handle'])}</div>"""
    script = "under(document.getElementById('t'),{stroke:'#FFD84D',strokeWidth:34,seed:7});\n" + script
    return page(css, body, script, W, H), (W, H)
