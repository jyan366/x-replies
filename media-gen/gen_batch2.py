# DEPRECATED (Dec 10 2026): Takumi is the default media generator. Use media-gen/make.py (see media-gen/README.md).
"""Batch 2 of media posts (2026-12-10, media2). Run: python3 media-gen/gen_batch2.py  -> media/posts/b2-*, batch_posts_2026-12-10_media2.json
No AI images: slides are PIL text cards, charts are matplotlib, memes are imgflip blanks with PIL captions."""
import sys,json,os
sys.path.insert(0,'/workspace/x-replies/media-gen')
from memes2 import *
from slides import *
import matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for p in POP.values():fm.fontManager.addfont(p)
plt.rcParams['font.family']='Poppins'
BASE='https://jyan366.github.io/x-replies/media/posts/'
items=[]
def addm(files,alts):return [{'url':BASE+f,'local_path':'media/posts/'+f,'alt':a} for f,a in zip(files,alts)]
def add(kind,text,trend,why,files,alts):items.append({'kind':kind,'text':text,'trend':trend,'trend_source_url':None,'why':why,'media_note':None,'media':addm(files,alts)})
def savep(im,slug):im.save(OUT+slug,optimize=True);return slug
def savej(im,slug):im.convert('RGB').save(OUT+slug,quality=90,optimize=True);return slug
OWN='Own idea, no stats or customer names. '
def tips(slug,kicker,rows,text,trend,why,dark_last=False):
    """rows: list of (head, body). Each slide: kicker, headline, body."""
    n=len(rows);files=[];alts=[]
    for i,(h,b) in enumerate(rows,1):
        parts=[(kicker,'SemiBold',46,BLUE,34),(h,'ExtraBold',92,INK,30)]
        if b:parts.append((b,'Medium',54,INK,0))
        f=savep(slide(parts,idx=i,n=n),f'{slug}-{i}.png');files.append(f);alts.append(f'Slide {i}: {h}. {b}'.strip())
    add('carousel',text,'Carousel: '+trend,OWN+why,files,alts)
def big(slug,kicker,rows,text,trend,why,labcol=ORG):
    """rows: list of (label, line). big label, then a line."""
    n=len(rows);files=[];alts=[]
    for i,(a,b) in enumerate(rows,1):
        f=savep(slide([(kicker,'SemiBold',50,BLUE,36),(a,'ExtraBold',130,labcol,26),(b,'ExtraBold',84,INK,0)],idx=i,n=n),f'{slug}-{i}.png');files.append(f);alts.append(f'Slide {i}: {a}: {b}')
    add('carousel',text,'Carousel: '+trend,OWN+why,files,alts)

# ---------------- carousels (14) ----------------
tips('b2-car-inventory-math','inventory math before a promo',[
 ('count only what you can sell today','inbound is not stock, it is a promise. use available units and treat inbound as a bonus'),
 ('plan with your slowest lead time','look at your last few reorders, order date to on-the-shelf date. use the slowest one, not the average'),
 ('reorder point = daily sales x lead time + a cushion','for a promo, raise the daily sales number first. the cushion covers what you cannot forecast'),
 ('alert at the reorder point, not at zero','zero is a postmortem. an app that pings you at the reorder point is a weekend build')],
 'inventory math before a promo, in 4 slides','inventory math','Concrete reorder-point steps for sellers; fits the Q4 stockout pain and the "build the alert yourself" angle.')
tips('b2-car-suppressed','listing suppressed? check these first',[
 ('the main image','plain white background, product fills the frame, no text, badges or watermarks on it'),
 ('required fields','category attributes, brand, product id. one blank required field can pull the whole listing'),
 ('the barcode','the upc or gtin has to match the catalog record. one typo and the listing cannot match'),
 ('keep a log','write down what it was and what fixed it. next time it is a 2 minute fix, and it is the first table of your own app')],
 'listing suppressed? the 3 usual suspects, then the habit that saves you next time','suppressed listing checklist','Seller pain (suppressed listings) as a practical checklist.')
tips('b2-car-fork-finish','how to fork a working app and finish it',[
 ('1. find one that does most of it','you want something that already works on a real seller\'s data, even if it is not quite yours'),
 ('2. run it before you touch it','put your own data in. see what is right and what is wrong before you change anything'),
 ('3. change one thing at a time','change it, run it, check it still works. the opposite of one quick tweak'),
 ('4. finish the last bit','your suppliers, your thresholds, your brand rules. that part was always going to be yours')],
 'how to start where someone else left off','fork a working app, in 4 steps','The Jarvio pitch as a how-to: fork a working template, finish it. No product claims.')
