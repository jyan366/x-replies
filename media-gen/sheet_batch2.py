"""Contact sheet: one tile per post (first image), carousels labelled (N slides)."""
import json,sys,os
from PIL import Image,ImageDraw,ImageFont
R='/workspace/x-replies/'
items=json.load(open(R+'batch_posts_2026-12-10_media2.json'))
T=360;GAP=14;COLS=5;LH=44
F=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',15)
rows=(len(items)+COLS-1)//COLS
sh=Image.new('RGB',(COLS*(T+GAP)+GAP,rows*(T+LH+GAP)+GAP),'white');d=ImageDraw.Draw(sh)
for i,it in enumerate(items):
    m=it['media'];im=Image.open(R+m[0]['local_path']).convert('RGB');im.thumbnail((T,T))
    x=GAP+(i%COLS)*(T+GAP);y=GAP+(i//COLS)*(T+LH+GAP)
    sh.paste(im,(x+(T-im.width)//2,y+(T-im.height)//2));d.rectangle([x,y,x+T,y+T],outline=(220,220,220))
    slug=os.path.basename(m[0]['local_path']);slug=slug.rsplit('.',1)[0]
    if len(m)>1:slug=slug.rsplit('-',1)[0]
    lab=slug+(f' ({len(m)} slides)' if len(m)>1 else '')
    d.text((x,y+T+6),lab,fill=(30,30,30),font=F)
sh.save(R+'previews/media_batch2_sheet.jpg',quality=88,optimize=True);print(sh.size)
