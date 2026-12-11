# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
import sys,json,os,math
sys.path.insert(0,'/workspace/x-replies/media-gen')
from memes import *
from slides import *
import matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for p in POP.values():fm.fontManager.addfont(p)
plt.rcParams['font.family']='Poppins'
BASE='https://jyan366.github.io/x-replies/media/posts/'
items=[]
def addmedia(slug_files,alts):
    return [{'url':BASE+f,'local_path':'media/posts/'+f,'alt':a} for f,a in zip(slug_files,alts)]
def add(text,trend,why,files,alts,src=None,note=None):
    items.append({'text':text,'trend':trend,'trend_source_url':src,'why':why,'media_note':note,'media':addmedia(files,alts)})
def savej(im,slug):im.convert('RGB').save(OUT+slug,quality=90,optimize=True);return slug
def savep(im,slug):im.save(OUT+slug,optimize=True);return slug
MEME='Real imgflip template, captions added with PIL (no AI art). Format is rising on Imgflip: '
def rise(name,n):return MEME+f'{name}, about {n} new memes a day on Imgflip, Dec 7 to 10 (memeidea.com/trending, Dec 10).'

# ---------- memes ----------
m={}
m['drake']=savej(drake('starting from a blank page','forking something that already works'),'meme-drake-fork.jpg')
m['two']=savej(twobuttons('ship it','one more tweak','me, 11pm'),'meme-two-buttons-tweak.jpg')
m['dist']=savej(distracted('a new side project at 1am','me','the app i said i would finish'),'meme-distracted-side-project.jpg')
m['gru']=savej(gru('run a prime day deal','get all the orders','sell out of inventory on day one','sell out of inventory on day one'),'meme-gru-prime-day.jpg')
m['anakin']=savej(anakin("my ads aren't converting. i'll raise the budget","you're fixing the listing first, right?","...right?"),'meme-anakin-ppc.jpg')
m['panik']=savej(panik("best seller says 'currently unavailable'","oh, the stock is 'inbound'","'inbound' since october"),'meme-panik-inbound.jpg')
m['brain']=savej(brain('build the app from scratch','vibe code the app from scratch','fork a working app and finish it','realize the spreadsheet was fine'),'meme-brain-spreadsheet.jpg')
m['always']=savej(always('wait, every seller tool is just a spreadsheet with a login?','always has been'),'meme-always-has-been.jpg')
m['skel']=savej(skeleton('me waiting for seller support to answer my case'),'meme-skeleton-seller-support.jpg')
m['bike']=savej(bikefall('me, with a working app','one quick tweak','why is the whole app broken'),'meme-bike-fall-tweak.jpg')
m['roll']=savej(rollsafe("can't get a 1 star review","if nobody buys"),'meme-roll-safe-reviews.jpg')
m['fine']=savej(fine('q4 starts.\nlisting suppressed. buy box gone.'),'meme-this-is-fine-q4.jpg')

add('start where someone else left off','Drake Hotline Bling (top rising meme)',rise('Drake Hotline Bling','750')+' Joke is the fork-a-working-template idea, which is the Jarvio pitch.',[m['drake']],['Drake meme: no to starting from a blank page, yes to forking something that already works'])
add('','Two Buttons (rising)',rise('Two Buttons','417')+' Builder joke: ship it vs one more tweak.',[m['two']],['Two Buttons meme: ship it or one more tweak, with a sweating guy captioned me, 11pm'])
add('','Distracted Boyfriend (rising)',rise('Distracted Boyfriend','333')+' Builder joke: the 1am side project vs the app you said you would finish.',[m['dist']],['Distracted boyfriend meme: me looking at a new side project at 1am instead of the app I said I would finish'])
add('q4 plan','Gru\'s Plan (rising)',rise("Gru's Plan",'250')+' Amazon seller joke about selling out on a Prime Day deal.',[m['gru']],['Gru plan meme: run a Prime Day deal, get all the orders, sell out of inventory on day one, twice'])
add("it's always the listing",'Anakin Padme 4 Panel (rising)',rise('Anakin Padme 4 Panel','250')+' Amazon seller joke: raising PPC budget before fixing the listing.',[m['anakin']],['Anakin Padme meme: raising the ad budget instead of fixing the listing, right?'])
add('','Panik Kalm Panik (rising)',rise('Panik Kalm Panik','83')+' Amazon seller joke about stock showing inbound for months.',[m['panik']],['Panik Kalm Panik meme about a best seller showing currently unavailable, then inbound since October'])
add('','Expanding Brain (classic)','Classic template, still used daily. Joke: the spreadsheet was fine, which is also the honest answer to a lot of builder projects.',[m['brain']],['Expanding brain meme: build from scratch, vibe code from scratch, fork a working app, realize the spreadsheet was fine'])
add('all of them','Always Has Been (rising)',rise('Always Has Been','167')+' Seller tools joke.',[m['always']],['Always Has Been meme: every seller tool is just a spreadsheet with a login'])
add('','Waiting Skeleton (rising)',rise('Waiting Skeleton','167')+' Same format as the "waiting for the next model drop" post (@scaling01, 2.4K likes, 172K views, Dec 9). Seller Central pain.',[m['skel']],['Waiting skeleton meme: me waiting for seller support to answer my case'],src='https://x.com/scaling01/status/2130847420112068641')
add('every time','Bike Fall (rising)',rise('Bike Fall','83')+' Builder joke: one quick tweak breaks the whole app.',[m['bike']],['Bike fall meme: me with a working app, one quick tweak, why is the whole app broken'])
add('','Roll Safe (classic)','Classic template. Amazon reviews joke.',[m['roll']],['Roll Safe meme: you cannot get a 1 star review if nobody buys'])
add('q4','This Is Fine (classic)','Classic template. Amazon seller Q4 joke: listing suppressed, buy box gone.',[m['fine']],['This is fine dog meme captioned q4 starts, listing suppressed, buy box gone'])

