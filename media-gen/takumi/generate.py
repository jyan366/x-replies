#!/usr/bin/env python3
"""X media generator. One post JSON in, finished PNG/JPG out.

  python3 generate.py posts/carousel_fork.json -o out/            # clean style, Takumi (no browser)
  python3 generate.py posts/chart_estimate.json -o out/ --style sketch   # hand-drawn (rough.js, needs Chromium)
  python3 generate.py posts/meme_pigeon.json -o out/ --meme-style label

Post types: carousel | bar | bingo | meme   (see ../posts/*.json for the schema)
Engines: takumi (default for clean; Rust, ~40 ms/image) or chromium (Playwright; needed for sketch/JS).
"""
import argparse, json, os, subprocess, sys, tempfile, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import designs, designs_sketch, cards
from PIL import Image

TEMPLATE_DIRS = [os.environ['XMEDIA_TEMPLATES']] if os.environ.get('XMEDIA_TEMPLATES') else []
TEMPLATE_DIRS += [os.path.join(HERE, '..', 'templates'), os.path.join(HERE, '..', 'assets', 'templates')]   # real meme blanks (imgflip / memegen.link)
def template_path(tid):
    for d in TEMPLATE_DIRS:
        for ext in ('jpg', 'png'):
            p = os.path.join(d, f'{tid}.{ext}')
            if os.path.exists(p): return os.path.abspath(p)
    p = os.path.abspath(os.path.join(HERE, '..', 'assets', 'templates', f'{tid}.jpg'))   # fetch the blank from memegen.link's template library
    os.makedirs(os.path.dirname(p), exist_ok=True)
    req = urllib.request.Request(f'https://api.memegen.link/images/{tid}.jpg', headers={'User-Agent': 'Mozilla/5.0 xmedia'})
    open(p, 'wb').write(urllib.request.urlopen(req, timeout=30).read())
    return p

CARD_TYPES = {'bars': cards.bars, 'hbars': cards.hbars, 'quadrant': cards.quadrant, 'line': cards.line_chart, 'venn': cards.venn, 'terminal': cards.terminal}

def build_jobs(post, style, meme_style):
    pid, t, jobs = post['id'], post['type'], []
    if style == 'clean' and t != 'meme' and t in CARD_TYPES:
        h, sz = CARD_TYPES[t](post); jobs.append((pid, h, sz)); return jobs
    if style == 'clean' and t == 'carousel' and 'blocks' in post['slides'][0]:
        for i in range(len(post['slides'])):
            h, sz = cards.slide(post, i); jobs.append((f'{pid}-{i+1}', h, sz))
        return jobs
    if style == 'clean' and t == 'meme' and 'boxes' in post and (not post['boxes'] or isinstance(post['boxes'][0], dict)):
        tp = template_path(post['template']); h, sz = cards.meme(post, tp); jobs.append((pid, h, sz)); return jobs
    if t == 'carousel':
        for i in range(len(post['slides'])):
            h, sz = (designs_sketch if style == 'sketch' else designs).carousel_slide(post, i) if style == 'sketch' else designs.carousel_slide(post, i, style)
            jobs.append((f'{pid}-{i+1}', h, sz))
    elif t == 'bar':
        h, sz = designs_sketch.bar_chart(post) if style == 'sketch' else designs.bar_chart(post)
        jobs.append((pid, h, sz))
    elif t == 'bingo':
        h, sz = designs_sketch.bingo(post) if style == 'sketch' else designs.bingo(post)
        jobs.append((pid, h, sz))
    elif t == 'meme':
        tp = template_path(post['template']); size = Image.open(tp).size
        h, sz = designs.meme(post, tp, size, meme_style)
        jobs.append((pid, h, sz))
    else: raise SystemExit(f'unknown type {t}')
    return jobs

def render_takumi(jobs, outdir):
    import tempfile
    man, hd = [], tempfile.mkdtemp(prefix='takumi_html_')   # scratch HTML never lands next to the images
    for name, h, sz in jobs:
        hp = os.path.join(hd, name + '.html'); open(hp, 'w').write(h)
        man.append({'html': hp, 'out': os.path.join(outdir, name + '.png'), 'width': sz[0], 'height': sz[1]})
    mp = os.path.join(hd, 'manifest.json'); json.dump(man, open(mp, 'w'))
    subprocess.run(['node', os.path.join(HERE, 'takumi_render.mjs'), mp], check=True, cwd=HERE)
    import shutil; shutil.rmtree(hd, ignore_errors=True)

def render_chromium(jobs, outdir):
    from playwright.sync_api import sync_playwright
    from render_pw import launch
    hd = os.path.join(outdir, '_html'); os.makedirs(hd, exist_ok=True)
    with sync_playwright() as p:
        b = launch(p)
        for name, h, sz in jobs:
            h = h.replace('</head>', f'<style>{designs.font_face_css()}</style></head>', 1)
            hp = os.path.join(hd, name + '.html'); open(hp, 'w').write(h)
            pg = b.new_page(viewport={'width': sz[0], 'height': sz[1]})
            pg.goto('file://' + hp, wait_until='load'); pg.evaluate('document.fonts.ready')
            if 'dataset.ready' in h: pg.wait_for_function('document.body.dataset.ready==1', timeout=10000)
            pg.wait_for_timeout(100)
            pg.screenshot(path=os.path.join(outdir, name + '.png'), clip={'x': 0, 'y': 0, 'width': sz[0], 'height': sz[1]}); pg.close()
        b.close()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('post'); ap.add_argument('-o', '--out', default='out')
    ap.add_argument('--style', choices=['clean', 'sketch'], default='clean')
    ap.add_argument('--engine', choices=['auto', 'takumi', 'chromium'], default='auto')
    ap.add_argument('--meme-style', choices=['impact', 'label'], default='impact')
    a = ap.parse_args()
    post = json.load(open(a.post)); a.out = os.path.abspath(a.out); os.makedirs(a.out, exist_ok=True)
    jobs = build_jobs(post, a.style, a.meme_style)
    eng = a.engine if a.engine != 'auto' else ('chromium' if a.style == 'sketch' else 'takumi')
    (render_takumi if eng == 'takumi' else render_chromium)(jobs, a.out)
    if post['type'] == 'meme':   # memes ship as JPEG (smaller, X-friendly)
        for name, _, _ in jobs:
            p = os.path.join(a.out, name + '.png'); Image.open(p).convert('RGB').save(os.path.join(a.out, name + '.jpg'), quality=92); os.remove(p)
    print('wrote', ', '.join(n for n, _, _ in jobs), 'via', eng)
if __name__ == "__main__": main()
