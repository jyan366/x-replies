"""HTML designs for X media posts. Same markup renders in Playwright (Chromium) and Takumi (Rust, no browser).
Styles: 'clean' (cream, bold, SaaS-sharp) and 'sketch' (hand-drawn, rough.js, Playwright only)."""
import html, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
INK, CREAM, ORANGE, BLUE, MUTE = '#15130F', '#F4EFE6', '#FF5A1F', '#2457F5', '#6B655A'
esc = lambda s: html.escape(s, quote=False)

def lines(s):  # keep author line breaks
    return '<br/>'.join(esc(p) for p in s.split('\n'))

def mark(text, phrase):
    t = esc(text)
    if phrase and esc(phrase) in t:
        return t.replace(esc(phrase), f'<span class="hl">{esc(phrase)}</span>', 1)
    return t

BASE = f"""
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{background:{CREAM}}}
body{{font-family:'Inter',sans-serif;color:{INK}}}
.dots{{position:absolute;inset:0;background-image:radial-gradient(#D8D0BF 2.5px, transparent 2.5px);background-size:44px 44px;opacity:.55}}
.hl{{background:linear-gradient(transparent 58%, #FFC9A6 58%, #FFC9A6 92%, transparent 92%)}}
"""

# ---------------------------------------------------------------- carousel
def carousel_slide(post, i, style='clean'):
    s = post['slides'][i]; n = len(post['slides'])
    m = re.match(r'^(\d+)\.\s*(.*)$', s['head'])
    num, head = (m.group(1), m.group(2)) if m else (None, s['head'])
    hl = s.get('hl')
    if m and hl is None: hl = None
    segs = ''.join(f'<div class="seg {"on" if k<=i else ""}"></div>' for k in range(n))
    arrow = ('<div class="next"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></div>'
             if i < n-1 else '<div class="next done"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>')
    numhtml = f'<div class="num">{num}</div>' if num else ''
    css = BASE + f"""
.card{{position:relative;width:1080px;height:1350px;padding:88px 88px 80px;display:flex;flex-direction:column;overflow:hidden}}
.top{{display:flex;justify-content:space-between;align-items:center;position:relative}}
.kick{{font-family:'Space Grotesk';font-weight:600;font-size:34px;color:{BLUE};background:#E3EAFE;padding:14px 26px;border-radius:999px}}
.pg{{font-family:'Space Grotesk';font-weight:600;font-size:34px;color:{MUTE}}}
.mid{{position:relative;flex:1;display:flex;flex-direction:column;justify-content:center}}
.num{{font-family:'Space Grotesk';font-weight:700;font-size:330px;line-height:.8;letter-spacing:-14px;color:{ORANGE};margin-bottom:34px}}
.head{{font-family:'Space Grotesk';font-weight:700;font-size:100px;line-height:1.02;letter-spacing:-3px}}
.body{{margin-top:44px;font-weight:500;font-size:44px;line-height:1.36;color:#4B463D;max-width:900px}}
.bot{{position:relative;display:flex;flex-direction:column;gap:36px}}
.segs{{display:flex;gap:12px}}
.seg{{flex:1;height:10px;border-radius:6px;background:#DDD5C4}}
.seg.on{{background:{INK}}}
.row{{display:flex;justify-content:space-between;align-items:center}}
.handle{{font-family:'Space Grotesk';font-weight:600;font-size:34px;color:{INK}}}
.next{{width:92px;height:92px;border-radius:46px;background:{INK};display:flex;align-items:center;justify-content:center}}
.next.done{{background:{ORANGE}}}
"""
    body = f"""<div class="card"><div class="dots"></div>
<div class="top"><div class="kick">{esc(post['kicker'])}</div><div class="pg">{i+1}/{n}</div></div>
<div class="mid">{numhtml}<div class="head">{mark(head, hl)}</div><div class="body">{esc(s['body'])}</div></div>
<div class="bot"><div class="segs">{segs}</div><div class="row"><div class="handle">{esc(post['handle'])}</div>{arrow}</div></div></div>"""
    return doc(css, body), (1080, 1350)

# ---------------------------------------------------------------- bar chart
def bar_chart(post, style='clean'):
    bars = post['bars']; mx = max(b['value'] for b in bars)
    H = 520
    cols = ''
    for b in bars:
        h = round(H * b['value'] / mx * 0.95)
        c = ORANGE if b['color'] == 'orange' else BLUE
        cols += f"""<div class="col"><div class="note">{esc(b['note'])}</div><div class="bar" style="height:{h}px;background:{c}"></div><div class="lab">{esc(b['label'])}</div></div>"""
    css = BASE + f"""
.card{{position:relative;width:1080px;height:1080px;padding:80px 84px 70px;display:flex;flex-direction:column;overflow:hidden}}
.title{{position:relative;font-family:'Space Grotesk';font-weight:700;font-size:92px;line-height:1;letter-spacing:-3px}}
.sub{{position:relative;margin-top:22px;display:flex}}
.stamp{{font-family:'Space Grotesk';font-weight:600;font-size:32px;color:{ORANGE};border:3px solid {ORANGE};padding:8px 22px;border-radius:12px;letter-spacing:1px;text-transform:uppercase}}
.plot{{position:relative;flex:1;display:flex;justify-content:center;align-items:flex-end;gap:120px;border-bottom:6px solid {INK};margin:26px 40px 0}}
.col{{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:300px;position:relative}}
.bar{{width:230px;border-radius:18px 18px 0 0}}
.note{{font-family:'Inter';font-weight:700;font-size:40px;margin-bottom:16px;color:{INK}}}
.lab{{position:absolute;bottom:-70px;font-family:'Space Grotesk';font-weight:600;font-size:38px;color:{INK};white-space:nowrap}}
.foot{{position:relative;margin-top:98px;display:flex;justify-content:space-between;font-family:'Space Grotesk';font-weight:600;font-size:30px;color:{MUTE}}}
"""
    body = f"""<div class="card"><div class="dots"></div><div class="title">{esc(post['title'])}</div>
<div class="sub"><div class="stamp">{esc(post['subtitle'])}</div></div>
<div class="plot">{cols}</div><div class="foot"><div>{esc(post['handle'])}</div><div>{esc(post['footer'])}</div></div></div>"""
    return doc(css, body), (1080, 1080)

