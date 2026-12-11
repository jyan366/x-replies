# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
from memes import *
def uno(card,guy):
    f=1.8;im=tpl('uno',f)
    put(im,card,S((78,150,215,238),f),ANTON,fill=(0,0,0),stroke=None,upper=True,maxs=46,mins=14)
    label(im,guy,S((262,4,494,52),f),maxs=34,pad=6);return im
def leftexit(straight,exit_,car):
    f=1.5;im=tpl('leftexit',f)
    label(im,straight,S((190,98,320,262),f),maxs=44,pad=6);label(im,exit_,S((430,98,586,262),f),maxs=44,pad=6)
    label(im,car,S((300,640,560,720),f),maxs=44);return im
def changemind(t):
    f=2.2;im=tpl('changemymind',f)
    put(im,t,S((215,222,425,300),f),ANTON,fill=(0,0,0),stroke=None,upper=True,maxs=50,mins=14);return im
def pigeon(me,butterfly,q):
    f=0.7;im=tpl('pigeon',f)
    label(im,me,S((60,120,520,300),f),maxs=60);label(im,butterfly,S((960,520,1580,760),f),maxs=58)
    label(im,q,S((260,1180,1330,1330),f),maxs=70);return im
def tuxedo(a,b):
    f=1.7;im=tpl('tuxedo',f)
    put(im,a,S((355,10,792,285),f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=60)
    put(im,b,S((355,305,792,575),f),LSB,fill=(0,0,0),stroke=None,upper=False,maxs=60);return im
def cat(woman,catt):
    f=2;im=tpl('cat',f)
    label(im,woman,S((6,6,330,100),f),maxs=44,pad=8);label(im,catt,S((400,330,676,432),f),maxs=44,pad=8);return im