# ---------- carousels ----------
def car(slug,slides,bgs=None):
    out=[]
    for i,im in enumerate(slides,1):out.append(savep(im,f'{slug}-{i}.png'))
    return out
HEAD=lambda t:(t,'SemiBold',50,BLUE,30)
apps=[('reorder alert','pings you before a sku runs out, so "currently unavailable" stops being a surprise'),
('review inbox','every new review in one list, worst first, so you reply before it hurts the listing'),
('ppc waste finder','search terms that spent money and sold nothing, sorted by how much'),
('listing change log','what changed on a listing and the day sales moved, so "what did we edit?" has an answer')]
c1=car('car-4-apps',[slide([HEAD('4 apps an amazon seller can build in a weekend'),(f'{i+1}. {a}','ExtraBold',132,INK,30),(b,'Medium',66,INK,0)],idx=i+1,n=4) for i,(a,b) in enumerate(apps)])
add('4 apps an amazon seller can build in a weekend. none of them are clever. all of them are useful','Carousel: build-this-weekend list','Own idea. A 4-slide list for sellers, the format that wins saves and reposts. All four apps are real jobs sellers do by hand; no numbers or customers named.',c1,[f'Slide {i+1}: {a}' for i,(a,b) in enumerate(apps)])
c2=car('car-then-now',[slide([('building an app, 2022','SemiBold',56,MUTE,50),('write a spec','ExtraBold',130,INK,14),('hire a developer','ExtraBold',130,INK,14),('wait','ExtraBold',130,MUTE,0)],idx=1,n=2),
 slide([('building an app, now','SemiBold',56,BLUE,50),('describe it','ExtraBold',130,INK,14),('argue with it','ExtraBold',130,INK,14),('ship it, then argue some more','ExtraBold',130,BLUE,0)],idx=2,n=2)])
add('then vs now','Carousel: then vs now','"Then vs now" is a live format: @luckeyfaraday "a year ago vs this week" 7.9K likes, 1.1M views, Dec 8; @levelsio same-prompt-years-apart 758 likes, 238.6K views, Dec 9. This one is a builder version.',c2,['Slide 1: building an app in 2022: write a spec, hire a developer, wait','Slide 2: building an app now: describe it, argue with it, ship it, argue some more'],src='https://x.com/luckeyfaraday/status/2130470882795475291')
life=[('hour 1','"this will take an hour"',BG),('hour 2','"wow, it works"',BG),('hour 3','"just one quick tweak"',BG),('hour 9','it is 2am and the first version was better',(20,20,24))]
c3=[]
for i,(h,t,bg) in enumerate(life):
    dark=bg!=BG;fg=(255,255,255) if dark else INK
    c3.append(slide([(h,'SemiBold',60,ORG if not dark else (255,160,120),36),(t,'ExtraBold',140,fg,0)],bg=bg,idx=i+1,n=4,fg=(180,180,180) if dark else MUTE))