big('b2-car-quick-tweak','one quick tweak, a timeline',[
 ('9:02am','change the button color'),('9:40am','while i am in here, fix the table'),('11:15am','the table is now a new app'),('1:30am','git revert. the button is still the wrong color')],
 'one quick tweak','Carousel: one quick tweak timeline','Story arc, builder self-roast on the "quick tweak" joke that keeps running this week.')
big('b2-car-done-means','what "done" means',[
 ('builder','it runs on my laptop'),('seller','it runs on all my skus, on a monday morning, without me watching it'),('both','someone else used it and did not text me')],
 'what done means','Carousel: what done means','Builder vs seller, same word. Self-aware builder humor with a real point.',labcol=BLUE)
tips('b2-car-own-app-tips','building your own seller app',[
 ('start with the csv you already download','that weekly report you paste into a sheet is the app. the data source is already picked'),
 ('one screen, one question','"what do i reorder today?" is a screen. "everything about my business" is a tab graveyard'),
 ('if it cannot tell you what to do, it is a report','put the next step beside every number. a list with an action beats a chart'),
 ('delete the tabs you will not open','you can tell which ones. it is all of them but two')],
 '4 things i would tell a seller before they build their own app','tips for building your own app','Practical, template-friendly advice for non-dev sellers.')
big('b2-car-stockout-stages','the 4 stages of a stockout',[
 ('denial','it says inbound, so it is fine'),('bargaining','rush shipping that costs more than the margin'),('acceptance','raise the price so the last units earn something'),('action','write the reorder alert you should have written in august')],
 'the 4 stages of a stockout','Carousel: stages of a stockout','Seller Q4 pain as a story arc, ends on the build-the-alert angle.',labcol=ORG)
tips('b2-car-reviews-3-passes','read your reviews in 3 passes',[
 ('pass 1: newest 1 to 3 stars','ignore the rant. look for the same word showing up again and again'),
 ('pass 2: tally the reasons','sizing, packaging, quality, "not what the listing said". one tally mark per review'),
 ('pass 3: fix the cheapest one first','it is usually the listing, not the product. fix photos and bullets before you redesign anything'),
 ('then make it an app','a list of new low reviews, tagged by reason, is a weekend build you will open every morning')],
 'how to read your reviews without doom scrolling','review triage','Seller pain (reviews) with concrete steps.')
tips('b2-car-listing-audit','the listing audit an app can do for you',[
 ('main image','product only, white background. flag any listing where it is not'),
 ('title','says what the product is in the first few words. flag titles that start with a slogan'),
 ('bullets','answer the questions in your reviews. if three people ask about size, bullet one is about size'),
 ('price','compare today with your price the last time it sold well, not with a competitor you do not understand')],
 'a listing audit is just 4 checks. an app can run them every morning','listing audit checks','Concrete checks that map to a buildable app.')
tips('b2-car-three-sentences','before you build anything',[
 ('who uses it','"me, on monday morning, before coffee"'),
 ('what it decides','"which skus to reorder this week"'),
 ('what it reads from','"one csv i already download". if you cannot write all three, do not open the editor yet')],
 'write these 3 sentences before you build anything','spec in 3 sentences','A tiny spec template for builders.')
tips('b2-car-ppc-questions','before you raise your ad budget',[
 ('is the listing converting?','more clicks on a page that does not sell is just more expensive clicks'),
 ('do you own the buy box?','if someone else does, your ads may be sending traffic to their sale'),
 ('is there stock for the extra orders?','running out mid-campaign is the most expensive way to find out'),
 ('which search terms spent and sold nothing?','cut those first. it is free budget')],
 '4 questions to ask before you raise your ad budget','ppc questions','Seller advice, ties to the Anakin PPC joke without repeating it.')
big('b2-car-graveyard','my side project graveyard',[
 ('project 1','a todo app. i still use the notes app'),('project 2','a dashboard for my other dashboard'),('project 3','a tool that auto replies to reviews. it said "great question!" to a 1 star'),('the survivor','ugly, one page, does one boring thing. i open it every monday')],
 'my side project graveyard','Carousel: side project graveyard','Self-aware builder humor with a real moral: the boring one survives.',labcol=BLUE)
big('b2-car-tabs','i just need today\'s sales',[
 ('tab 1','seller central'),('tab 2','the other reports page'),('tab 3','the spreadsheet from august'),('tab 4','a new app i am building so i do not need tabs')],
 'i just need today\'s sales','Carousel: tab count','Relatable seller humor, ends on the build-your-own-app angle.')
big('b2-car-seller-dictionary','seller dictionary',[
 ('"inbound"','= somewhere between here and never'),('"under review"','= nobody knows'),('"we will look into it"','= see you next month'),('"buy box"','= you, until you are not')],
 'seller dictionary','Carousel: seller dictionary','Seller version of the builder dictionary format. Pure pain-humor, no claims.',labcol=BLUE)

