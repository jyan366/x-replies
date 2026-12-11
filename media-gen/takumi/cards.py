"""Takumi-style cards (cream, Space Grotesk + Inter, orange/blue accents): generic carousel slides, charts, terminal cards, memes with real template blanks.
Everything returns (html, (w, h)). All text is pre-wrapped with PIL (fit.py) so Takumi and Chromium lay out identically."""
import re, base64, os, math
from designs import esc, doc, BASE, INK, CREAM, ORANGE, BLUE, MUTE
import fit
GREEN = '#168C50'
COL = {'ink': INK, 'blue': BLUE, 'orange': ORANGE, 'mute': MUTE, 'green': GREEN, 'white': '#FFFFFF', 'cream': CREAM, 'body': '#4B463D'}
br = lambda lines: '<br/>'.join(esc(l) for l in lines)

# ------------------------------------------------------------------ carousel slides (1080x1350)
W, H = 1080, 1350
def slide(post, i):
    """slide dict: kicker, blocks[{t, w:'xb'|'md', s:size, c:color, gap}], bullets[], dark. A first block like '1. text' becomes the big orange numeral layout."""
    s = post['slides'][i]; n = len(post['slides']); dark = s.get('dark', False)
    fg, bg = ('#F4EFE6', '#15130F') if dark else (INK, CREAM)
    blocks = [dict(b) for b in s.get('blocks', [])]
    numeral, hl = None, None
    if blocks and blocks[0].get('w') == 'xb':
        m = re.match(r'^(\d+)\.\s+(.*)$', blocks[0]['t'])
        if m:
            numeral = m.group(1); blocks[0]['t'] = m.group(2)
            words = blocks[0]['t'].split()
            hl = ' '.join(words[-2:]) if len(words) >= 4 else None
    CW = W - 176                      # content width
    avail = 860
    kicker = s.get('kicker')
    bullets = s.get('bullets') or []
    def build(k):
        els, tot = [], 0
        if numeral:
            ns = (330 if not bullets else 230) * min(k, 1.0); nh = ns * 0.72; els.append(('num', ns, nh)); tot += nh + 40 * k
        for b in blocks:
            xb = b.get('w') == 'xb'
            size = max(20, round(b['s'] * 1.0 * k)); fam, wg, lh = ('sg', 700, 1.04) if xb else ('inter', 500, 1.3)
            if not xb: size = round(size * 0.92)
            tr = -0.03 if xb else 0
            lines = fit.wrap(b['t'], fam, size, wg, CW, tr)
            h = len(lines) * size * lh; gap = b.get('gap', 24) * k
            els.append(('blk', b, size, lines, fam, h, gap, tr)); tot += h + gap
        if bullets:
            bs = max(24, round(50 * k * 0.92)); items = []
            for t in bullets:
                lines = fit.wrap(t, 'inter', bs, 500, CW - 64); h = len(lines) * bs * 1.3; items.append((lines, bs, h)); tot += h + 20 * k
            els.append(('bul', items)); tot += 20 * k
        return els, tot
    k = 1.0
    while k > 0.45:
        els, tot = build(k)
        if tot <= avail: break
        k -= 0.03
    els, tot = build(k)
    html = ''
    for e in els:
        if e[0] == 'num':
            html += f'<div class="num" style="font-size:{round(e[1])}px;height:{round(e[2])}px;margin-bottom:{round(40*k)}px">{numeral}</div>'
        elif e[0] == 'blk':
            _, b, size, lines, fam, h, gap, tr = e
            xb = b.get('w') == 'xb'; color = COL.get(b.get('c', 'ink'), b.get('c'))
            if color == INK and dark: color = fg
            if b.get('c') == 'body' and dark: color = '#E6E1D6'
            txt = br(lines)
            if hl and b is blocks[0] and esc(hl) in txt:
                txt = txt.replace(esc(hl), f'<span class="hl">{esc(hl)}</span>', 1)
            style = (f"font-family:'Space Grotesk';font-weight:700;letter-spacing:-0.03em;line-height:1.04" if xb else "font-family:'Inter';font-weight:500;line-height:1.3")
            html += f'<div style="{style};font-size:{size}px;color:{color};margin-bottom:{round(gap)}px">{txt}</div>'
        else:
            for lines, bs, h in e[1]:
                html += f'<div class="bul"><div class="dot" style="margin-top:{round(bs*0.4)}px"></div><div style="font-family:\'Inter\';font-weight:500;font-size:{bs}px;line-height:1.3;color:{"#E6E1D6" if dark else "#2B2822"}">{br(lines)}</div></div>'
    pk = len(kicker or '') ; ksz = 34 if pk <= 36 else (30 if pk <= 46 else 26)
    kick = f'<div class="kick" style="font-size:{ksz}px">{esc(kicker)}</div>' if kicker else '<div></div>'
    segs = ''.join(f'<div class="seg {"on" if q<=i else ""}"></div>' for q in range(n))
    last = i == n - 1
    arrow = ('<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' if last else
             f'<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="{bg if dark else "#fff"}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>')
    css = f"""*{{box-sizing:border-box;margin:0;padding:0}}html,body{{background:{bg}}}body{{color:{fg}}}
.dots{{position:absolute;left:0;top:0;width:{W}px;height:{H}px;background-image:radial-gradient({'#2A2824' if dark else '#D8D0BF'} 2.5px, transparent 2.5px);background-size:44px 44px;opacity:.55}}
.card{{position:relative;width:{W}px;height:{H}px;padding:88px 88px 80px;display:flex;flex-direction:column;overflow:hidden}}
.top{{display:flex;justify-content:space-between;align-items:center;position:relative}}
.kick{{font-family:'Space Grotesk';font-weight:600;color:{'#FFB08A' if dark else BLUE};background:{'#2A2824' if dark else '#E3EAFE'};padding:14px 26px;border-radius:999px}}
.pg{{font-family:'Space Grotesk';font-weight:600;font-size:34px;color:{'#8A8478' if dark else MUTE}}}
.mid{{position:relative;flex:1;display:flex;flex-direction:column;justify-content:center}}
.num{{font-family:'Space Grotesk';font-weight:700;line-height:.8;letter-spacing:-0.04em;color:{ORANGE}}}
.hl{{background:linear-gradient(transparent 58%, {'#7A3A1E' if dark else '#FFC9A6'} 58%, {'#7A3A1E' if dark else '#FFC9A6'} 92%, transparent 92%)}}
.bul{{display:flex;margin-bottom:20px}}
.dot{{width:22px;height:22px;border-radius:11px;background:{ORANGE};margin-right:26px;flex-shrink:0;margin-left:4px}}
.bot{{position:relative;display:flex;flex-direction:column}}
.segs{{display:flex}}
.seg{{flex:1;height:10px;border-radius:6px;background:{'#3A3731' if dark else '#DDD5C4'};margin-right:12px}}
.seg.on{{background:{fg}}}
.row{{display:flex;justify-content:space-between;align-items:center;margin-top:36px}}
.handle{{font-family:'Space Grotesk';font-weight:600;font-size:34px;color:{fg}}}
.next{{width:92px;height:92px;border-radius:46px;background:{ORANGE if last else (fg if dark else INK)};display:flex;align-items:center;justify-content:center}}
"""
    body = f"""<div class="card"><div class="dots"></div><div class="top">{kick}<div class="pg">{i+1}/{n}</div></div>
<div class="mid">{html}</div><div class="bot"><div class="segs">{segs}</div><div class="row"><div class="handle">{esc(post.get('handle','@jakeryanirl'))}</div><div class="next">{arrow}</div></div></div></div>"""
    return doc(css, body), (W, H)

