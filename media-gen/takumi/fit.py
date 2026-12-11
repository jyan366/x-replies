"""Text measuring with PIL so layouts can be fitted and wrapped deterministically (Takumi has no JS measure)."""
import os
from PIL import ImageFont
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
FILES = {'sg': 'SpaceGrotesk-VariableFont_wght.ttf', 'inter': 'Inter-Variable.ttf', 'anton': 'Anton-Regular.ttf', 'mono': 'JetBrainsMono-VariableFont_wght.ttf'}
_cache = {}
def font(fam, size, wght=None):
    key = (fam, round(size), wght)
    if key not in _cache:
        f = ImageFont.truetype(os.path.join(FONTS, FILES[fam]), max(1, round(size)))
        try:
            axes = f.get_variation_axes()
            vals = []
            for a in axes:
                n = a['name'].lower()
                if b'weight' in n: vals.append(min(a['maximum'], max(a['minimum'], wght or 400)))
                else: vals.append(min(a['maximum'], max(a['minimum'], size)))   # optical size
            f.set_variation_by_axes(vals)
        except Exception: pass
        _cache[key] = f
    return _cache[key]
def width(text, fam, size, wght=None, tracking=0.0):
    return font(fam, size, wght).getlength(text) + tracking * size * len(text)
def wrap(text, fam, size, wght, maxw, tracking=0.0):
    out = []
    for para in text.split('\n'):
        cur = ''
        for w in para.split():
            t = (cur + ' ' + w).strip()
            if width(t, fam, size, wght, tracking) <= maxw or not cur: cur = t
            else: out.append(cur); cur = w
        out.append(cur)
    return out
def fit_box(text, fam, wght, boxw, boxh, maxs, mins=14, lh=1.08, tracking=0.0):
    """largest font size whose wrapped text fits boxw x boxh; returns (size, lines)"""
    s = maxs
    while s >= mins:
        lines = wrap(text, fam, s, wght, boxw, tracking)
        if max(width(l, fam, s, wght, tracking) for l in lines) <= boxw and len(lines) * s * lh <= boxh: return s, lines
        s -= 2
    return mins, wrap(text, fam, mins, wght, boxw, tracking)
