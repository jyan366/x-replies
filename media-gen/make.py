#!/usr/bin/env python3
"""DEFAULT media generator for every X media post (carousels, charts, bingo, memes, terminal cards).

Takumi HTML/CSS renderer (Jake picked this look on Dec 10 2026). No flags needed.

  python3 media-gen/make.py media-gen/specs/tk-car-4-apps-v2.json          # one post spec
  python3 media-gen/make.py media-gen/specs/                                 # every spec in a folder
  python3 media-gen/make.py SPEC [-o media/posts]                            # default output is media/posts

Spec types: carousel (1080x1350 slides), bars, hbars, quadrant, line, venn, bingo, terminal (changelog|greentext),
meme (real template blank from media-gen/templates, or fetched from memegen.link; JPEG).
Carousels write <id>-1.png, <id>-2.png ...; everything else <id>.png (memes <id>.jpg).
The old PIL generators (gen_all.py, gen_batch2.py, slides.py, memes*.py, lib.py) are deprecated.
"""
import os, sys, json, glob, argparse, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); TK = os.path.join(HERE, 'takumi'); sys.path.insert(0, TK)
os.environ.setdefault('XMEDIA_TEMPLATES', os.path.join(HERE, 'templates'))
if not os.path.isdir(os.path.join(TK, 'node_modules', 'takumi-js')):
    subprocess.check_call(['npm', 'install', '--no-audit', '--no-fund'], cwd=TK)
import generate
from PIL import Image

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('spec'); ap.add_argument('-o', '--out', default=os.path.join(HERE, '..', 'media', 'posts'))
    a = ap.parse_args(); out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    paths = sorted(p for p in glob.glob(os.path.join(a.spec, '*.json')) if not os.path.basename(p).startswith('_')) if os.path.isdir(a.spec) else [a.spec]
    jobs, memes = [], []
    for p in paths:
        post = json.load(open(p)); js = generate.build_jobs(post, 'clean', 'impact'); jobs += js
        if post['type'] == 'meme': memes += [n for n, _, _ in js]
    generate.render_takumi(jobs, out)
    for n in memes:
        f = os.path.join(out, n + '.png'); Image.open(f).convert('RGB').save(os.path.join(out, n + '.jpg'), quality=92); os.remove(f)
    print('wrote', len(jobs), 'images from', len(paths), 'specs to', out)
if __name__ == '__main__': main()