# ---------------- charts + other (5) ----------------
col=lambda c:[v/255 for v in c]
plt.rcParams['axes.facecolor']=col(BG)
def fig():return plt.figure(figsize=(12,12),dpi=100,facecolor=col(BG))
def foot(f,note):
    f.text(0.07,0.04,'@jakeryanirl',fontsize=19,color=col(MUTE));f.text(0.93,0.04,note,fontsize=19,color=col(MUTE),ha='right')
def title(f,t,sub=None):
    f.text(0.07,0.93,t,fontsize=46,fontweight='bold',color=col(INK),va='top')
    if sub:f.text(0.07,0.855,sub,fontsize=24,color=col(MUTE),va='top')
# quadrant
f=fig();title(f,'which apps are worth building','vibes, not data');ax=f.add_axes([0.1,0.12,0.84,0.66]);ax.set_xlim(0,2);ax.set_ylim(0,2);ax.set_xticks([]);ax.set_yticks([])
for s in ax.spines.values():s.set_color(col(INK));s.set_linewidth(3)
ax.axhline(1,color=col(INK),lw=3);ax.axvline(1,color=col(INK),lw=3)
ax.add_patch(plt.Rectangle((0,1),1,1,fc=col(GREEN),alpha=.28,lw=0))
for (x,y,t,c) in [(.5,1.5,'boring + useful\nbuild this',INK),(1.5,1.5,'fun + useful\nrare. enjoy it',INK),(.5,.5,'boring + useless\nnobody does this',MUTE),(1.5,.5,'fun + useless\nyour 4th dashboard',INK)]:
    ax.text(x,y,t,ha='center',va='center',fontsize=30,fontweight='bold',color=col(c))
ax.set_xlabel('fun to build  >',fontsize=26,color=col(MUTE));ax.set_ylabel('useful on a monday  >',fontsize=26,color=col(MUTE))
foot(f,'vibes, not data');f.savefig(OUT+'b2-chart-quadrant.png',facecolor=f.get_facecolor());plt.close(f)
add('chart','which apps are worth building','Chart: 2x2 matrix','Own idea. A 2x2 is a reshare format; labelled vibes, not data. No numbers.',['b2-chart-quadrant.png'],['2x2 chart of fun to build against useful on a monday: boring and useful is build this, fun and useless is your 4th dashboard'])
# estimate vs actual
f=fig();title(f,'how long it will take','not to scale');ax=f.add_axes([0.2,0.2,0.62,0.56])
ax.bar([0,1],[1,9],color=[col(BLUE),col(ORG)],width=0.6);ax.set_xticks([0,1]);ax.set_xticklabels(['what i said','what it took'],fontsize=30,color=col(INK));ax.set_yticks([])
for s in ['top','right','left']:ax.spines[s].set_visible(False)
ax.text(0,1.3,'"a weekend"',ha='center',fontsize=30,color=col(INK));ax.text(1,9.3,'"almost done"',ha='center',fontsize=30,color=col(INK));ax.set_ylim(0,10.5)
foot(f,'not to scale');f.savefig(OUT+'b2-chart-estimate.png',facecolor=f.get_facecolor());plt.close(f)
add('chart','','Chart: estimate vs actual','Own idea. Joke bar chart, the image says "not to scale". No real data.',['b2-chart-estimate.png'],['Bar chart not to scale: what I said, a weekend, versus what it took, almost done'])
# refreshes
f=fig();title(f,'things i have refreshed today','not to scale');ax=f.add_axes([0.3,0.14,0.64,0.6])
labs=['the sales page','seller central','my inbox','the sales page\n(again)','the app i\nam building'];v=[10,7,6,9,3]
ax.barh(range(5),v,color=[col(ORG),col(BLUE),col(BLUE),col(ORG),col(GREEN)],height=.65);ax.set_yticks(range(5));ax.set_yticklabels(labs,fontsize=26,color=col(INK));ax.invert_yaxis();ax.set_xticks([])
for s in ['top','right','bottom']:ax.spines[s].set_visible(False)
foot(f,'not to scale');f.savefig(OUT+'b2-chart-refreshed.png',facecolor=f.get_facecolor());plt.close(f)
add('chart','','Chart: things refreshed','Own idea. Joke bar chart for sellers, labelled not to scale.',['b2-chart-refreshed.png'],['Horizontal bar chart not to scale: things I have refreshed today, the sales page twice, the app I am building least'])
# bingo
f=fig();title(f,'amazon seller bingo');ax=f.add_axes([0.07,0.08,0.86,0.72]);ax.set_xlim(0,3);ax.set_ylim(0,3);ax.axis('off')
cells=['"currently\nunavailable"','inbound since\noctober','suppressed\nagain','1 star,\nno comment','buy box\ngone','case open,\nno reply','price war\nat 2am','refreshed the\nsales page','"plan earlier\nnext year"']
for i,c in enumerate(cells):
    r,cc=divmod(i,3);ax.add_patch(plt.Rectangle((cc+0.03,2-r+0.03),0.94,0.94,fc='white' if i!=4 else col(BLUE),ec=col(INK),lw=3))
    ax.text(cc+0.5,2-r+0.5,c,ha='center',va='center',fontsize=27,fontweight='bold',color='white' if i==4 else col(INK))