c3=car('car-vibe-lifecycle',c3)
add('the vibe coding lifecycle','Carousel: vibe coding lifecycle','Builder self-roast in the style of the vibe-coding jokes doing numbers this week (@dummerspast39 xQc greentext 16.7K likes, 924K views, Dec 9). No product mention.',c3,[f'Slide {i+1}: {h}: {t}' for i,(h,t,b) in enumerate(life)],src='https://x.com/dummerspast39/status/2130656710356308245')
q4=[('october','"we are so ready"'),('november','"currently unavailable"'),('december','refreshing the sales page'),('january','"next year we plan earlier"')]
c4=car('car-seller-q4',[slide([('an amazon seller\'s q4','SemiBold',54,BLUE,34),(a,'ExtraBold',160,INK,26),(b,'Medium',80,INK,0)],idx=i+1,n=4) for i,(a,b) in enumerate(q4)])
add("an amazon seller's q4, in 4 slides",'Carousel: seller Q4','Own idea. Relatable-pain carousel for sellers. No numbers, no names.',c4,[f'Slide {i+1}: {a}: {b}' for i,(a,b) in enumerate(q4)])
dic=[('"quick tweak"','= 4 hours'),('"almost done"',"= haven't started the hard part"),('"v1"','= also v9'),('"small refactor"','= see you tomorrow')]
c5=car('car-builder-dictionary',[slide([('builder dictionary','SemiBold',54,BLUE,34),(a,'ExtraBold',140,INK,22),(b,'ExtraBold',100,MUTE,0)],idx=i+1,n=4) for i,(a,b) in enumerate(dic)])
add('builder dictionary','Carousel: builder dictionary','Own idea, the "quick tweak" joke is running in builder posts all week. Dictionary format is easy to reshare.',c5,[f'Slide {i+1}: {a} {b}' for i,(a,b) in enumerate(dic)])
c6=car('car-start-where',[
 slide([('a blank page','ExtraBold',160,INK,30),('"what am i even building"','Medium',76,MUTE,0)],idx=1,n=3),
 slide([("someone else's working app",'ExtraBold',140,INK,30),('"oh, i just change this"','Medium',76,MUTE,0)],idx=2,n=3),
 slide([('fork it.','ExtraBold',170,BLUE,0),('finish it.','ExtraBold',170,INK,0),("it's yours.",'ExtraBold',170,INK,0)],idx=3,n=3)])
add('a blank page vs someone else\'s working app. start where someone else left off. that\'s jarvio','Carousel: start where someone else left off (Claude Explore)','@claudeai Explore launch 24K likes, 4.9M views, Dec 9: find an app, make your own. Same idea as Jarvio, as a 3-slide explainer. Jarvio mention.',c6,['Slide 1: a blank page: what am i even building','Slide 2: someone else\'s working app: oh, i just change this','Slide 3: fork it. finish it. it\'s yours.'],src='https://x.com/claudeai/status/2130738235211129256')

# ---------- charts ----------
plt.rcParams['axes.facecolor']=[v/255 for v in BG]
def fig(w=12,h=12):
    f=plt.figure(figsize=(w,h),dpi=100,facecolor=[v/255 for v in BG]);return f
def chart_footer(f,note):
    f.text(0.07,0.04,'@jakeryanirl',fontsize=19,color=[v/255 for v in MUTE])
    f.text(0.93,0.04,note,fontsize=19,color=[v/255 for v in MUTE],ha='right')
def title(f,t,sub=None):
    f.text(0.07,0.93,t,fontsize=46,fontweight='bold',color=[v/255 for v in INK],va='top')
    if sub:f.text(0.07,0.855,sub,fontsize=24,color=[v/255 for v in MUTE],va='top')