# ------------------------------------------------------------------ chart shells (1080x1080)
S = 1080
def shell(title, sub, inner, foot_l='@jakeryanirl', foot_r=''):
    tsz, tl = fit.fit_box(title, 'sg', 700, S - 168, 190, 92, 40, 1.0, -0.03)
    subh = f'<div class="stamp">{esc(sub)}</div>' if sub else ''
    css = BASE + f"""
.card{{position:relative;width:{S}px;height:{S}px;padding:76px 84px 64px;display:flex;flex-direction:column;overflow:hidden}}
.title{{position:relative;font-family:'Space Grotesk';font-weight:700;font-size:{tsz}px;line-height:1.0;letter-spacing:-0.03em}}
.sub{{position:relative;margin-top:22px;display:flex;height:50px}}
.stamp{{font-family:'Space Grotesk';font-weight:600;font-size:28px;color:{ORANGE};border:3px solid {ORANGE};padding:7px 20px;border-radius:12px;letter-spacing:1px;text-transform:uppercase;display:flex}}
.plot{{position:relative;flex:1;display:flex}}
.foot{{position:relative;display:flex;justify-content:space-between;font-family:'Space Grotesk';font-weight:600;font-size:30px;color:{MUTE};height:36px}}
"""
    body = f'<div class="card"><div class="dots"></div><div class="title">{br(tl)}</div><div class="sub">{subh}</div><div class="plot">{inner}</div><div class="foot"><div>{esc(foot_l)}</div><div>{esc(foot_r)}</div></div></div>'
    return doc(css, body), (S, S)

