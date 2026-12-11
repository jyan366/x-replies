# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
"""Rebuild the 6 thin carousels of batch 2026-12-10-images with real content. Same card style (slides.py). New filenames car-<slug>-v2-N.png."""
import sys,json
sys.path.insert(0,'/workspace/x-replies/media-gen')
from slides import *
M=90
def _h(t,w,path,size,ls=1.14):
    d=ImageDraw.Draw(Image.new('RGB',(10,10)));f=ImageFont.truetype(path,size);return len(wrap(d,t,f,w))*size*ls
def cslide(kicker,parts,bullets=None,idx=None,n=None,bg=BG,dark=False,labcol=None):
    """kicker: small blue line. parts: list of (text, weight, size, color). bullets: list of strings"""
    fg=(255,255,255) if dark else INK
    img=canvas(bg);d=ImageDraw.Draw(img);w=W-2*M;top=110;bottom=150;avail=W-top-bottom
    kc=BLUE if not dark else (255,160,120);bc=INK if not dark else (235,235,235)
    k=1.0
    def total(k):
        t=_h(kicker,w,POP['SemiBold'],round(48*k))+36*k
        for p in parts:t+=_h(p[0],w,POP[p[1]],round(p[2]*k))+p[4]*k if len(p)>4 else _h(p[0],w,POP[p[1]],round(p[2]*k))
        if bullets:t+=26*k
        for b in bullets or []:
            t+=_h(b,w-64,POP['Medium'],round(50*k))+18*k
        return t
    while k>0.4 and total(k)>avail:k-=0.03
    y=top+(avail-total(k))/2
    y=block(d,kicker,M,y,w,POP['SemiBold'],round(48*k),kc)+36*k
    for p in parts:
        y=block(d,p[0],M,y,w,POP[p[1]],round(p[2]*k),p[3])+((p[4]*k) if len(p)>4 else 0)
    if bullets:
        y+=26*k
        for b in bullets:
            sz=round(50*k);f=ImageFont.truetype(POP['SemiBold'],sz)
            d.ellipse((M+4,y+sz*0.40,M+26,y+sz*0.40+22),fill=ORG)
            y=block(d,b,M+64,y,w-64,POP['Medium'],sz,bc)+18*k
    footer(img,idx,n,fg=(180,180,180) if dark else MUTE);return img
def render(slug,specs):
    out=[]
    for i,s in enumerate(specs,1):
        im=cslide(s['k'],s['p'],s.get('b'),idx=i,n=len(specs),bg=s.get('bg',BG),dark=s.get('dark',False))
        f=f'{slug}-v2-{i}.png';im.save(OUT+f,optimize=True);out.append(f)
    return out
C={}
K='4 apps an amazon seller can build in a weekend'
C['4-apps']=render('car-4-apps',[
 dict(k=K,p=[('1. reorder alert','ExtraBold',104,INK,28)],b=['reads your daily sales and available stock','pings you when a sku hits its reorder point, not when it hits zero','lead time comes from your slowest recent reorder, not the average']),
 dict(k=K,p=[('2. review inbox','ExtraBold',104,INK,28)],b=['every new review in one list, 1 star on top','tag each one: sizing, packaging, quality, "not as listed"','the tag that keeps repeating is your next listing fix']),
 dict(k=K,p=[('3. ppc waste finder','ExtraBold',104,INK,28)],b=['pull the search term report','keep terms that spent money and made no sale','sort by spend. that is your cut list']),
 dict(k=K,p=[('4. listing change log','ExtraBold',104,INK,28)],b=['log every edit: title, images, bullets, price, the date','put sales beside it','so "what did we change?" has an answer'])])
K2t=[('building an app, 2022',[('write a spec','Medium',76,INK,14),('hire a developer','Medium',76,INK,14),('wait for a quote','Medium',76,INK,14),('wait for the first version','Medium',76,INK,14),('wait for the changes','Medium',76,MUTE,0)]),
     ('building an app, now',[('describe it','ExtraBold',90,INK,14),('argue with it until it works','ExtraBold',90,INK,14),('show it to one seller','ExtraBold',90,INK,14),('fix the bit they tripped on','ExtraBold',90,INK,14),('ship it','ExtraBold',90,BLUE,0)])]