col=lambda c:[v/255 for v in c]
# pie
f=fig();title(f,'how i spend a build day');ax=f.add_axes([0.2,0.14,0.6,0.6])
vals=[5,60,25,10];labs=['building','"one more\ntweak"','fixing what\nthe tweak\nbroke','picking\na name'];cols=[col(GREEN),col(ORG),col(BLUE),(0.55,0.55,0.55)]
w,t,a=ax.pie(vals,labels=labs,colors=cols,autopct='%d%%',startangle=90,counterclock=False,textprops={'fontsize':30,'color':col(INK)},labeldistance=1.12,pctdistance=0.68,wedgeprops={'linewidth':4,'edgecolor':col(BG)})
for x in a:x.set_color('white');x.set_fontsize(30);x.set_fontweight('bold')
chart_footer(f,'source: vibes');f.savefig(OUT+'chart-pie-build-day.png',facecolor=f.get_facecolor());plt.close(f)
add('how i spend a build day','Chart: pie, build day','Own idea, the pie-chart-of-my-day format. Numbers are a joke and the image says "source: vibes".',['chart-pie-build-day.png'],['Pie chart: how I spend a build day: 5% building, 60% one more tweak, 25% fixing what the tweak broke, 10% picking a name'])
# line
import numpy as np
f=fig();title(f,'my confidence in the app','over one build session');ax=f.add_axes([0.12,0.14,0.8,0.62])
x=np.linspace(0,10,600);px=[0,1,2.5,4.5,6,6.6,7.2,8,9,10];py=[0.2,0.35,0.6,0.92,0.88,0.55,0.2,0.14,0.18,0.12];y=np.interp(x,px,py);k=np.ones(40)/40;y=np.convolve(np.pad(y,20,mode='edge'),k,mode='same')[20:-20]
ax.plot(x,y,color=col(BLUE),lw=7);ax.set_xlim(0,10);ax.set_ylim(0,1.15);ax.set_xticks([]);ax.set_yticks([])
for s in ['top','right']:ax.spines[s].set_visible(False)
ax.set_xlabel('time',fontsize=26,color=col(MUTE));ax.set_ylabel('confidence',fontsize=26,color=col(MUTE))
ax.annotate('"it works!"',(4.5,0.93),(1.2,1.05),fontsize=28,arrowprops=dict(arrowstyle='->',lw=3,color=col(INK)),color=col(INK))
ax.annotate('"one quick tweak"',(6.0,0.86),(6.2,1.06),fontsize=28,arrowprops=dict(arrowstyle='->',lw=3,color=col(INK)),color=col(INK))
ax.annotate('"why is it like this"',(8.3,0.16),(5.2,0.42),fontsize=28,arrowprops=dict(arrowstyle='->',lw=3,color=col(INK)),color=col(INK))
chart_footer(f,'not real data');f.savefig(OUT+'chart-line-confidence.png',facecolor=f.get_facecolor());plt.close(f)
add('','Chart: confidence over a build session','Own idea, joke line chart with no real data and no numbers on the axes. Image says "not real data".',['chart-line-confidence.png'],['Line chart of confidence over a build session: rises at "it works!", crashes after "one quick tweak"'])
# venn
f=fig();title(f,'what i should build');ax=f.add_axes([0,0.08,1,0.78]);ax.set_xlim(0,12);ax.set_ylim(0,9);ax.axis('off')
from matplotlib.patches import Circle
ax.add_patch(Circle((4.6,4.4),3.1,color=col(BLUE),alpha=0.55,lw=0));ax.add_patch(Circle((7.4,4.4),3.1,color=col(ORG),alpha=0.55,lw=0))
ax.text(3.2,4.4,'what i\nwant to\nbuild',fontsize=32,ha='center',va='center',color=col(INK),fontweight='bold')
ax.text(8.8,4.4,'what people\nwill pay\nfor',fontsize=32,ha='center',va='center',color=col(INK),fontweight='bold')
ax.text(6,4.4,'tiny\narea',fontsize=30,ha='center',va='center',color='white',fontweight='bold')
chart_footer(f,'');f.savefig(OUT+'chart-venn-build-vs-pay.png',facecolor=f.get_facecolor());plt.close(f)
add('','Chart: venn','Own idea, the classic venn. No data.',['chart-venn-build-vs-pay.png'],['Venn diagram: what I want to build and what people will pay for overlap in a tiny area'])
# bars q4
f=fig();title(f,"how i spend q4 as a seller",'time spent, by vibes');ax=f.add_axes([0.1,0.24,0.84,0.52])
labs=['answering\ncustomers','staring at\nthe sales graph','refreshing the\nsales graph','actual\nwork'];v=[22,38,45,6]
b=ax.bar(range(4),v,color=[col(BLUE),col(ORG),col(ORG),col(GREEN)],width=0.7)
ax.set_xticks(range(4));ax.set_xticklabels(labs,fontsize=23,color=col(INK));ax.set_yticks([]);ax.set_ylabel('time',fontsize=26,color=col(MUTE))
for s in ['top','right','left']:ax.spines[s].set_visible(False)
chart_footer(f,'source: vibes, not data');f.savefig(OUT+'chart-bars-seller-q4.png',facecolor=f.get_facecolor());plt.close(f)
add('','Chart: seller Q4 bars','Own idea. Joke bar chart for sellers, no axis numbers, labelled "source: vibes".',['chart-bars-seller-q4.png'],['Bar chart: time spent in Q4 by an Amazon seller, with refreshing the sales graph biggest and actual work smallest'])
# posts vs shipped
f=fig();title(f,'my build in public stats','not to scale');ax=f.add_axes([0.2,0.22,0.62,0.54])
ax.bar([0,1],[100,12],color=[col(BLUE),col(ORG)],width=0.6);ax.set_xticks([0,1]);ax.set_xticklabels(['posts','things\nshipped'],fontsize=30,color=col(INK));ax.set_yticks([])
for s in ['top','right','left']:ax.spines[s].set_visible(False)
chart_footer(f,'fixing the ratio');f.savefig(OUT+'chart-posts-vs-shipped.png',facecolor=f.get_facecolor());plt.close(f)
add('ranking builders by posts is fun. mine: posts way up, shipped a little up. fixing the ratio','Chart: posts vs shipped (Marc Lou ranking)','@marclou ranked builders by startups and posts: 2.9K likes, 181.5K views, Dec 10. This is the self-roast reply format. Bar heights are a joke, the image says "not to scale".',['chart-posts-vs-shipped.png'],['Bar chart not to scale: posts much taller than things shipped'],src='https://x.com/marclou/status/2130991417241764032')