def bars(post):
    bs = post['bars']; n = len(bs); mx = max(b['value'] for b in bs); PH = 470
    colw = min(250, int(860 / n) - 70)
    cols = ''
    for b in bs:
        h = round(PH * b['value'] / mx * 0.95); c = COL[b['color']]
        note = f'<div class="note">{esc(b["note"])}</div>' if b.get('note') else ''
        cols += f'<div class="col" style="width:{colw+60}px">{note}<div style="width:{colw}px;height:{h}px;background:{c};border-radius:18px 18px 0 0"></div></div>'
    labs = ''.join(f'<div class="lab" style="width:{colw+60}px">{br(l["label"].split(chr(10)))}</div>' for l in bs for l in [l])
    yl = f'<div class="yl">{esc(post["ylabel"])} &#8593;</div>' if post.get('ylabel') else ''
    inner = f"""<div style="position:relative;flex:1;display:flex;flex-direction:column;padding:10px 20px 0 20px">{yl}
<div style="display:flex;flex:1;align-items:flex-end;justify-content:center;border-bottom:6px solid {INK};padding:0 10px">{cols}</div>
<div style="display:flex;justify-content:center;margin-top:16px;height:92px">{labs}</div></div>"""
    t, sz = shell(post['title'], post.get('subtitle'), inner, post.get('handle', '@jakeryanirl'), post.get('footer', ''))
    t = t.replace('</style>', f".col{{display:flex;flex-direction:column;align-items:center;justify-content:flex-end}}.note{{font-family:'Inter';font-weight:700;font-size:38px;margin-bottom:14px}}.lab{{font-family:'Space Grotesk';font-weight:600;font-size:{34 if n<=2 else 26}px;text-align:center;line-height:1.15;color:{INK}}}.yl{{font-family:'Space Grotesk';font-weight:600;font-size:26px;color:{MUTE};margin-bottom:6px}}</style>", 1)
    return t, sz

def hbars(post):
    bs = post['bars']; mx = max(b['value'] for b in bs); rows = ''
    for b in bs:
        w = round(560 * b['value'] / mx)
        rows += f'<div class="r"><div class="rl">{br(b["label"].split(chr(10)))}</div><div style="width:{w}px;height:62px;background:{COL[b["color"]]};border-radius:0 14px 14px 0"></div></div>'
    inner = f'<div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding-top:10px">{rows}</div>'
    t, sz = shell(post['title'], post.get('subtitle'), inner, post.get('handle', '@jakeryanirl'), post.get('footer', ''))
    t = t.replace('</style>', f".r{{display:flex;align-items:center;margin-bottom:26px}}.rl{{width:300px;text-align:right;padding-right:26px;font-family:'Space Grotesk';font-weight:600;font-size:30px;line-height:1.1;color:{INK}}}</style>", 1)
    return t, sz