# ---------------------------------------------------------------- bingo
def bingo(post, style='clean'):
    hi = post.get('highlight', 4)
    cells = ''
    for k, c in enumerate(post['cells']):
        cls = 'cell hi' if k == hi else 'cell'
        cells += f'<div class="{cls}"><div class="idx">{k+1}</div><div class="t">{lines(c)}</div></div>'
    css = BASE + f"""
.card{{position:relative;width:1080px;height:1080px;padding:60px 76px 54px;display:flex;flex-direction:column;overflow:hidden}}
.title{{position:relative;font-family:'Space Grotesk';font-weight:700;font-size:76px;letter-spacing:-3px;line-height:1;text-align:center}}
.grid{{position:relative;margin-top:34px;display:flex;flex-wrap:wrap;gap:20px;align-content:stretch}}
.cell{{position:relative;width:288px;height:236px;background:#fff;border:4px solid {INK};border-radius:26px;display:flex;align-items:center;justify-content:center;text-align:center;box-shadow:7px 7px 0 {INK}}}
.cell.hi{{background:{BLUE};color:#fff}}
.idx{{position:absolute;top:14px;left:20px;font-family:'Space Grotesk';font-weight:600;font-size:22px;color:{MUTE}}}
.cell.hi .idx{{color:#B9C7FF}}
.t{{font-family:'Space Grotesk';font-weight:700;font-size:37px;line-height:1.12;letter-spacing:-.5px;padding:0 14px}}
.foot{{position:relative;margin-top:26px;font-family:'Space Grotesk';font-weight:600;font-size:28px;color:{MUTE};text-align:center}}
"""
    body = f"""<div class="card"><div class="dots"></div><div class="title">{esc(post['title'])}</div><div class="grid">{cells}</div><div class="foot">{esc(post['handle'])}</div></div>"""
    return doc(css, body), (1080, 1080)

# ---------------------------------------------------------------- meme (classic outlined caption text over a real template)
def meme(post, template_path, size, style='impact', scale=1):
    W, H = size
    labels = ''
    import math
    for t, (x, y, w, h) in zip(post['lines'], post['boxes']):
        bw, bh = x_ = w*W*scale, h*H*scale
        fs = int(0.12*W*scale)
        while fs > 40:
            words = t.upper().split(); ln = 1; cur = 0
            for wd in words:  # greedy wrap with an Anton width estimate (0.47em per glyph incl. stroke and tracking)
                wl = len(wd)*0.47*fs
                if cur and cur + 0.25*fs + wl > bw: ln += 1; cur = wl
                else: cur = cur + (0.25*fs if cur else 0) + wl
            if ln*fs*1.06 <= bh and max(len(wd) for wd in words)*0.47*fs <= bw: break
            fs -= 4
        if style != 'impact': fs = int(fs * 0.8)
        txt = t.upper() if style == 'impact' else t
        hh = f'height:{h*100}%;' if style == 'impact' else ''
        ww = f'width:{w*100}%;' if style == 'impact' else f'width:{min(w*100, 100)}%;'
        labels += f'<div class="lb" style="left:{x*100}%;top:{y*100}%;{ww}{hh}font-size:{fs}px">{esc(txt)}</div>'
    impact_css = "font-family:'Anton';line-height:1.04;color:#fff;-webkit-text-stroke:0.085em #000;paint-order:stroke fill;letter-spacing:1.5px" if style == 'impact' else "line-height:1.04"
    lab_css = "" if style == 'impact' else ".lb{background:#fff;color:#15130F;border-radius:0.22em;font-family:'Inter';font-weight:800;letter-spacing:-0.01em;padding:0.1em 0.3em;box-shadow:0 0.04em 0.2em rgba(0,0,0,.35)}"
    css = f"""*{{box-sizing:border-box;margin:0;padding:0}}
.m{{position:relative;width:{W*scale}px;height:{H*scale}px}}
.m img{{position:absolute;inset:0;width:100%;height:100%}}
.lb{{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;{impact_css}}}
""" + lab_css
    import base64
    b64 = base64.b64encode(open(template_path,'rb').read()).decode()
    body = f'<div class="m"><img src="data:image/jpeg;base64,{b64}"/>{labels}</div>'
    return doc(css, body), (W*scale, H*scale)

def doc(css, body, extra_head=''):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style>{extra_head}</head><body>{body}</body></html>'


FONTS = os.path.join(HERE, 'fonts')
def font_face_css():
    f = lambda fam, file, w='100 900': f"@font-face{{font-family:'{fam}';src:url('file://{FONTS}/{file}');font-weight:{w};font-style:normal}}"
    return ''.join([f('Space Grotesk','SpaceGrotesk-VariableFont_wght.ttf','300 700'), f('Inter','Inter-Variable.ttf'), f('Anton','Anton-Regular.ttf','400'),
                    f('JetBrains Mono','JetBrainsMono-VariableFont_wght.ttf','100 800'), f('Caveat','Caveat-VariableFont_wght.ttf','400 700'), f('Patrick Hand','PatrickHand-Regular.ttf','400')])