# ---------- other ----------
# bingo
f=fig();title(f,'builder bingo');ax=f.add_axes([0.07,0.08,0.86,0.72]);ax.set_xlim(0,3);ax.set_ylim(0,3);ax.axis('off')
cells=['"quick tweak"','rebuilt it twice','new side\nproject','forgot auth','"almost done"','bought the\ndomain first','demo breaks\nlive','renamed it\nagain','v1 is v9']
for i,c in enumerate(cells):
    r,cc=divmod(i,3);ax.add_patch(plt.Rectangle((cc+0.03,2-r+0.03),0.94,0.94,fc='white' if i!=4 else col(BLUE),ec=col(INK),lw=3))
    ax.text(cc+0.5,2-r+0.5,c,ha='center',va='center',fontsize=30,fontweight='bold',color='white' if i==4 else col(INK))
chart_footer(f,'');f.savefig(OUT+'other-builder-bingo.png',facecolor=f.get_facecolor());plt.close(f)
add('builder bingo. i have a full card','Graphic: builder bingo','Own idea. Bingo cards are a reshare format; every square is a build joke already running this week.',['other-builder-bingo.png'],['Builder bingo card: quick tweak, rebuilt it twice, new side project, forgot auth, almost done, bought the domain first, demo breaks live, renamed it again, v1 is v9'])
# greentext
im=Image.new('RGB',(W,W),(15,20,25));d=ImageDraw.Draw(im)
lines=['>be me','>decide to build a tool','>"it\'s a weekend project"','>it\'s tuesday','>still building','>one quick tweak','>whole thing is on fire','>mfw it worked yesterday']
f1=ImageFont.truetype(MONO,66);y=100
for l in lines:
    d.text((90,y),l,font=f1,fill=(120,190,90));y+=112
d.text((90,W-90),HANDLE,font=ImageFont.truetype(POP['Medium'],30),fill=(130,140,150))
im.save(OUT+'other-greentext-build-day.png',optimize=True)
add('','Greentext of a build day','Greentext of a vibe coding session: @dummerspast39 16.7K likes, 923.8K views, Dec 9 (and @RezAIT00 9.5K likes, 1.1M views). Same format, own words.',['other-greentext-build-day.png'],['Greentext: be me, decide to build a small tool, it is a weekend project, it is tuesday, still building, one quick tweak, whole thing is on fire'],src='https://x.com/dummerspast39/status/2130656710356308245')

# interleave order: memes first-ish mixed
order_types=lambda it:it['trend'].split(':')[0]
memes=[i for i in items if i['media'][0]['local_path'].split('/')[-1].startswith('meme-')]
cars=[i for i in items if i['media'][0]['local_path'].split('/')[-1].startswith('car-')]
charts=[i for i in items if i['media'][0]['local_path'].split('/')[-1].startswith(('chart-','other-'))]
final=[];mi,ci,gi=iter(memes),iter(cars),iter(charts)
pat='mmcmgmmcmgmmcmgmmcmgmmcgm'
for p in pat:
    it=next({'m':mi,'c':ci,'g':gi}[p],None)
    if it:final.append(it)
for rest in (mi,ci,gi):final.extend(rest)
json.dump(final,open('/workspace/x-replies/batch_posts_2026-12-10_images.json','w'),indent=1,ensure_ascii=False)
print(len(final),len(memes),len(cars),len(charts))