def quadrant(post):
    c = post['cells']  # [tl, tr, bl, br]
    def cell(tx, hi, mute):
        col = MUTE if mute else INK
        return f'<div class="q" style="background:{"#C9E3D4" if hi else "transparent"}"><div style="font-family:\'Space Grotesk\';font-weight:700;font-size:38px;line-height:1.12;color:{col};text-align:center">{br(tx.split(chr(10)))}</div></div>'
    grid = f"""<div style="position:relative;flex:1;display:flex;flex-direction:column;padding:6px 0 0 0"><div class="yl3">{esc(post['ylabel'].replace('>','').strip())} &#8593;</div>
<div style="display:flex;flex-direction:column;flex:1;border:6px solid {INK}">
<div style="display:flex;flex:1;border-bottom:6px solid {INK}">{cell(c[0],True,False)}<div style="width:6px;background:{INK}"></div>{cell(c[1],False,False)}</div>
<div style="display:flex;flex:1">{cell(c[2],False,True)}<div style="width:6px;background:{INK}"></div>{cell(c[3],False,False)}</div></div>
<div class="xl">{esc(post['xlabel'].replace('>','').strip())} &#8594;</div></div>"""
    t, sz = shell(post['title'], post.get('subtitle'), grid, post.get('handle', '@jakeryanirl'), post.get('footer', ''))
    t = t.replace('</style>', f".q{{flex:1;display:flex;align-items:center;justify-content:center;padding:20px}}.yl3{{font-family:'Space Grotesk';font-weight:600;font-size:28px;color:{MUTE};margin-bottom:12px;height:34px}}.xl{{font-family:'Space Grotesk';font-weight:600;font-size:28px;color:{MUTE};margin-top:14px;text-align:center;height:34px}}.yl2{{position:absolute;left:6px;top:46%;font-family:'Space Grotesk';font-weight:600;font-size:26px;color:{MUTE};transform:rotate(-90deg);transform-origin:left top;width:420px;margin-left:30px;margin-top:230px}}</style>", 1)
    return t, sz

def line_chart(post):
    import numpy as np
    x = np.linspace(0, 10, 300); px = [0, 1, 2.5, 4.5, 6, 6.6, 7.2, 8, 9, 10]; py = [0.2, 0.35, 0.6, 0.92, 0.88, 0.55, 0.2, 0.14, 0.18, 0.12]
    y = np.interp(x, px, py); k = np.ones(20) / 20; y = np.convolve(np.pad(y, 10, mode='edge'), k, mode='same')[10:-10]
    PW, PHt = 860, 520
    X = lambda v: 70 + v / 10 * (PW - 90); Y = lambda v: PHt - 40 - v / 1.15 * (PHt - 80)
    d = 'M' + ' L'.join(f'{X(a):.1f} {Y(b):.1f}' for a, b in zip(x, y))
    def ann(txt, tx, ty, ax, ay, w):
        return (f'<div style="position:absolute;left:{X(tx):.0f}px;top:{Y(ty)-18:.0f}px;font-family:\'Inter\';font-weight:700;font-size:30px;color:{INK};white-space:nowrap">{esc(txt)}</div>',
                f'<path d="M{X(tx)+w:.0f} {Y(ty)+14:.0f} L{X(ax):.0f} {Y(ay)-8:.0f}" stroke="{INK}" stroke-width="3" fill="none"/><path d="M{X(ax)-9:.0f} {Y(ay)-18:.0f} L{X(ax):.0f} {Y(ay)-6:.0f} L{X(ax)+10:.0f} {Y(ay)-16:.0f}" stroke="{INK}" stroke-width="3" fill="none"/>')
    a1 = ann('"it works!"', 0.4, 1.08, 4.5, 0.93, 90); a2 = ann('"one quick tweak"', 5.6, 1.12, 6.0, 0.86, 120); a3 = ann('"why is it like this"', 4.4, 0.5, 8.3, 0.16, 240)
    inner = f"""<div style="position:relative;width:{PW}px;height:{PHt}px;margin-top:6px">
<svg width="{PW}" height="{PHt}" viewBox="0 0 {PW} {PHt}"><path d="M70 20 L70 {PHt-40} L{PW-10} {PHt-40}" stroke="{INK}" stroke-width="5" fill="none"/><path d="{d}" stroke="{BLUE}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>{a1[1]}{a2[1]}{a3[1]}</svg>
{a1[0]}{a2[0]}{a3[0]}<div style="position:absolute;left:{PW//2-20}px;top:{PHt-30}px;font-family:'Space Grotesk';font-weight:600;font-size:26px;color:{MUTE}">{esc(post['xlabel'])}</div>
<div style="position:absolute;left:78px;top:-4px;font-family:'Space Grotesk';font-weight:600;font-size:26px;color:{MUTE}">{esc(post['ylabel'])} &#8593;</div></div>"""
    return shell(post['title'], post.get('subtitle'), inner, post.get('handle', '@jakeryanirl'), post.get('footer', ''))

