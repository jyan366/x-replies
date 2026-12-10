import json,re
V=json.load(open('verified.json'))
def k(n):return (f"{n/1e6:.1f}M" if n>=1e6 else f"{n/1e3:.1f}K" if n>=1e3 else str(n)).replace('.0K','K').replace('.0M','M')
def S(i):
    v=V[i];import datetime as D;c=D.datetime.fromisoformat(v['created'].replace('Z','+00:00'))-D.timedelta(hours=5);et=f"{c.strftime('%b')} {c.day}, {c.hour%12 or 12}:{c.minute:02d} {'AM' if c.hour<12 else 'PM'} ET";return f"@{v['user']} {k(v['likes'])} likes, {k(v['views'])} views, {et}"
def U(i):return V[i]['url']
P=[]
def add(trend,src,why,text,media=None):
    P.append(dict(trend=trend,trend_source_url=U(src) if src in V else src,why=why,text=text,media_note=media))
# 1 Claude Explore
T='Claude Explore: find an app, make your own'
add(T,'2130738235211129256',f"Claude's launch post: {S('2130738235211129256')}. Greg's take on it: {S('2130751219031564391')}.",
"claude explore is a good idea. you find a small app someone made, press make your own, change it.\n\necommerce brands need the same thing. start from a working template another brand built, fork it, finish it for your own store.\n\nthat's jarvio","Optional: a 15 second screen recording of a real fork on Jarvio. No customer names visible.")
add(T,'2130751219031564391',f"{S('2130751219031564391')}: the take is that what's missing is good apps to copy.",
"the best part of claude explore is the button that says \"make your own\"\n\nnobody wants a blank page. they want someone else's 80% done and a reason to finish it")
# 2 xQc greentext
T='Greentext of a vibe coding session (xQc)'
add(T,'2130656710356308245',f"{S('2130656710356308245')}. Same format got {k(V['2130655512068759622']['likes'])} likes on a second greentext.",
">be me\n>open claude to change one button color\n>\"while you're in there\"\n>it is now a different app\n>the button is still the wrong color")
add(T,'2130655512068759622',f"{S('2130655512068759622')}.",
">be ecom brand owner\n>decide to build my own inventory dashboard\n>\"how hard can it be\"\n>3 hours in\n>still styling the login page\n>nobody has logged in yet")
add(T,'2130656710356308245',f"{S('2130656710356308245')}.",
">be me\n>\"i'll just fix one small thing\"\n>it is 2am\n>there are now 14 tabs and a new database\n>commit message: small tweaks")
# 3 dead tool rebuilt
T='"This tool broke so I rebuilt it" (free tool revival)'
add(T,'2130510645351043427',f"{S('2130510645351043427')}: rebuilt a broken free tool. Biggest builder format of the week.",
"[name of free seller tool] stopped working and people still ask about it\n\nrebuilt it this week, free\n\nit's a jarvio template. fork it and make it yours","Fill [name of free seller tool] with a real tool you actually rebuilt, plus a screenshot or 20 second screen recording of it running. Skip this one if you haven't built it.")
add(T,'2130510645351043427',f"{S('2130510645351043427')}.",
"underrated product research: look for the tool that used to exist, broke, and still gets googled every week\n\nsomeone is out there refreshing that page right now")
# 4 cab
T="\"They don't know that we're in this cab\" meme"
add(T,'2130731189694521822',f"The cab video is back: {S('2130731189694521822')} (original post from Dec 1 hit 72.7K likes, 44.2M views).",
"they don't know that we're all one \"quick tweak\" away from rebuilding the whole app")
add(T,'2130731189694521822',f"{S('2130731189694521822')}.",
"they don't know i said \"i'll just do it quick\" four hours ago")
# 5 Marc Lou ranking
T="Marc Lou's builder ranking by startups and posts"
add(T,'2130991417241764032',f"{S('2130991417241764032')}: ranking of builders by what they shipped.",
"my own numbers since i started building in public\n\n[real count] posts\n[real count] things shipped\n\nthe ratio is not good. fixing the ratio","Fill both [real count] values with your real numbers before posting.")
add(T,'2130991417241764032',f"{S('2130991417241764032')}.",
"marc's leaderboard is startups and posts\n\nmine would be tabs open and things finished\n\ni'd win one of them")
# 6 then vs now
T='"A year ago vs this week" AI progress'
add(T,'2130470882795475291',f"{S('2130470882795475291')}.",
"a year ago the ai fixed one bug and made three.\n\nnow it fixes one bug and i find the three that were already there")
add('Then vs now: same prompt years apart','2130535941236515160',f"{S('2130535941236515160')}: AI images from 2022 vs Nano Banana 3. Your pope rugby pair is the same format.",
"same prompt, 4.5 years apart.\n\nDALL-E, June 2022 on the left. Nano Banana 3, December 2026 on the right.\n\nthe image got way better. i got way harder to impress","Attach your two pope rugby images (the square crops with the model and date overlaid). They are AI images you already made, so skip if you'd rather not post AI images.")
# 7 Amazon agents
T='Amazon blocking shopping agents'
add(T,'2130745938922905986',f"{S('2130745938922905986')}.",
"amazon blocking shopping agents is a weird one\n\nthe agents are turning into a storefront and the biggest store just locked the door\n\nsellers, would you want your listings readable by one?")
add(T,'2130745938922905986',f"{S('2130745938922905986')} and a reply with {k(V['2130747815500390896']['likes'])} likes arguing Amazon's ad business is why.",
"my guess: amazon keeps other people's shopping agents out until it ships its own\n\nthen it's called a feature")
# 8 rulebook as code
T='Rulebook turned into code: N lines, N errors'
add(T,'2130939600399106551',f"{S('2130939600399106551')}: the format is a rulebook turned into code with a lines and errors count.",
"turned the [marketplace] listing rules into a checker and ran my own catalog through it\n\n[real count] lines, [real count] errors\n\nmost of them mine","Fill the marketplace name and both counts from a real run, and attach a screenshot of the checker output. Skip if you haven't run it.")
add(T,'2130939600399106551',f"{S('2130939600399106551')}.",
"every brand has a policy doc nobody has read\n\nturn it into a checker, run your own listings through it, and see how many fail\n\nthat's a good weekend template for jarvio")
# 9 said the worm
T='"Said the worm" advice'
add(T,'2130534663584199096',f"{S('2130534663584199096')}: advice that's only safe for the speaker, ending in \"said the worm\".",
"if you ever see a template someone already built, fork it. it's perfectly safe.\n\nbut a blank page? run. it will eat your weekend alive.\n\nsaid the worm.\n\npeople advise based on their reality.")
add(T,'2130534663584199096',f"{S('2130534663584199096')}.",
"if you ever see a full rewrite, go for it. it's perfectly safe.\n\nbut a small fix? run. it will eat your weekend alive.\n\nsaid the dev on rewrite number 3.\n\npeople advise based on their reality.")
# 10 sign of deep respect
T='"Love to show you X. It is a sign of deep respect in their culture"'
add(T,'2130792502861148161',f"{S('2130792502861148161')}.",
"founders love to send you a loom instead of a doc. it is a sign of deep respect in their culture")
add(T,'2130792502861148161',f"{S('2130792502861148161')}.",
"devs love to send you a screenshot of the error with no context. it is a sign of deep respect in their culture")
# 11 moving in 2027
T='"How I\'m moving in 2027" / rebuke stagnation'
add(T,'2130660364585189886',f"{S('2130660364585189886')}.",
"how i'm moving in 2027: finishing the thing i keep calling \"v2\"")
add(T,'2130660364585189886',f"{S('2130660364585189886')}.",
"i rebuke the 47 open tabs. in 2027 i will close one")
# 12 taste
T='Tools built by people who never coded but have taste'
add(T,'2130720250438230217',f"{S('2130720250438230217')}.",
"some of the best ecommerce tools will come from whoever has run a store long enough to know exactly what's annoying\n\nthey just never had a way to build it. start from a template another brand made, fork it, finish it\n\nthat's the bet at jarvio")
add(T,'2130720250438230217',f"{S('2130720250438230217')}.",
"the person who has packed orders at 2am knows more about what the dashboard should do than any pm\n\njust let them build it")
# 13 next model drop
T='Waiting for the next model drop'
add(T,'2130847420112068641',f"{S('2130847420112068641')}.",
"i keep saying i'll ignore the next model drop and then refreshing the same page all day")
add(T,'2130847420112068641',f"{S('2130847420112068641')}.",
"new model drops. i read every benchmark. i go back to the exact prompt i used last week. same result")
# 14 Claude Duet
T='Claude Duet leaves research preview'
add(T,'2131090969177334183',f"{S('2131090969177334183')}; Claude Duet is also trending on X.",
"claude duet is out of preview. it checks your email and calendar and picks up tasks on its own\n\nmy calendar is going to be the real stress test")
add(T,'2130891414217371797',f"{S('2130891414217371797')} (waitlist complaint from before launch).",
"waiting on a proactive agent is a funny thing. i've been the proactive one for years and nobody launched me out of preview")
# 15 levelsio 1M
T='levelsio hits 1M followers, shares how'
add(T,'2131046128653390260',f"{S('2131046128653390260')} and his advice post: {S('2131048571365712022')}.",
"levelsio: 1m followers after 184,494 posts\n\nme: [real post count] posts, trying to hit 1,000 followers by dec 31\n\nthe plan is the same, i just have fewer reps","Fill [real post count] with your current post count.")
add(T,'2131048571365712022',f"{S('2131048571365712022')}: advice to post your honest opinion like you're at dinner with friends.",
"1m follower advice: post your honest opinion like you're at dinner with friends\n\nokay. honest opinion: most of my side projects are a very elaborate way to avoid my main project")
# 16 pre-AI software by hand
T='"We built all that by hand?" (pre-AI software)'
add(T,'2131026567585521758',f"{S('2131026567585521758')}.",
"in 5 years someone will say \"you wrote the sql yourself?\" the way we say \"you drove a manual?\"")
add(T,'2131026567585521758',f"{S('2131026567585521758')}.",
"the pain didn't go away. it just moved up a floor\n\nbefore: writing the code\nnow: reading the diff you didn't write")
# 17 macOS
T='Agent-pilled devs ejecting from macOS'
add(T,'2130591876386537489',f"{S('2130591876386537489')} (abliterate macOS joke) and {S('2130862724221653253')}.",
"can someone stop building agents for one minute and fix why my mac takes forever to open a folder")
add(T,'2130862724221653253',f"{S('2130862724221653253')}.",
"devs: ejecting from macos\n\nme: still can't eject a usb drive because \"it's in use\"")
# 18 paulg
T="Paul Graham: obvious advice and AI writing"
add(T,'2130613772804829570',f"{S('2130613772804829570')}.",
"the obvious advice is always the one nobody wants\n\nship the small version. talk to a customer. stop adding features")
add(T,'2130665348483665927',f"{S('2130665348483665927')}.",
"ai can build the app. it can't tell anyone why they should care\n\nthat part is still homework")
# 19 indie marketing
T='"Indie hacking is indie marketing now"'
add(T,'2130604654719561924',f"{S('2130604654719561924')}; the person it covers also made six figures in the hackathon: {S('2130681625792938227')}.",
"indie hacking is indie marketing now\n\nmy marketing plan is posting about my building plan")
add(T,'2130604654719561924',f"{S('2130604654719561924')}.",
"the build is the easy part now. getting one stranger to care is the whole job")
# 20 agent management layer
T='Agent swarms need an agent management consulting group'
add(T,'2131012656551407722',f"{S('2131012656551407722')}.",
"the funniest thing about ai agents is the management layer\n\nwe automated the work and immediately invented meetings for the robots")
# 21 hormozi
T='Hormozi: regret vs failure; hiring for experience'
add(T,'2130714539629158614',f"{S('2130714539629158614')}.",
"ship the ugly v1\n\nregret lasts a lot longer than embarrassment")
add(T,'2130404235879838113',f"{S('2130404235879838113')}: contrarian hiring take.",
"hot take: the best hire is someone who has never done the job but has been annoyed by it for years")
# 22 no moat
T='"Your startup has no moat"'
add(T,'2130897359240360008',f"{S('2130897359240360008')}.",
"your startup has no moat. neither does mine\n\nthe moat is shipping on a tuesday while everyone else is in a meeting about the moat")
add(T,'2130897359240360008',f"{S('2130897359240360008')}.",
"everything can be copied now, so copy on purpose\n\nstart from a template that already works, then add the one part only you know. that's jarvio")
# 23 small team
T='Tiny team, departments made of AI'
add(T,'2130819494444679182',f"{S('2130819494444679182')}.",
"team of 3 and a bunch of departments made of ai\n\nmy team is 1 and my departments are 14 open tabs")
# 24 claude changelog
T='Claude gets a changelog'
add(T,'2131062331207569431',f"{S('2131062331207569431')}.",
"claude has a changelog now. mine:\n\n- fixed typo\n- fixed the typo i made fixing the typo\n- shipped")
add(T,'2131062331207569431',f"{S('2131062331207569431')}.",
"build in public changelog, honest version:\n\nmonday: new feature\ntuesday: undo new feature\nwednesday: new feature but smaller")
# 25 game awards
T='The Game Awards night'
GA='https://x.com/search?q=The%20Game%20Awards'
add(T,GA,"The Game Awards is trending in the US on X with 70,383 posts (X trends API, Dec 10). This is a trend page, not a single post.",
"game awards but for builders\n\nbest pivot\nmost abandoned side project\nbest use of \"quick tweak\"\nlifetime achievement: the 2019 landing page")
# 26 wrapper / christmas
T='Christmas gift ecommerce + hackathon money'
add(T,'2130681625792938227',f"{S('2130681625792938227')}: video gifts for Christmas sold with Meta ads, six figures.",
"seasonal ecommerce is the best ecommerce\n\nthree weeks, a hard deadline, and people who actually want the thing")
# 27 levelsio distribution
T='Ask the AI in 2022 what to do'
add(T,'2131056881653387642',f"{S('2131056881653387642')}: the AI told him to focus on distribution.",
"levelsio asked an ai in 2022 what to do and it said focus on distribution\n\ni am also about to focus on distribution. right after this one feature")
# 28 vibe coding reality
T='Vibe coding is mostly typing "no, not that"'
add(T,'2130991476909981753',f"Small signal: {S('2130991476909981753')} (format is a common vibe coding joke; the post is small). Tied to {S('2130985358036971769')}.",
"underrated builder skill: knowing the exact moment to type \"revert everything\"")
# 29 ecom owner
T='What would you fix in your store'
add(T,'2130745938922905986',f"Engagement play off the Amazon agents conversation ({S('2130745938922905986')}); ecommerce posts under 2K likes this week, so this one asks a question.",
"sellers: what's the one thing in your store you'd build yourself if you could?\n\ni'll go first. a dashboard that just says what to fix today and nothing else")
# 30 extra memes
add('"Said the worm" advice','2130534663584199096',f"{S('2130534663584199096')}.",
"if you ever see an unread notification badge, ignore it. it's perfectly safe.\n\nbut a todo list? do it all today. it loves you back.\n\nsaid the founder at 11pm.\n\npeople advise based on their reality.")
add('"Love to show you X. It is a sign of deep respect in their culture"','2130792502861148161',f"{S('2130792502861148161')}.",
"sellers love to send you a spreadsheet with 14 tabs. it is a sign of deep respect in their culture")
add('Greentext of a vibe coding session (xQc)','2130656710356308245',f"{S('2130656710356308245')}.",
">be me\n>build an app to save time\n>spend 3 weekends on it\n>it saves 4 minutes a week\n>post about it\n>get 11 likes\n>worth it")
add('Waiting for the next model drop','2130847420112068641',f"{S('2130847420112068641')}.",
"model drop day is just christmas for people who don't ship")
add('"A year ago vs this week" AI progress','2130470882795475291',f"{S('2130470882795475291')}.",
"2024: ai writes code, i fix it\n2026: ai writes code, i review it\n2027: ai writes code, i apologize to it")
add('"Indie hacking is indie marketing now"','2130604654719561924',f"{S('2130604654719561924')}.",
"building in public is just procrastination with an audience, and honestly i'm into it")
add('Claude Explore: find an app, make your own','2130751219031564391',f"{S('2130751219031564391')}.",
"explore is an app store where the best apps are the ones somebody else already got 80% done\n\nsick. lets go")
add('Tools built by people who never coded but have taste','2130720250438230217',f"{S('2130720250438230217')}.",
"beastmode is realizing the thing you've complained about for 3 years is now a weekend build")
add('Amazon blocking shopping agents','2130745938922905986',f"{S('2130745938922905986')}.",
"ecommerce in 2027: your customer is an agent, your reviews are written by agents, and your return rate is a mystery")
add('"Your startup has no moat"','2130897359240360008',f"{S('2130897359240360008')}.",
"moat check:\n\ncan someone copy my app in a weekend? yes\nwill they know what a seller actually needs on a monday morning? less likely")
DROP=['explore is an app store where', 'team of 3 and a bunch', 'waiting on a proactive agent', 'ecommerce in 2027:', 'if you ever see an unread notification', 'the build is the easy part now', 'model drop day is just christmas', 'moat check:', "how i'm moving in 2027", 'new model drops. i read every', "they don't know i said", 'seasonal ecommerce is the best']
P=[p for p in P if not any(p['text'].startswith(d) for d in DROP)]
for p in P:
    assert '—' not in p['text'] and '–' not in p['text'] and 'pineapple' not in p['text'].lower(),p
    p['len']=len(p['text'])
print(len(P),'posts',len({p['trend'] for p in P}),'trends',sum('jarvio' in p['text'].lower() for p in P),'jarvio',max(p['len'] for p in P))
json.dump([{k:v for k,v in p.items() if k!='len'} for p in P],open('/workspace/x-replies/batch_posts_2026-12-10_trends.json','w'),indent=1,ensure_ascii=False)