C['then-now']=render('car-then-now',[dict(k=a,p=b) for a,b in K2t])
K3='the vibe coding lifecycle'
C['vibe-lifecycle']=render('car-vibe-lifecycle',[
 dict(k=K3,p=[('hour 1','SemiBold',56,ORG,30),('"this will take an hour"','ExtraBold',120,INK,26)],b=['prompt: "build me an inventory dashboard"','it works on the sample data']),
 dict(k=K3,p=[('hour 2','SemiBold',56,ORG,30),('"wow, it works"','ExtraBold',120,INK,26)],b=['put your real data in','one column is called "qty_2"','it turns out to be the brand name']),
 dict(k=K3,p=[('hour 3','SemiBold',56,ORG,30),('"just one quick tweak"','ExtraBold',120,INK,26)],b=['change the chart to a table','while you are in there, add logins','it now needs a database']),
 dict(k=K3,p=[('hour 9','SemiBold',56,(255,160,120),30),('it is 2am and the first version was better','ExtraBold',110,(255,255,255),26)],b=['git revert','the dashboard is back. so is qty_2'],bg=(20,20,24),dark=True)])
K4="an amazon seller's q4"
C['seller-q4']=render('car-seller-q4',[
 dict(k=K4,p=[('october','ExtraBold',140,INK,22),('"we are so ready"','Medium',74,MUTE,24)],b=['inventory ordered, promos planned','the inbound date is "estimated"','it stays estimated']),
 dict(k=K4,p=[('november','ExtraBold',140,INK,22),('"currently unavailable"','Medium',74,MUTE,24)],b=['the best seller ran out mid promo','rush shipping costs more than the margin','ads keep running to a page with nothing to buy']),
 dict(k=K4,p=[('december','ExtraBold',140,INK,22),('refreshing the sales page','Medium',74,MUTE,24)],b=['stock is back. the listing is suppressed','seller support says it is "under review"','someone changed the main image. nobody knows who']),
 dict(k=K4,p=[('january','ExtraBold',140,INK,22),('"next year we plan earlier"','Medium',74,MUTE,24)],b=['make the reorder alert in a slow week','list what broke and which app would have caught it','that list is next q4\'s build list'])])
K5='builder dictionary'
C['builder-dictionary']=render('car-builder-dictionary',[
 dict(k=K5,p=[('"quick tweak"','ExtraBold',130,INK,18),('= 4 hours','ExtraBold',90,MUTE,26)],b=['it started as a button color','it ended with a new database','the button is still the wrong color']),
 dict(k=K5,p=[('"almost done"','ExtraBold',130,INK,18),("= haven't started the hard part",'ExtraBold',84,MUTE,26)],b=['the demo works','the real data has not been near it','logins, errors and mobile are "later"']),
 dict(k=K5,p=[('"v1"','ExtraBold',130,INK,18),('= also v9','ExtraBold',90,MUTE,26)],b=['renamed it twice','rebuilt it once','still called v1 in the readme']),
 dict(k=K5,p=[('"small refactor"','ExtraBold',120,INK,18),('= see you tomorrow','ExtraBold',90,MUTE,26)],b=['"just tidying the code"','touches every file','nothing new ships, everything breaks'])])
K6='start where someone else left off'
C['start-where']=render('car-start-where',[
 dict(k=K6,p=[('a blank page','ExtraBold',140,INK,22),('"what am i even building"','Medium',72,MUTE,24)],b=['you have to decide what it does','what data it reads','what the screen looks like','before you have built anything']),
 dict(k=K6,p=[("someone else's working app",'ExtraBold',120,INK,22),('"oh, i just change this"','Medium',72,MUTE,24)],b=['it already runs on real seller data','you can see what is right and what is wrong','the hard decisions were made by someone who had the same problem']),
 dict(k=K6,p=[('fork it.','ExtraBold',150,BLUE,0),('finish it.','ExtraBold',150,INK,0),("it's yours.",'ExtraBold',150,INK,24)],b=['swap in your suppliers, thresholds and brand rules','change one thing at a time and check it still works','that last part was always going to be yours'])])
json.dump(C,open('/workspace/x-replies/media-gen/carousel_rebuild.json','w'),indent=1)
print({k:len(v) for k,v in C.items()})