def venn(post):
    t = lambda tx, c: f'<div style="font-family:\'Space Grotesk\';font-weight:700;font-size:38px;line-height:1.1;color:{c};text-align:center">{br(tx.split(chr(10)))}</div>'
    inner = f"""<div style="position:relative;flex:1;margin-top:10px">
<div style="position:absolute;left:70px;top:90px;width:520px;height:520px;border-radius:260px;background:{BLUE};opacity:.55"></div>
<div style="position:absolute;left:390px;top:90px;width:520px;height:520px;border-radius:260px;background:{ORANGE};opacity:.55"></div>
<div style="position:absolute;left:110px;top:310px;width:240px;display:flex;justify-content:center">{t(post['left'],INK)}</div>
<div style="position:absolute;left:630px;top:310px;width:240px;display:flex;justify-content:center">{t(post['right'],INK)}</div>
<div style="position:absolute;left:395px;top:330px;width:190px;display:flex;justify-content:center">{t(post['mid'],'#FFFFFF')}</div></div>"""
    return shell(post['title'], post.get('subtitle'), inner, post.get('handle', '@jakeryanirl'), post.get('footer', ''))

# ------------------------------------------------------------------ terminal cards (dark, mono)
def terminal(post):
    rows = ''
    if post['kind'] == 'changelog':
        rows += f'<div style="font-family:\'Space Grotesk\';font-weight:600;font-size:40px;color:#8A8478;letter-spacing:4px;margin-bottom:56px">{esc(post["title"])}</div>'
        for v, tx in post['rows']:
            rows += f'<div style="display:flex;margin-bottom:46px"><div style="font-family:\'JetBrains Mono\';font-weight:700;font-size:46px;color:#FF8C5A;width:190px">{esc(v)}</div><div style="font-family:\'JetBrains Mono\';font-weight:500;font-size:46px;color:#EBEBEB">{esc(tx)}</div></div>'
        mid = ''
    else:
        for l in post['lines']:
            rows += f'<div style="font-family:\'JetBrains Mono\';font-weight:500;font-size:60px;color:#78BE5A;margin-bottom:30px">{esc(l)}</div>'
    css = f"""*{{box-sizing:border-box;margin:0;padding:0}}html,body{{background:#14181D}}
.card{{position:relative;width:{S}px;height:{S}px;padding:96px 84px 70px;display:flex;flex-direction:column;justify-content:space-between;background:#14181D;overflow:hidden}}"""
    body = f'<div class="card"><div>{rows}</div><div style="font-family:\'Space Grotesk\';font-weight:600;font-size:30px;color:#828C96">{esc(post.get("handle","@jakeryanirl"))}</div></div>'
    return doc(css, body), (S, S)

