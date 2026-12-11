# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
from PIL import Image,ImageDraw,ImageFont
import glob,os
G='/usr/share/fonts/truetype/sand-box/google/'
ANTON=G+'Anton/Anton-Regular.ttf'
LSB='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
POP={w:G+f'Poppins/Poppins-{w}.ttf' for w in ['Regular','Medium','SemiBold','Bold','ExtraBold','Black','Light']}
MONO='/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf'
OUT='/workspace/x-replies/media/posts/'
TPL='/workspace/x-replies/media-gen/templates/'
def tpl(name,scale=1.0):
    f=glob.glob(TPL+name+'.*')[0];im=Image.open(f).convert('RGB')
    if scale!=1:im=im.resize((round(im.width*scale),round(im.height*scale)),Image.LANCZOS)
    return im
def wrap(d,text,font,maxw,stroke=0):
    out=[]
    for para in text.split('\n'):
        cur=''
        for w in para.split():
            t=(cur+' '+w).strip()
            if d.textlength(t,font=font)<=maxw or not cur:cur=t
            else:out.append(cur);cur=w
        out.append(cur)
    return out
def fit(d,text,path,w,h,maxs=200,mins=14,ls=1.08,stroke_r=0):
    s=maxs
    while s>=mins:
        f=ImageFont.truetype(path,s);lines=wrap(d,text,f,w)
        if max(d.textlength(l,font=f) for l in lines)<=w:
            lh=s*ls
            if lh*len(lines)<=h:return f,lines,lh
        s-=2
    f=ImageFont.truetype(path,mins);return f,wrap(d,text,f,w),mins*ls
def put(im,text,box,path=ANTON,fill=(255,255,255),stroke=(0,0,0),sw=None,upper=True,align='center',valign='middle',maxs=200,mins=14,rot=0,ls=1.08):
    """Draw text fitted into box=(x0,y0,x1,y1) in image pixels."""
    x0,y0,x1,y1=box;w,h=x1-x0,y1-y0
    if upper:text=text.upper()
    layer=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(layer)
    f,lines,lh=fit(d,text,path,w-6,h-6,maxs,mins,ls)
    s=f.size;swd=(sw if sw is not None else (max(2,round(s/14)) if stroke else 0))
    tot=lh*len(lines)
    y=(h-tot)/2 if valign=='middle' else (3 if valign=='top' else h-tot-3)
    for i,l in enumerate(lines):
        tw=d.textlength(l,font=f)
        x={'center':(w-tw)/2,'left':3,'right':w-tw-3}[align]
        d.text((x,y+i*lh),l,font=f,fill=fill,stroke_width=swd if stroke else 0,stroke_fill=stroke,anchor='la')
    if rot:layer=layer.rotate(rot,expand=True,resample=Image.BICUBIC)
    cx,cy=x0+w/2,y0+h/2
    im.paste(layer,(round(cx-layer.width/2),round(cy-layer.height/2)),layer)
    return im
def S(box,f):return tuple(round(v*f) for v in box)
def band(im,text,h,bg=(255,255,255),fg=(0,0,0),path=LSB,pos='top',upper=False,maxs=90,pad=30):
    """add a caption band above/below"""
    new=Image.new('RGB',(im.width,im.height+h),bg)
    new.paste(im,(0,h if pos=='top' else 0))
    put(new,text,(pad,0 if pos=='top' else im.height,im.width-pad,h if pos=='top' else im.height+h),path,fill=fg,stroke=None,upper=upper,maxs=maxs)
    return new
def save(im,slug,q=90):
    p=OUT+slug+('.png' if slug.endswith('-png') else '.jpg')
    p=OUT+slug.replace('-png','')+('.png' if slug.endswith('-png') else '.jpg')
    if p.endswith('.png'):im.save(p,optimize=True)
    else:im.convert('RGB').save(p,quality=q,optimize=True)
    return p
