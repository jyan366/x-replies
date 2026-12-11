"""contact sheets: python3 sheet.py out_dir specs_dir/_index.json snapshot.json prefix [per_page]"""
import sys, json, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import fit
out, idxf, snapf, prefix = sys.argv[1:5]; per = int(sys.argv[5]) if len(sys.argv) > 5 else 6
idx = json.load(open(idxf)); snap = {r['id']: r for r in json.load(open(snapf))}
TH = 330; PADX = 24; Wd = 1720; ROWH = TH + 120
def files(e):
    st = e['id']; res = []
    for k in range(e['n']):
        base = st if e['n'] == 1 else f'{st}-{k+1}'
        for ext in ('png', 'jpg'):
            p = os.path.join(out, f'{base}.{ext}')
            if os.path.exists(p): res.append(p); break
    return res
pages = [idx[i:i + per] for i in range(0, len(idx), per)]
for pi, pg in enumerate(pages, 1):
    im = Image.new('RGB', (Wd, 60 + ROWH * len(pg)), '#EEE9DF'); d = ImageDraw.Draw(im)
    d.text((PADX, 18), f'Takumi regen  {prefix}  page {pi}/{len(pages)}', font=fit.font('sg', 30, 700), fill='#15130F')
    y = 60
    for e in pg:
        r = snap[e['row']]; x = PADX
        for p in files(e):
            t = Image.open(p).convert('RGB'); t.thumbnail((10000, TH)); im.paste(t, (x, y)); x += t.width + 12
        cap = (r['post_text'] or '').replace('\n', ' ').strip() or '(no caption)'
        cap = cap if len(cap) < 150 else cap[:147] + '...'
        meta = f"{r['id'][:8]}  {r['status']}  {e['type']} x{e['n']}   {e['id']}"
        d.text((PADX, y + TH + 10), meta, font=fit.font('sg', 20, 600), fill='#2457F5')
        d.text((PADX, y + TH + 38), 'caption: ' + cap, font=fit.font('inter', 22, 500), fill='#15130F')
        y += ROWH
    im.save(f'{prefix}{pi}.jpg', quality=88)
    print(f'{prefix}{pi}.jpg', im.size)