# ------------------------------------------------------------------ memes on real template blanks
TEMPLATE_DIRS = []
def meme(post, template_path):
    """post['boxes']: [{t, box:[x,y,w,h] fractions of the template, font:'anton'|'inter', color:'white'|'black', stroke:bool, upper:bool, rot:deg}]
    optional post['panel']: {side:'top'|'left', frac, t, align} white panel of text next to the template (e.g. This Is Fine, waiting skeleton)."""
    from PIL import Image
    tw, th = Image.open(template_path).size
    sc = max(1.0, 1080 / tw)
    if post.get('panel') and post['panel']['side'] == 'left': sc = 1080 / (tw * (1 + post['panel']['frac']))
    iw, ih = round(tw * sc), round(th * sc)
    pan = post.get('panel'); px = py = 0; CWd, CHt = iw, ih
    if pan:
        if pan['side'] == 'top': py = round(ih * pan['frac']); CHt = ih + py
        else: px = round(iw * pan['frac']); CWd = iw + px
    els = ''
    if pan:
        bx, by, bw, bh = (24, 0, CWd - 48, py) if pan['side'] == 'top' else (36, 40, px - 60, CHt - 80)
        sz, lines = fit.fit_box(pan['t'], 'inter', 800, bw - 20, bh - 20, int(CHt * 0.11), 18, 1.12, -0.01)
        al = pan.get('align', 'center'); jc = {'center': 'center', 'left': 'flex-start'}[al]
        els += f'<div style="position:absolute;left:{bx}px;top:{by}px;width:{bw}px;height:{bh}px;display:flex;align-items:center;justify-content:{jc};text-align:{al};font-family:\'Inter\';font-weight:800;font-size:{sz}px;line-height:1.12;letter-spacing:-0.01em;color:#15130F"><div style="display:block;width:{bw-20}px;text-align:{al}">{br(lines)}</div></div>'
    for b in post['boxes']:
        x, y, w, h = b['box']; bw, bh = w * iw, h * ih
        txt = b['t'].upper() if b.get('upper', True) else b['t']
        font = b.get('font', 'anton'); stroke = b.get('stroke', True)
        if font == 'anton':
            sz, lines = fit.fit_box(txt, 'anton', None, bw, bh, int(bh), 16, 1.06, 0.01)
        else:
            sz, lines = fit.fit_box(txt, 'inter', 800, bw, bh, int(bh), 16, 1.1, -0.01)
        color = '#FFFFFF' if b.get('color', 'white') == 'white' else '#15130F'
        if font == 'anton':
            sty = f"font-family:'Anton';line-height:1.06;letter-spacing:0.01em;color:{color};" + (f"-webkit-text-stroke:0.085em #000;paint-order:stroke fill;" if stroke else '')
        else:
            sty = f"font-family:'Inter';font-weight:800;line-height:1.1;letter-spacing:-0.01em;color:{color};"
        rot = f'transform:rotate({b["rot"]}deg);' if b.get('rot') else ''
        els += f'<div style="position:absolute;left:{px + x*iw:.0f}px;top:{py + y*ih:.0f}px;width:{bw:.0f}px;height:{bh:.0f}px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:{sz}px;{sty}{rot}"><div style="display:block;width:{bw:.0f}px;text-align:center">{br(lines)}</div></div>'
    b64 = base64.b64encode(open(template_path, 'rb').read()).decode()
    mime = 'image/png' if template_path.endswith('.png') else 'image/jpeg'
    css = f"*{{box-sizing:border-box;margin:0;padding:0}}html,body{{background:#fff}}.m{{position:relative;width:{CWd}px;height:{CHt}px;background:#fff;overflow:hidden}}"
    body = f'<div class="m"><img src="data:{mime};base64,{b64}" style="position:absolute;left:{px}px;top:{py}px;width:{iw}px;height:{ih}px"/>{els}</div>'
    return doc(css, body), (CWd, CHt)