foot(f,'');f.savefig(OUT+'b2-other-seller-bingo.png',facecolor=f.get_facecolor());plt.close(f)
add('other','seller bingo. full card','Graphic: seller bingo','Own idea. Bingo is a reshare format; every square is a seller pain, no claims.',['b2-other-seller-bingo.png'],['Amazon seller bingo card: currently unavailable, inbound since october, suppressed again, 1 star no comment, buy box gone, case open no reply, price war at 2am, refreshed the sales page, plan earlier next year'])
# changelog card
im=Image.new('RGB',(W,W),(24,26,32));d=ImageDraw.Draw(im)
d.text((90,100),'CHANGELOG',font=ImageFont.truetype(POP['SemiBold'],44),fill=(130,140,150))
rows=[('v1.0','it works'),('v1.1','small fix'),('v1.2','fix for the small fix'),('v1.3','revert v1.1'),('v1.4','it works. do not touch it')]
y=210
for v,t in rows:
    d.text((90,y),v,font=ImageFont.truetype(MONO,56),fill=(255,140,90));d.text((300,y),t,font=ImageFont.truetype(MONO,56),fill=(235,235,235));y+=150
d.text((90,W-90),HANDLE,font=ImageFont.truetype(POP['Medium'],30),fill=(130,140,150))
im.save(OUT+'b2-other-changelog.png',optimize=True)
add('other','honest changelog','Graphic: honest changelog','Own idea, builder self-roast in the style of the vibe-coding jokes. No product claims.',['b2-other-changelog.png'],['Changelog: v1.0 it works, v1.1 small fix, v1.2 fix for the small fix, v1.3 revert v1.1, v1.4 it works, do not touch it'])

# ---------------- memes (6) ----------------
CL='Real imgflip template, captions added with PIL (no AI art). Classic template. '
def meme(slug,im,text,trend,why,alt):
    f=savej(im,slug);add('meme',text,trend,CL+why,[f],[alt])
meme('b2-meme-uno-listing.jpg',uno('fix the listing first','me raising the ad budget'),'','UNO Draw 25 (classic)','Seller joke: the listing is the problem, not the budget.','UNO draw 25 meme: fix the listing first, or draw 25. Me raising the ad budget')
meme('b2-meme-left-exit.jpg',leftexit('finish the app i started','start a new app','me, 1am'),'','Left Exit 12 Off Ramp (classic)','Builder joke: the 1am new side project.','Left exit off ramp meme: finish the app I started or start a new app. Me, 1am, taking the exit')
meme('b2-meme-change-my-mind.jpg',changemind('most seller dashboards should have been an email'),'','Change My Mind (classic)','Opinion bait for sellers, light and arguable.','Change my mind meme: most seller dashboards should have been an email')
meme('b2-meme-pigeon-template.jpg',pigeon('me','a working template someone already made','is this cheating?'),'','Is This a Pigeon (classic)','The fork-a-template idea as a joke. Answer: no.','Is this a pigeon meme: me looking at a working template someone already made, is this cheating?')
meme('b2-meme-tuxedo-fork.jpg',tuxedo('building from scratch','forking a template and finishing it'),'','Tuxedo Winnie the Pooh (classic)','Same idea as the Drake post but a different format, so it reads fresh.','Tuxedo Pooh meme: building from scratch versus forking a template and finishing it')
meme('b2-meme-cat-watermark.jpg',cat('why is my listing suppressed again?!','the main image has a watermark'),'','Woman Yelling at Cat (classic)','Seller pain: suppressed listing, usual suspect.','Woman yelling at cat meme: why is my listing suppressed again, the main image has a watermark')

# ---------------- order: mostly carousels, mixed ----------------
by={k:[i for i in items if i['kind']==k] for k in ['carousel','meme','chart','other']}
pat='ccmccgccmccocmccgcmccocmc'
its={k:iter(v) for k,v in {'c':by['carousel'],'m':by['meme'],'g':by['chart'],'o':by['other']}.items()}
final=[]
for ch in pat:
    x=next(its[ch],None)
    if x:final.append(x)
for k in its:final.extend(its[k])
for x in final:x.pop('kind',None)
json.dump(final,open('/workspace/x-replies/batch_posts_2026-12-10_media2.json','w'),indent=1,ensure_ascii=False)
print(len(final),{k:len(v) for k,v in by.items()})
