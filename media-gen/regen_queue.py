#!/usr/bin/env python3
"""Switch the media of not-yet-pushed x_posts rows to the Takumi render (done Dec 10 2026, Jake picked the Takumi look).
Reads specs/_index.json (row id, old files, new spec id), renders with make.py into media/posts, then rewrites only the
row's media jsonb (url, local_path, new filename; alt text unchanged). Skips any row that is already pushed/posted or whose media changed meanwhile.
  python3 media-gen/regen_queue.py [--dry]"""
import os, sys, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..'); sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import _sb
BASE = 'https://jyan366.github.io/x-replies/media/posts/'
idx = json.load(open(os.path.join(HERE, 'specs', '_index.json'))); dry = '--dry' in sys.argv
if not dry: subprocess.check_call([sys.executable, os.path.join(HERE, 'make.py'), os.path.join(HERE, 'specs'), '-o', os.path.join(ROOT, 'media', 'posts')])
done, skipped = [], []
for e in idx:
    row = _sb.call('GET', f"id=eq.{e['row']}&select=id,status,media", table='x_posts')[0]
    cur = [(m.get('local_path') or m['url']).split('/')[-1] for m in row['media'] or []]
    if row['status'] in ('pushed', 'posted') or cur != e['old']: skipped.append((e['row'], row['status'], cur)); continue
    new = []
    for k, m in enumerate(row['media']):
        stem = e['id'] if e['n'] == 1 else f"{e['id']}-{k+1}"
        f = next(f for f in (stem + '.png', stem + '.jpg') if os.path.exists(os.path.join(ROOT, 'media', 'posts', f)))
        new.append({'url': BASE + f, 'local_path': 'media/posts/' + f, 'alt': m.get('alt', '')})
    if not dry: _sb.call('PATCH', f"id=eq.{e['row']}", {'media': new}, table='x_posts')
    done.append(e['row'])
print('updated', len(done), 'rows; skipped', len(skipped), skipped)
