# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
from lib import *
from PIL import Image,ImageDraw,ImageFont
BG=(247,245,240);INK=(17,17,17);MUTE=(110,110,105);BLUE=(31,98,209);ORG=(255,90,31);GREEN=(22,140,80);W=1200
HANDLE='@jakeryanirl'
def canvas(bg=BG,size=(W,W)):return Image.new('RGB',size,bg)
def block(d,text,x,y,w,path,size,fill=INK,ls=1.14,align='left'):
    f=ImageFont.truetype(path,size);lines=wrap(d,text,f,w);yy=y
    for l in lines:
        tw=d.textlength(l,font=f);xx=x if align=='left' else x+(w-tw)/2
        d.text((xx,yy),l,font=f,fill=fill);yy+=size*ls
    return yy
def height(text,w,path,size,ls=1.14):
    d=ImageDraw.Draw(Image.new('RGB',(10,10)));f=ImageFont.truetype(path,size);return len(wrap(d,text,f,w))*size*ls
def footer(im,idx=None,n=None,fg=MUTE):
    d=ImageDraw.Draw(im);f=ImageFont.truetype(POP['Medium'],30)
    d.text((80,W-90),HANDLE,font=f,fill=fg)
    if idx:
        t=f'{idx}/{n}';d.text((W-80-d.textlength(t,font=f),W-90),t,font=f,fill=fg)
def slide(parts,bg=BG,idx=None,n=None,fg=MUTE,valign='middle',margin=90,top=110,bottom=150):
    """parts: list of (text, weight, size, color, gap_after). Auto-shrinks all sizes to fit."""
    im=canvas(bg);d=ImageDraw.Draw(im);w=W-2*margin;avail=W-top-bottom
    k=1.0
    while k>0.4:
        tot=sum(height(t,w,POP[wt],round(s*k))+g*k for t,wt,s,c,g in parts)
        if tot<=avail:break
        k-=0.04
    y={'middle':top+(avail-tot)/2,'top':top,'bottom':top+avail-tot}[valign]
    for t,wt,s,c,g in parts:
        y=block(d,t,margin,y,w,POP[wt],round(s*k),c)+g*k
    footer(im,idx,n,fg);return im
