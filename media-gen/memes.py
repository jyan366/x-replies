# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
from lib import *
from PIL import Image,ImageDraw
def label(im,text,box,path=ANTON,maxs=80,pad=10,bg=(0,0,0,170),fg=(255,255,255),upper=True):
    x0,y0,x1,y1=box;ov=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(ov)
    d.rounded_rectangle(box,radius=14,fill=bg);im.paste(Image.alpha_composite(im.convert('RGBA'),ov).convert('RGB'));
    put(im,text,(x0+pad,y0+pad,x1-pad,y1-pad),path,fill=fg,stroke=None,upper=upper,maxs=maxs);return im
def drake(top,bot):
    im=tpl('drake');
    put(im,top,(640,60,1170,540),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=80)
    put(im,bot,(640,660,1170,1140),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=80);return im
def twobuttons(l,r,me):
    f=1.7;im=tpl('twobuttons',f)
    put(im,l,S((48,98,205,185),f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=60,rot=8)
    put(im,r,S((258,64,400,130),f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=60,rot=6)
    put(im,me,S((60,800,540,860),f),ANTON,maxs=70);return im
def distracted(a,b,c):
    im=tpl('distracted')
    put(im,a,(30,20,470,190),ANTON,maxs=90)       # new thing (red dress)
    put(im,b,(540,400,760,520),ANTON,maxs=110)     # me
    put(im,c,(790,20,1190,190),ANTON,maxs=90)     # girlfriend
    return im
def gru(a,b,c,d_):
    f=1.5;im=tpl('gru',f)
    for t,bx in zip([a,b,c,d_],[(197,40,335,215),(547,40,685,215),(205,260,340,440),(553,260,688,440)]):
        put(im,t,S(bx,f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=40,mins=14)
    return im
def anakin(a,b,d_):
    f=1.4;im=tpl('anakin',f)
    label(im,a,S((8,8,376,110),f),maxs=60);label(im,b,S((392,8,760,110),f),maxs=60)
    label(im,d_,S((392,392,760,470),f),maxs=60);return im
def panik(a,b,c):
    f=1.6;im=tpl('panik',f)
    for t,bx in zip([a,b,c],[(14,30,290,270),(14,325,290,565),(14,620,290,860)]):
        put(im,t,S(bx,f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=64,mins=14)
    return im
def brain(a,b,c,d_):
    f=1.2;im=tpl('brain',f)
    for t,bx in zip([a,b,c,d_],[(10,10,350,290),(10,315,350,590),(10,620,350,865),(10,895,350,1190)]):
        put(im,t,S(bx,f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=64,mins=14)
    return im
def always(a,b):
    f=1.1;im=tpl('alwayshasbeen',f)
    put(im,a,S((10,8,560,105),f),ANTON,maxs=60);put(im,b,S((620,6,950,62),f),ANTON,maxs=60);return im
def skeleton(t):
    sk=tpl('skeleton',1.75);W,H=1100,sk.height+0
    im=Image.new('RGB',(W,H),(255,255,255));im.paste(sk,(W-sk.width-20,0))
    put(im,t,(30,60,W-sk.width-50,H-60),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=90,align='left');return im
def bikefall(a,b,c):
    f=2;im=tpl('bikefall',f)
    put(im,a,S((10,35,140,160),f),ANTON,maxs=80);put(im,b,S((250,40,492,110),f),ANTON,maxs=80);put(im,c,S((235,470,495,545),f),ANTON,maxs=80)
    return im
def rollsafe(a,b):
    f=1.5;im=tpl('rollsafe',f)
    put(im,a,S((200,5,700,95),f),ANTON,maxs=80);put(im,b,S((100,300,700,392),f),ANTON,maxs=80);return im
def fine(t):
    f=2;im=tpl('fine',f);return band(im,t,200,maxs=64)
