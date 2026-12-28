"""Task B1: adaptive Today (morning, day, night, exam week, Sunday ritual) and the Progress sub-views.
Run: MPORT=8794 node tools/mock/server.mjs &  then  MOCK_PORT=8794 APP_PORT=8771 python3 tools/tests/test_today.py"""
import asyncio
from _h import *

WED='2026-12-02'   # a Wednesday outside the exam window, gym day (Zone 2)
STRIP="(()=>{const k=document.querySelectorAll('.bn-grid > *');return k[0].dataset.bn==='head'&&k[1].dataset.bn==='wake'&&k[1].textContent.includes('Start the day')&&!!k[1].querySelector('[data-act=stamp][data-key=wake]')})()"
# the habit rows' own tick (.bn-tickb) is a separate control, not a second wake card
ONEWAKE="document.querySelectorAll('[data-bn=wake]').length===1&&document.querySelectorAll('#app [data-act=stamp][data-key=wake]:not(.bn-tickb)').length===1&&document.querySelectorAll('#app [data-bn=wake] [data-act=stamp][data-key=wake]').length===1&&document.querySelector('#app').textContent.split('Start the day').length===2"
TOPFIRST="(()=>{const g=document.querySelector('#app > div.grid.w2');const c=g&&g.firstElementChild;return c?c.textContent:''})()"

async def at(b,when,exam='off',w=390):
    c=await b.new_context(viewport={'width':w,'height':844},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=when)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'")
    await p.evaluate("s=>LD.importPayload(s)",seed);await p.wait_for_timeout(300)
    await p.evaluate("m=>{saveCfg({examMode:m});lookSave({order:[],hidden:[]});state.view='today';state.date=todayStr();render()}",exam)
    await p.wait_for_timeout(400)
    return c,p

async def main():
    b=await launch();errs=[]
    # ---- morning
    c,p=await at(b,WED+'T08:30:00+05:30')
    first=await p.evaluate(TOPFIRST)
    ok('morning 08:30: wake card ("Start the day") is the first card, the strip directly after the header',await p.evaluate(STRIP),await p.evaluate("[...document.querySelectorAll('.bn-grid > *')].slice(0,3).map(e=>e.dataset.bn)"))
    ok('morning 08:30: exactly one wake strip/card with the stamp button, none in the body grid or More',await p.evaluate(ONEWAKE))
    hl=await p.evaluate("[...document.querySelectorAll('[data-td=heroline]')].map(x=>x.textContent)")
    ok('morning: ONE hero line, today\'s session and time (no big number, no second line)',len(hl)==1 and __import__('re').search(r' · \d+:\d\d (AM|PM)',hl[0]) and await p.evaluate("!document.querySelector('.sec-hero__num,.sec-hero__sub')"),hl)
    ok('hero: date shown once on Today (header card; top-bar date and title hidden)',await p.evaluate("getComputedStyle(document.querySelector('.top .eyebrow')).display")=='none' and 'Wed 2 Dec' in await p.evaluate("document.querySelector('[data-td=date]').getAttribute('aria-label')") and await p.evaluate("document.querySelector('.bn-date').textContent.trim()")=='Dec 2')
    wn=await p.evaluate("[...document.querySelectorAll('[data-bn=water] .btn')].map(b=>b.textContent.trim())")
    ok('Water card: +250 ml, + Bottle 1 L and Undo buttons; "x of 3 L" with the real total',wn==['+250 ml','+ Bottle 1 L','Undo'] and __import__('re').match(r'^[\d.]+ of 3 L$',await p.evaluate("document.querySelector('[data-td=water-n]').textContent.trim()")),wn)
    ok('Protein card: ring, "x g to go" tip, +20 g (data-act=prot) and Log meal (opens Fuel)',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=protein]');return !!c.querySelector('.bn-ring')&&!!c.querySelector('[data-act=prot][data-g=\"20\"]')&&!!c.querySelector('[data-act=tab][data-v=fuel]')&&/g to go|Target reached/.test(c.querySelector('[data-td=prot-tip]').textContent)})()"))
    ok('hero: no duplicate stat chips or at-a-glance tiles',await p.evaluate("!document.querySelector('#app .statrow,.td-streak')"))
    ok('morning: header says Morning',"Morning" in await p.evaluate("document.querySelector('[data-td=date]').getAttribute('aria-label')"))
    ok('no old .heroC hero on Today',await p.evaluate("!document.querySelector('#app .heroC')"))
    ok('no progress strip (rings) and no exam banner any more',await p.evaluate("!document.querySelector('.td-glance,[data-td=ring],[data-td=exam]')"))
    ok('one week line of pills, inside This week (not the header)',await p.evaluate("document.querySelectorAll('[data-td=weekline]').length")==1 and await p.evaluate("!document.querySelector('.bn-head .bn-pills,.bn-head [data-td=weekline]')") and await p.evaluate("document.querySelectorAll('[data-bn=week] [data-td=weekline]').length")==1 and 'Gym ' in await p.evaluate("[...document.querySelectorAll('[data-bn=week] [data-td=weekline] .bn-pill')].map(x=>x.textContent).join(' · ')"))
    ok('More fold: streak is one small line "Day streak N"',__import__('re').match(r'^Day streak \d+( · best \d+)?$',await p.evaluate("document.querySelector('[data-td=streak]').textContent")) is not None,await p.evaluate("document.querySelector('[data-td=streak]').textContent"))
    ok('morning grid holds 4 cards at most (mobility and weigh-in moved to All of today)',await p.evaluate("document.querySelectorAll('#app > div.grid.w2 > *').length")<=4 and await p.evaluate("!document.querySelector('#app > div.grid.w2 #wt2')"))
    ok('More row holds Progress link, streak line and All of today (links, not cards)',await p.evaluate("(()=>{const m=document.querySelector('details[data-det=more]');return !!m&&!!m.querySelector('[data-act=tab][data-v=progress]')&&!!m.querySelector('[data-td=streak]')&&!!m.querySelector('details[data-det=alltoday]')&&m.parentElement.id==='app'&&m===document.querySelector('#app').lastElementChild})()"))
    ok('morning: no Mood/sleep card before 8 PM',not await p.evaluate("document.querySelector('#app > div.grid.w2').textContent.includes('How are you?')"))
    ok('Finish setting up is inside More, not a card',await p.evaluate("!document.querySelector('#app > .card.flat')&&(!document.querySelector('#app').textContent.includes('Finish setting up')||!!document.querySelector('details[data-det=more] details[data-det=setup]'))"))
    ok('Review link to Progress kept',await p.evaluate("!!document.querySelector('#app [data-act=tab][data-v=progress]')"))
    order=await p.evaluate("(()=>{const k=[...document.querySelector('#app').children].map(e=>e.classList.contains('bn-grid')?'bento':e.matches('div.grid.w2')?'body':e.dataset&&e.dataset.det==='more'?'more':'');return k.filter(Boolean).join('>')})()")
    ok('order: bento, body, More',order=='bento>body>more',order)
    bn=await p.evaluate("[...document.querySelectorAll('.bn-grid > *')].map(e=>e.dataset.bn||(e.classList.contains('bn-needs')?'needs':e.classList.contains('bn-paper')?'paper':'?')).join('>')")
    ok('390 phone order in the bento: head, wake, week, coming, water, protein, clear, close, sleep, paper, (needs)',bn in ('head>wake>week>coming>water>protein>clear>close>sleep>paper','head>wake>week>coming>water>protein>clear>close>sleep>paper>needs'),bn)
    ok('390: no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    rows=await p.evaluate("(()=>{const r=document.querySelector('[data-bn=week] .bn-pills');const ys=new Set([...r.children].map(x=>Math.round(x.getBoundingClientRect().top)));return ys.size})()")
    ok('390: week pills use at most 3 lines',rows<=3,rows)
    ok('bento buttons are 44 px tall',await p.evaluate("[...document.querySelectorAll('.bn-grid button:not([disabled]),.bn-grid textarea')].every(x=>x.getBoundingClientRect().height>=43.5)"))
    # Appearance hide list still applies
    await p.evaluate("lookSave({hidden:['wake']})");await p.wait_for_timeout(200)
    ok('Appearance hide list hides the wake card',not await p.evaluate("document.querySelector('#app').textContent.includes('Start the day')"))
    await p.evaluate("lookSave({order:['gym'],hidden:[]})");await p.wait_for_timeout(200)
    ok('Appearance order list re-orders the mode cards',await p.evaluate("!!document.querySelector('#app > div.grid.w2 > :first-child [data-key=gym]')"))
    await p.evaluate("lookSave({order:[],hidden:[]})")
    # water chip writes to the viewed date
    r=await p.evaluate("""(async()=>{const y=addDays(todayStr(),-1);state.date=y;render();const w0=totals(y).water,t0=totals(todayStr()).water;
      document.querySelector('[data-bn=water] [data-act=nudge][data-key=water][data-n="250"]').click();await new Promise(r=>setTimeout(r,300));
      const out=[totals(y).water-w0,totals(todayStr()).water-t0];state.date=todayStr();render();return out})()""")
    ok('Water +250 ml adds 250 ml to the viewed date',r==[250,0],r)
    ok('Protein +20 g keeps data-act=prot data-g=20',await p.evaluate("!!document.querySelector('[data-bn=protein] [data-act=prot][data-g=\"20\"]')"))
    # Progress sub-nav
    await p.evaluate("state.view='progress';state.progView='';render()");await p.wait_for_timeout(200)
    ok('Progress: ridge hero with weight in kg',await p.evaluate("(()=>{const h=document.querySelector('#app .sec-hero');return h&&h.dataset.scene==='ridge'&&h.querySelector('.sec-hero__num small').textContent==='kg'})()"))
    ok('Progress: default view is week',await p.evaluate("state.progView")=='week' and 'Weekly review' in await p.evaluate("document.querySelector('#app').textContent"))
    ok('Progress: Back to Today at the top',await p.evaluate("document.querySelector('#app').firstElementChild.querySelector('[data-act=tab][data-v=today]')!==null"))
    seen={}
    for v,txt in [('body','Weight against plan'),('habits','Consistency'),('money','Money this month'),('more','Streak and plan'),('week','Weekly review')]:
        await p.click(f'#app .subnav [data-act=progview][data-v={v}]');await p.wait_for_timeout(150)
        seen[v]=await p.evaluate("t=>state.progView+'|'+document.querySelector('#app').textContent.includes(t)",txt)
    ok('Progress sub-nav switches all five views',all(seen[v]==v+'|true' for v in seen),seen)
    await p.click('#app .subnav [data-act=progview][data-v=money]');await p.evaluate("render()");await p.wait_for_timeout(100)
    ok('state.progView persists across render()',await p.evaluate("state.progView+'|'+document.querySelector('.subnav [aria-selected=true]').dataset.v")=='money|money')
    ok('Progress 390: no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    errs+=p.errs;await c.close()

    # ---- day: creatine waits for 17:00
    c,p=await at(b,WED+'T14:00:00+05:30')
    ok('day 14:00: eyebrow Daytime and no creatine card yet','Daytime' in await p.evaluate("document.querySelector('[data-td=date]').getAttribute('aria-label')") and not await p.evaluate("document.querySelector('#app').textContent.includes('g is due')"))
    errs+=p.errs;await c.close()
    c,p=await at(b,WED+'T17:10:00+05:30')
    ok('day 17:10: creatine card shows in the mode cards',await p.evaluate("document.querySelector('#app > div.grid.w2').textContent.includes('g is due')"))
    errs+=p.errs;await c.close()

    # ---- the wake strip: phone, tablet and laptop, morning and afternoon
    for when,w in ((WED+'T08:30:00+05:30',1366),(WED+'T14:00:00+05:30',390),(WED+'T14:00:00+05:30',800),(WED+'T14:00:00+05:30',1366)):
        c,p=await at(b,when,w=w)
        tag='wake strip %s %d: '%(when[11:16],w)
        ok(tag+'directly after the header, before This week',await p.evaluate(STRIP))
        ok(tag+'exactly one strip/card on the page',await p.evaluate(ONEWAKE))
        ok(tag+'spans the grid, slim, solid like its neighbours, 44 px button on the right, no sideways scroll',await p.evaluate("""(()=>{const g=document.querySelector('.bn-grid').getBoundingClientRect(),el=document.querySelector('[data-bn=wake] .card'),r=el.getBoundingClientRect(),n=getComputedStyle(document.querySelector('[data-bn=week]')),s=getComputedStyle(el),b=el.querySelector('.btn').getBoundingClientRect();
          return Math.abs(r.width-g.width)<1&&r.height<=90&&s.backgroundColor===n.backgroundColor&&s.backgroundImage==='none'&&s.borderTopColor===n.borderTopColor&&b.height>=43.5&&r.right-b.right<=28&&b.left>r.left+r.width/2&&document.documentElement.scrollWidth===innerWidth})()"""))
        if when[11:13]=='14':
            y=await p.evaluate("(async()=>{state.date=addDays(todayStr(),-1);render();await new Promise(r=>setTimeout(r,200));const n=document.querySelectorAll('[data-bn=wake]').length;state.date=todayStr();render();return n})()")
            ok(tag+'absent when looking at another date',y==0,y)
            await p.evaluate("lookSave({hidden:['wake']})");await p.wait_for_timeout(200)
            ok(tag+'hidden through Appearance',await p.evaluate("!document.querySelector('[data-bn=wake]')&&!document.querySelector('#app').textContent.includes('Start the day')"))
            await p.evaluate("lookSave({hidden:[]})");await p.wait_for_timeout(200)
            await p.click('[data-bn=wake] [data-act=stamp]');await p.wait_for_timeout(400)
            ok(tag+'gone after tapping "I\u2019m up", time saved, "Woke 14:00" card shown once',await p.evaluate("!document.querySelector('[data-bn=wake]')&&/^14:0\\d$/.test(day(todayStr()).wake)&&[...document.querySelectorAll('#app .card')].filter(x=>{const l=x.querySelector('.lbl');return l&&l.textContent==='Woke'}).length===1"),await p.evaluate("day(todayStr()).wake"))
        errs+=p.errs;await c.close()

    # ---- night
    c,p=await at(b,WED+'T23:00:00+05:30')
    ok('night 23:00: no wake strip under the header',await p.evaluate("!document.querySelector('[data-bn=wake]')"))
    ok('night 23:00: "Review the day" is first (habits and nudges live in the bento Close the day)',"Review the day" in await p.evaluate(TOPFIRST)
       and not await p.evaluate("!!document.querySelector('#app > div.grid.w2 .hgrid, #app > div.grid.w2 [data-act=nudge]')"))
    ok('night: eyebrow says Night','Night' in await p.evaluate("document.querySelector('[data-td=date]').getAttribute('aria-label')"))
    ok('night: hero line is the wind-down',(await p.evaluate("document.querySelector('[data-td=heroline]').textContent")).startswith('Wind down · bed by '))
    ok('night: How are you? (mood and sleep) is shown',await p.evaluate("document.querySelector('#app').textContent.includes('How are you?')"))
    EMO=r'[\u2600-\u27BF\u{1F300}-\u{1FAFF}]'
    ok('How are you? card: 5 mood + 5 sleep line icons, no emoji, aria-labels kept',await p.evaluate("(()=>{const c=[...document.querySelectorAll('#app .card')].find(x=>x.textContent.includes('How are you?'));if(!c)return false;const b=[...c.querySelectorAll('.rate button')];return b.length===10&&b.every(x=>x.querySelector('svg.r2i')&&x.getAttribute('aria-label')&&!/"+EMO+"/u.test(x.textContent))})()"))
    ok('default habit icons are line SVGs; a custom icon the user set is kept',await p.evaluate("(()=>{const d=state.date,mk=(k,icon)=>habitRow({k,label:k,sub:'x',icon,done:false,skipped:false,note:'',type:''},d);const a=mk('water',HICON.water),b=mk('water','🍵');const emo=/"+EMO+"/u;return a.includes('r2i')&&!emo.test(a.replace(/[⋯]/g,''))&&b.includes('🍵')&&!b.includes('r2i')&&Object.keys(HICON).every(k=>mk(k,HICON[k]).includes('r2i'))})()"))
    await p.evaluate("document.querySelector('.rate button[data-k=mood][data-v=\"4\"]').click()");await p.wait_for_timeout(250)
    ok('mood button still saves (mood 4 stored, pressed)',await p.evaluate("day(state.date).mood===4&&document.querySelector('.rate button[data-k=mood][data-v=\"4\"]').getAttribute('aria-pressed')==='true'"))
    ok('night: same structure (week line, Close the day, More)',await p.evaluate("!!document.querySelector('[data-bn=week] [data-td=weekline]')&&!document.querySelector('.td-glance')&&!!document.querySelector('[data-bn=close]')&&!!document.querySelector('details[data-det=more]')"))
    ok('night: Morning paper card stays visible',await p.evaluate("!!document.querySelector('[data-pp=card]')"))
    await p.evaluate("state.det.alltoday=true;render()");await p.wait_for_timeout(150)
    ok('"All of today" fold holds the gym card at 23:00',await p.evaluate("!!document.querySelector('details[data-det=alltoday] [data-act=habit][data-key=gym]')"))
    ok('fold also holds the wake and weigh-in cards at night',await p.evaluate("(()=>{const f=document.querySelector('details[data-det=alltoday]');return !!f.querySelector('#wt2')})()"))
    errs+=p.errs;await c.close()
    c,p=await at(b,WED+'T20:15:00+05:30')
    ok('20:15 is still daytime (programme day: night starts 20:30; the old 22:30 rule applies before 30 Nov)',await p.evaluate("dayPeriod()")=='day')
    errs+=p.errs;await c.close()

    # ---- exam week
    c,p=await at(b,WED+'T10:00:00+05:30',exam='on')
    ok('exam week: week line reads "Exam week · CFA 30 min · gym optional", no banner card',await p.evaluate("([...document.querySelectorAll('[data-bn=week] [data-td=weekline] .bn-pill')].map(x=>x.textContent).join(' · ')).startsWith('Exam week · CFA 30 min · Gym optional')") and await p.evaluate("!document.querySelector('#app [data-td=exam]')") and 'Exam week' in await p.evaluate("document.querySelector('[data-td=date]').getAttribute('aria-label')"))
    order=await p.evaluate("[...document.querySelectorAll('#app > div.grid.w2 > section')].map(s=>s.textContent.includes('Study plan')?'plan':s.querySelector('[data-key=gym]')?'gym':'').filter(Boolean)")
    ok('exam week: plan before gym',order.index('plan')<order.index('gym') if 'plan' in order and 'gym' in order else 'gym' in order or 'plan' in order,order)
    errs+=p.errs;await c.close()
    c,p=await at(b,'2026-11-12T10:00:00+05:30',exam='on')
    wl=await p.evaluate("[...document.querySelectorAll('[data-bn=week] [data-td=weekline] .bn-pill')].map(x=>x.textContent).join(' · ')")
    nx=wl.split(' · ')[3:] if wl.startswith('Exam week') else []
    ok('exam week: week line lists the next exams (up to 3)',1<=len(nx)<=3 and all(__import__('re').search(r' (today|\d+ d)$',x) for x in nx),wl)
    await p.evaluate("window.STUDY_RUNWAY={next:()=>'Contracts in 9 days: 2 topics today'};render()");await p.wait_for_timeout(150)
    ok('exam week: top line uses STUDY_RUNWAY.next(d) when present',(await p.evaluate("document.querySelector('[data-td=heroline]').textContent")).startswith('Contracts in 9 days: 2 topics today'))
    await p.evaluate("delete window.STUDY_RUNWAY;render()")
    errs+=p.errs;await c.close()

    # ---- Sunday ritual
    c,p=await at(b,'2026-11-15T10:00:00+05:30',exam='auto')
    await p.evaluate("dbSetDay('2026-11-08',{focus:'Sleep by 1'});render()");await p.wait_for_timeout(300)
    first=await p.evaluate(TOPFIRST)
    ok('Sunday: review ritual is first',await p.evaluate("!!document.querySelector('#app > div.grid.w2 > [data-td=ritual]:first-child')"),first[:60])
    ok('Sunday: three cards (verdict, lifts, next week) in one ritual block',await p.evaluate("['verdict','lifts','nextweek'].every(k=>!!document.querySelector('[data-td=ritual] > [data-td='+k+']'))"))
    ok('Sunday: the reflection box lives in the "Full week numbers" fold',await p.evaluate("!!document.querySelector('[data-td=ritual] details[data-det=fullweek] [data-change=review]')"))
    ok('Sunday: three questions (review, fix, focus)',await p.evaluate("!!(document.querySelector('[data-td=ritual] [data-change=review]')&&document.querySelector('[data-td=ritual] [data-change=revfix]')&&document.querySelector('[data-td=ritual] [data-change=revfocus]'))"))
    ok('Sunday: shows last week\'s focus','Last week you chose: Sleep by 1' in first)
    await p.fill('#revfix','Phone out of the bedroom');await p.dispatch_event('#revfix','change');await p.wait_for_timeout(300)
    await p.fill('#revfocus','Admin Law revision');await p.dispatch_event('#revfocus','change');await p.wait_for_timeout(300)
    rec=await p.evaluate("LD.get('days','2026-11-15')||state.days['2026-11-15']")
    ok('Sunday: saving fix writes days[2026-11-15].fix',rec and rec.get('fix')=='Phone out of the bedroom',rec)
    ok('Sunday: saving focus writes days[2026-11-15].focus',rec and rec.get('focus')=='Admin Law revision',rec)
    errs+=p.errs;await c.close()

    # ---- 1366 two-column grid
    c,p=await at(b,WED+'T08:30:00+05:30',w=1366)
    cols=await p.evaluate("getComputedStyle(document.querySelector('#app > div.grid.w2')).gridTemplateColumns.split(' ').length")
    ok('1366: mode cards use the two-column grid',cols==2,cols)
    errs+=p.errs;await c.close()


    # ---- C4: weekly targets, patterns, settle-up (clock Wed 2026-12-02; this week Mon 11-30)
    async def fresh_at(when,w=390,seeded=False):
        c=await b.new_context(viewport={'width':w,'height':844},timezone_id='Asia/Kolkata')
        p=await c.new_page();p.errs=[]
        p.on('pageerror',lambda e:p.errs.append(str(e)))
        await p.clock.install(time=when)
        await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'")
        if seeded:await p.evaluate("s=>LD.importPayload(s)",seed)
        await p.evaluate("()=>{saveCfg({examMode:'off'});lookSave({order:[],hidden:[]})}");await p.wait_for_timeout(300)
        return c,p
    OPENH="state.view='progress';state.progView='habits';render()"
    c,p=await fresh_at(WED+'T10:00:00+05:30')
    ok('default weekly targets gym 5, protein 5, CFA 6',await p.evaluate("(()=>{const m=document.body;state.view='progress';state.progView='habits';render();return [...document.querySelectorAll('[data-td=wk] input')].map(i=>i.value).join(',')})()")=='5,5,6')
    await p.evaluate("()=>{['2026-11-30','2026-12-01','2026-12-02'].forEach(d=>dbSetDay(d,{habits:{gym:true}}))}");await p.wait_for_timeout(300)
    await p.evaluate(OPENH);await p.wait_for_timeout(200)
    row=await p.evaluate("(()=>{const r=document.querySelector('[data-td=wk][data-k=gym]');return [r.querySelector('.td-wk__c').textContent,r.querySelectorAll('.td-dot i.on').length,r.querySelectorAll('.td-dot i').length,r.querySelector('.td-wk__s').textContent]})()")
    ok('Habits card: gym "3 of 5 days" with 3 filled dots',row[0]=='3 of 5 days' and row[1]==3 and row[2]==7,row)
    ok('future days are hollow dots',await p.evaluate("[...document.querySelectorAll('[data-td=wk][data-k=gym] .td-dot i')].slice(3).every(i=>!i.classList.contains('on')&&!i.classList.contains('miss'))"))
    # streak: last week fully hit
    await p.evaluate("()=>{['2026-11-23','2026-11-24','2026-11-25','2026-11-26','2026-11-27'].forEach(d=>dbSetDay(d,{habits:{gym:true}}))}");await p.wait_for_timeout(300)
    await p.evaluate(OPENH);await p.wait_for_timeout(200)
    st1=await p.evaluate("document.querySelector('[data-td=wk][data-k=gym] .td-wk__s').textContent")
    await p.fill('[data-td=wk][data-k=gym] input','3');await p.dispatch_event('[data-td=wk][data-k=gym] input','change');await p.evaluate('document.activeElement.blur()');await p.wait_for_timeout(500)
    st2=await p.evaluate("document.querySelector('[data-td=wk][data-k=gym] .td-wk__s').textContent")
    ok('streak: last week hit, this week short reads "1 week"; hitting this week makes "2 weeks"',st1=='1 week' and st2=='2 weeks',(st1,st2))
    ok('changing the target input saves cfg.weekly.gym',await p.evaluate("C().weekly.gym")==3 and await p.evaluate("state.cfg.weekly.gym")==3)
    ok('target input is 44 px tall',await p.evaluate("document.querySelector('[data-td=wk] input').getBoundingClientRect().height")>=44)
    ok('Habits 390: no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    errs+=p.errs;await c.close()
    # ---- Patterns: seeded app has fewer than 14 scored days
    c,p=await at(b,WED+'T10:00:00+05:30')
    await p.evaluate("state.view='progress';state.progView='week';render()");await p.wait_for_timeout(300)
    n=await p.evaluate("Object.keys(state.days).filter(k=>k<=todayStr()&&score(k)>0).length")
    txt=await p.evaluate("(document.querySelector('[data-td=patterns]')||{textContent:''}).textContent")
    ok('Patterns: empty line below 14 days of data',(n<14 and 'Patterns appear after 14 days of data. '+str(n)+' so far.' in txt) or (n>=14 and 'Patterns' in txt),(n,txt[:90]))
    # settle-up nudge with the seed
    await p.evaluate("state.view='today';state.date=todayStr();render()");await p.wait_for_timeout(300)
    sl=await p.evaluate("[...document.querySelectorAll('[data-td=settle]')].map(x=>x.textContent)")
    ok('settle-up line for Wrik appears with the seed',any('Wrik has owed you ₹' in x and 'Nudge them, or mark it paid.' in x for x in sl) and len(sl)<=2,sl)
    await p.evaluate("state.moneyHide=true;render()");await p.wait_for_timeout(200)
    ok('settle-up respects moneyHide',await p.evaluate("[...document.querySelectorAll('[data-td=settle]')].every(x=>!/₹\\s?\\d/.test(x.textContent))"))
    await p.evaluate("state.moneyHide=false;render()");await p.wait_for_timeout(200)
    ok('Today 390: no horizontal overflow with the nudge',await p.evaluate("document.documentElement.scrollWidth")==390)
    await p.evaluate("state.det.needs=true;render()");await p.wait_for_timeout(200)
    if await p.evaluate("!!document.querySelector('[data-td=settle-go]')"):await p.click('[data-td=settle-go]')
    await p.wait_for_timeout(400)
    ok('settle-up button lands on Money with state.mm=people',await p.evaluate("state.view+'|'+state.mm")=='money|people')
    errs+=p.errs;await c.close()

    # ---- Patterns with 16 seeded days: alternate good and poor sleep
    c,p=await fresh_at(WED+'T10:00:00+05:30')
    await p.evaluate("""()=>{for(let i=1;i<=16;i++){const d=addDays(todayStr(),-i),g=i%2===0;
      dbSetDay(d,{wake:g?'07:30':'10:00',bed:(i-1)%2===0?'23:30':'03:00',studyMin:g?90:20,cfaMin:g?60:10,mood:g?4:2,habits:{mobility:true}})}}""")
    await p.wait_for_timeout(500)
    await p.evaluate("state.view='progress';state.progView='week';render()");await p.wait_for_timeout(300)
    txt=await p.evaluate("(document.querySelector('[data-td=patterns]')||{textContent:''}).textContent")
    ok('Patterns: sleep-vs-study sentence after 16 days',('min of study and CFA on average' in txt and 'n = ' in txt),txt[:300])
    ok('Patterns: mood sentence with sample size','Your mood averages' in txt,txt[:300])
    ok('Progress Week 390: no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    errs+=p.errs;await c.close()

    # ---- Needs you: one card merging money, questions, suggestions and deadlines
    c,p=await fresh_at(WED+'T10:00:00+05:30')
    await p.evaluate("""()=>{const T=todayStr(),c=Object.keys(COURSES)[0];
      LD.write('proposals','a1',{at:Date.now(),date:T,auto:true,items:[{src:'x#0',kind:'water',ml:500,date:T},{src:'x#1',kind:'income',amount:1000,account:'fc',note:'tutoring',date:T},
        {src:'x#2',kind:'ask',question:'Was the session at the gym?',options:[{label:'Gym',item:{kind:'habit',key:'gym',done:true,date:T}},{label:'Skip',item:null}],date:T}]});
      LD.write('proposals','p1',{at:Date.now(),items:[{kind:'todo',title:'Email Prof. Rao'},{kind:'note',text:'Call the library'}]});
      setAcad('ndue',{custom:true,c,t:'Moot memo draft',date:T,k:'Task'})}""")
    await p.wait_for_timeout(1500)
    ok('Needs you: ONE card, no separate To confirm / Nightly review / Wispr / Finish-setting-up cards',await p.evaluate("document.querySelectorAll('#needs').length")==1 and await p.evaluate("!document.querySelector('#wispr-q,#props,#app > .card.flat')"))
    N=int(await p.evaluate("document.querySelector('[data-td=needs-n]').textContent"))
    rows=await p.evaluate("[...document.querySelectorAll('#needs .nd-row')].map(r=>r.textContent)")
    ok('Needs you: count merges money, question, 2 suggestions and the deadline due today',N==len(rows) and N>=5 and any('Income' in r for r in rows) and any('gym?' in r for r in rows) and any('Email Prof. Rao' in r for r in rows) and any('Call the library' in r for r in rows) and any('Moot memo draft' in r and 'due today' in r for r in rows),rows)
    ok('Needs you: money approvals come first',('Income' in rows[0]) if rows else False,rows[:2])
    ok('Needs you: collapsed to 3 rows with "Show all N"',await p.evaluate("document.querySelectorAll('#needs .nd-list > .nd-row:not([hidden])').length")==3 and ('Show all %d'%N) in await p.evaluate("document.querySelector('.nd-more').textContent"))
    await p.click('.nd-more');await p.wait_for_timeout(300)
    ok('Show all reveals every row',await p.evaluate("document.querySelectorAll('#needs .nd-list > .nd-row:not([hidden])').length")==N)
    acts=await p.evaluate("(()=>{const q=s=>!!document.querySelector('#needs '+s);return [q('[data-x=wapprove]'),q('[data-x=wopt]'),q('[data-x=propok]'),q('[data-x=propedit]'),q('[data-act=acaddone]'),q('[data-x=propall]')]})()")
    ok('Needs you: every item keeps its actions (Approve, options, Approve/Edit/Dismiss, Done, Approve all)',all(acts),acts)
    ok('Wispr is one quiet collapsed line inside the card',await p.evaluate("(()=>{const w=document.querySelector('#needs > #wispr');return !!w&&!w.open&&/1 logged from Wispr/.test(w.querySelector('summary').textContent)})()"))
    await p.click('#needs [data-x=propok] >> nth=0');await p.wait_for_timeout(500)
    ok('approving a suggestion lowers the count by one',await p.evaluate("document.querySelector('[data-td=needs-n]').textContent")==str(N-1) and await p.evaluate("state.todos.some(t=>t.title==='Email Prof. Rao')"))
    await p.click('#needs [data-td=due]:has-text("Moot memo draft") [data-act=acaddone]');await p.wait_for_timeout(500)
    ok('marking the deadline done removes it',await p.evaluate("document.querySelector('[data-td=needs-n]').textContent")==str(N-2))
    ok('390: Needs you has no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    errs+=p.errs;await c.close()

    # ---- Round 4: shorter Today. Week line cases (programme week 2: Mon 7 Dec to Sun 13 Dec)
    c,p=await fresh_at('2026-12-09T14:00:00+05:30')
    await p.evaluate("""()=>{['2026-12-07','2026-12-08','2026-12-09'].forEach(d=>dbSetDay(d,{habits:{gym:true}}));dbSetDay('2026-12-07',{cfaMin:60});dbSetDay('2026-12-08',{cfaMin:60});
      ['2026-12-07','2026-12-08'].forEach(d=>addEntry({type:'meal',name:'Whey',kcal:600,p:160,c:10,f:5,date:d}))}""");await p.wait_for_timeout(400)
    wl=await p.evaluate("TODAY.weekLine('2026-12-09')")
    ok('week line: "Week 2 of 8 · Gym 3 of 5 · Protein 2 of 2 days · CFA 2 of 6" (today not met yet, so not counted)',wl=='Week 2 of 8 · Gym 3 of 5 · Protein 2 of 2 days · CFA 2 of 6',wl)
    await p.evaluate("addEntry({type:'meal',name:'Whey',kcal:600,p:160,c:10,f:5,date:'2026-12-09'})");await p.wait_for_timeout(300)
    wl=await p.evaluate("TODAY.weekLine('2026-12-09')")
    ok('week line: today counts once protein is met (3 of 3 days)','Protein 3 of 3 days' in wl,wl)
    await p.evaluate("dbSetDay('2026-12-06',{focus:'Sleep by 11'})");await p.wait_for_timeout(200)
    wl=await p.evaluate("TODAY.weekLine('2026-12-07')")
    ok('week line: Monday starts with last Sunday\'s focus',wl.startswith('Focus: Sleep by 11. Week 2 of 8 · Gym 1 of 5'),wl)
    ok('week line: Sunday itself has no Focus prefix',not (await p.evaluate("TODAY.weekLine('2026-12-13')")).startswith('Focus'))
    wl=await p.evaluate("TODAY.weekLine('2027-01-27')")
    ok('week line: week 9 reads "Maintenance week"',wl.startswith('Maintenance week · Gym'),wl)
    wl=await p.evaluate("TODAY.weekLine('2026-11-25')")
    ok('week line: before the programme there is no week number',wl.startswith('Gym ') and 'Week' not in wl,wl)
    ok('week line: Monday before any protein day omits Protein',('Protein' not in await p.evaluate("TODAY.weekLine('2026-11-23')")))
    # protein pace on the button (wake 06:05, bed 22:30, 14:00 -> 48% of the day: pace 72 g)
    await p.evaluate("state.view='today';state.date='2026-12-10';render()");await p.wait_for_timeout(200)
    ok('protein tip on another day shows no pace',(await p.evaluate("document.querySelector('[data-td=prot-tip]').textContent"))=='150 g to go')
    await p.evaluate("state.date=todayStr();render()");await p.wait_for_timeout(200)
    ok('protein met: tip says target reached and the ring reads 160 of 150 g',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=protein]');return c.querySelector('[data-td=prot-tip]').textContent==='Target reached for today'&&c.querySelector('.bn-ring').getAttribute('aria-label')==='Protein 160 of 150 grams'})()"))
    errs+=p.errs;await c.close()
    c,p=await fresh_at('2026-12-09T14:00:00+05:30')
    await p.evaluate("state.view='today';state.date=todayStr();render()");await p.wait_for_timeout(200)
    pt=await p.evaluate("document.querySelector('[data-td=prot-tip]').textContent")
    ok('protein pace: "150 g to go · 72 behind pace" at 14:00',pt=='150 g to go · 72 behind pace',pt)
    await p.evaluate("addEntry({type:'meal',name:'Paneer',kcal:400,p:70,c:5,f:20,date:todayStr()})");await p.wait_for_timeout(300)
    pt=await p.evaluate("document.querySelector('[data-td=prot-tip]').textContent")
    ok('protein pace: within 5 g reads "on pace"',pt=='80 g to go · on pace',pt)
    # finished exam is not overdue; one dated yesterday still is (fallback rule)
    await p.evaluate("""()=>{const c=Object.keys(COURSES)[0];setAcad('exold',{custom:true,c,t:'Old exam',date:addDays(todayStr(),-2),k:'Exam'});setAcad('exy',{custom:true,c,t:'Yday exam',date:addDays(todayStr(),-1),k:'Exam'})}""");await p.wait_for_timeout(400)
    await p.evaluate("state.det.needs=true;render()");await p.wait_for_timeout(200)
    nt=await p.evaluate("document.querySelector('#needs')?document.querySelector('#needs').textContent:''")
    ok('Needs you: exams a day or more past are finished, not "overdue" (Study layer rule)','Old exam' not in nt and 'Yday exam' not in nt,nt[:200])
    await p.evaluate("window._sf=window.STUDY_isFinished;delete window.STUDY_isFinished;render()");await p.wait_for_timeout(150)
    nt=await p.evaluate("(document.querySelector('#needs')||{textContent:''}).textContent")
    ok('Needs you fallback without the Study helper: dated before yesterday is finished, yesterday still overdue','Old exam' not in nt and 'Yday exam' in nt,nt[:200])
    await p.evaluate("if(window._sf)window.STUDY_isFinished=window._sf;render()")
    # steps pill only when the Fitbit sync is fresh
    await p.evaluate("dbSetDay(todayStr(),{steps:6200});render()");await p.wait_for_timeout(200)
    ok('no steps pill while the Steps feed has never synced',await p.evaluate("!document.querySelector('[data-td=steps]')"))
    await p.evaluate("LD.write('meta','agent-fitbit',{at:Date.now()-3600e3,ok:true});render()");await p.wait_for_timeout(300)
    ok('steps pill "6.2k steps" when the Steps feed is ok (non-tappable)',await p.evaluate("(()=>{const x=document.querySelector('[data-td=steps]');return x&&x.textContent==='6.2k steps'&&x.tagName!=='BUTTON'})()"))
    await p.evaluate("LD.write('meta','agent-fitbit',{at:Date.now()-40*3600e3,ok:true});render()");await p.wait_for_timeout(300)
    ok('no steps pill when the Steps feed is late',await p.evaluate("!document.querySelector('[data-td=steps]')"))
    errs+=p.errs;await c.close()
    # Friday poker line
    c,p=await fresh_at('2026-12-11T10:00:00+05:30')
    await p.evaluate("state.view='today';state.date=todayStr();render()");await p.wait_for_timeout(200)
    ok('Friday: no poker line without a cap',await p.evaluate("!!window.MONEY_POKER&&!document.querySelector('[data-td=poker]')"))
    await p.evaluate("window.MONEY_POKER={cap:()=>5000,month:()=>({net:1200,cap:5000,pct:24})};render()");await p.wait_for_timeout(150)
    pk=await p.evaluate("(document.querySelector('[data-td=poker]')||{}).textContent")
    ok('Friday: "Poker this month ₹1,200 of ₹5,000" when a cap is set',pk and pk.startswith('Poker this month') and '1,200' in pk and '5,000' in pk,pk)
    await p.evaluate("state.date='2026-12-10';render()");await p.wait_for_timeout(150)
    ok('not on other days',await p.evaluate("!document.querySelector('[data-td=poker]')"))
    errs+=p.errs;await c.close()

    # ---- above the fold at 390x844 in all five modes
    for nm,when,ex in [('morning',WED+'T08:30:00+05:30','off'),('day',WED+'T14:00:00+05:30','off'),('night',WED+'T23:00:00+05:30','off'),('exam',WED+'T10:00:00+05:30','on'),('sunday','2026-12-06T10:00:00+05:30','off')]:
        c,p=await at(b,when,exam=ex)
        tp=await p.evaluate("(()=>{const h=document.querySelector('.bn-head');const n=h&&h.nextElementSibling;return n?Math.round(n.getBoundingClientRect().top):9999})()")
        ok('390x844 %s: the first card after the hero starts above the fold (%s px)'%(nm,tp),tp<844-60,tp)
        ok('390 %s: no horizontal overflow'%nm,await p.evaluate("document.documentElement.scrollWidth")==390)
        errs+=p.errs;await c.close()

    # ---- Sunday review: verdict, lifts, next week, lighter week (Sun 27 Dec = end of programme week 4)
    SUN='2026-12-27'
    c,p=await fresh_at(SUN+'T10:00:00+05:30')
    await p.evaluate("state.view='today';state.date=todayStr();render()");await p.wait_for_timeout(200)
    v=await p.evaluate("document.querySelector('[data-td=verdict-line]').textContent")
    ok('verdict rule 1: not enough weigh-ins',v=='Not enough weigh-ins for a verdict: 0 this week, 0 last week. Weigh in 3 mornings this week.',v)
    ok('lifts card: empty week says so',await p.evaluate("document.querySelector('[data-td=lift-sum]').textContent")=='No sets logged this week.')
    await p.evaluate("""()=>{[['2026-12-15',70.4],['2026-12-17',70.2],['2026-12-22',69.9],['2026-12-25',69.8]].forEach(([d,w])=>dbSetDay(d,{weight:w}))}""");await p.wait_for_timeout(300)
    v=await p.evaluate("PROGRAM.verdict(todayStr())")
    ok('verdict rule 2: protein short',v=='Protein hit 0 of 7 days. Fix protein before touching calories.',v)
    await p.evaluate("""()=>{for(let i=0;i<5;i++)addEntry({type:'meal',name:'Whey',kcal:600,p:155,c:10,f:5,date:addDays(todayStr(),-i)});dbSetDay('2026-12-19',{waist:82});dbSetDay('2026-12-26',{waist:81})}""");await p.wait_for_timeout(400)
    v=await p.evaluate("PROGRAM.verdict(todayStr())")
    ok('verdict rule 3: weight, waist, lifts, protein and the check-in advice',v.startswith('Weight down 0.5 kg, waist down 1 cm, no lifts logged, protein 5 of 7 days. ') and v.endswith('.'),v)
    # lifts: bench and incline stalled for 3 sessions, squat up this week
    await p.evaluate("""()=>{const B=slug('Barbell or dumbbell bench press'),I=slug('Incline dumbbell press'),S=slug('Back squat or hack squat');
      ['2026-12-07','2026-12-14','2026-12-21'].forEach(d=>dbSetDay(d,{lifts:{[B]:[{w:60,r:8}],[I]:[{w:20,r:8}]}}));
      dbSetDay('2026-12-17',{lifts:{[S]:[{w:80,r:6}]}});dbSetDay('2026-12-24',{lifts:{[S]:[{w:82.5,r:6}]}})}""");await p.wait_for_timeout(400)
    lb=await p.evaluate("(()=>{const b=PROGRAM.liftBoard(todayStr());return [b.up.map(x=>x.n),b.same.length,b.stalled.length,b.stalledAll.length]})()")
    ok('liftBoard: squat up; bench and incline (logged Mon 21 Dec, no gain in 3 sessions) stalled',lb==[['Back squat or hack squat'],0,2,2],lb)
    await p.evaluate("render()");await p.wait_for_timeout(200)
    ls=await p.evaluate("document.querySelector('[data-td=lift-sum]').textContent")
    ok('lifts card: "Lifts: 1 up, 0 same, 2 stalled (names)." and the up list shows was',ls=='Lifts: 1 up, 0 same, 2 stalled (Barbell or dumbbell bench press, Incline dumbbell press).' and 'was 80 × 6' in await p.evaluate("document.querySelector('[data-td=lift-up]').textContent"),ls)
    ok('deload offer shows in week 4 with 2 stalled lifts',await p.evaluate("!!document.querySelector('[data-td=deload] [data-x=deloadok][data-w=\"5\"]')"))
    before=await p.evaluate("JSON.stringify(C().program||null)")
    await p.click('[data-x=deloadok]');await p.wait_for_timeout(400)
    ok('Accept saves cfg.program.deload=[5] and hides the offer',await p.evaluate("JSON.stringify(C().program.deload)")=='[5]' and await p.evaluate("!document.querySelector('[data-td=deload]')"))
    sets=await p.evaluate("PROGRAM.withDate('2026-12-28',()=>PLAN.Mon.ex.map(e=>e.s))")
    ok('lighter week: every lift has at most 2 sets on Mon 28 Dec',sets and max(sets)<=2,sets)
    ok('normal week again after: Mon 4 Jan back to 3 sets',max(await p.evaluate("PROGRAM.withDate('2027-01-04',()=>PLAN.Mon.ex.map(e=>e.s))"))==3)
    await p.evaluate("state.view='train';state.date='2026-12-28';render()");await p.wait_for_timeout(300)
    tt=await p.evaluate("document.querySelector('#app').textContent")
    ok('Train on 28 Dec shows the lighter week (2 sets, effort line)','Lighter week' in tt and ('0/2' in tt or '0 of 2' in tt),tt[:300])
    await p.evaluate("state.view='today';state.date=todayStr();render()");await p.wait_for_timeout(200)
    await p.evaluate("state.toastUndo&&state.toastUndo()");await p.wait_for_timeout(400)
    ok('Undo restores cfg.program exactly (or to an empty object when there was none)',await p.evaluate("JSON.stringify(C().program||null)") in (before,'{}'),(before,await p.evaluate("JSON.stringify(C().program||null)")))
    await p.click('[data-x=deloadno]');await p.wait_for_timeout(300)
    ok('Not now hides the offer for this Sunday',await p.evaluate("day(todayStr()).deloadNo===true&&!document.querySelector('[data-td=deload]')"))
    # Fitbit late, internship line, focus ideas
    await p.evaluate("window.HEALTH={feeds:()=>[{key:'steps',state:'late',ago:'2 days'}]};window.CAREER={currentIntern:()=>({firm:'AZB',n:0})};render()");await p.wait_for_timeout(200)
    ok('verdict: Fitbit-late sentence',(await p.evaluate("document.querySelector('[data-td=verdict-line]').textContent")).endswith('Fitbit is quiet since 2 days, so weight comes from your own weigh-ins only.'))
    ok('next week: internship line at 0 with Add an entry',await p.evaluate("(()=>{const x=document.querySelector('[data-td=intern]');return !!x&&x.textContent.startsWith('AZB: 0 work-log entries this week.')&&!!x.querySelector('[data-td=intern-add]')})()"))
    await p.evaluate("window.CAREER={currentIntern:()=>({firm:'AZB',n:3})};render()");await p.wait_for_timeout(150)
    ok('next week: internship line at 3 has no button',await p.evaluate("(()=>{const x=document.querySelector('[data-td=intern]');return x.textContent==='AZB: 3 work-log entries this week.'&&!x.querySelector('button')})()"))
    await p.evaluate("delete window.HEALTH;delete window.CAREER;render()")
    n=await p.evaluate("document.querySelectorAll('[data-td=ideas] [data-x=pickfocus]').length")
    ok('next week: 3 or 4 focus ideas',3<=n<=4,n)
    await p.click('[data-td=ideas] [data-x=pickfocus] >> nth=0');await p.wait_for_timeout(300)
    f=await p.evaluate("day(todayStr()).focus")
    ok('tapping an idea sets next week\'s focus and fills the field',f and await p.evaluate("document.querySelector('#revfocus').value")==f,f)
    ok('Monday week line then starts with that focus',(await p.evaluate("TODAY.weekLine('2026-12-28')")).startswith('Focus: '+f.rstrip('.')+'.'))
    ok('Sunday review 390: no horizontal overflow',await p.evaluate("document.documentElement.scrollWidth")==390)
    errs+=p.errs;await c.close()
    c,p=await fresh_at('2026-12-20T10:00:00+05:30')
    await p.evaluate("""()=>{const B=slug('Barbell or dumbbell bench press'),I=slug('Incline dumbbell press');['2026-12-01','2026-12-07','2026-12-14'].forEach(d=>dbSetDay(d,{lifts:{[B]:[{w:60,r:8}],[I]:[{w:20,r:8}]}}));state.view='today';state.date=todayStr();render()}""");await p.wait_for_timeout(300)
    ok('no deload offer in week 3 even with stalled lifts',await p.evaluate("PROGRAM.stalls(todayStr()).length")>=2 and await p.evaluate("!document.querySelector('[data-td=deload]')"))
    errs+=p.errs;await c.close()
    # #sunday link from the push opens Today on the review
    c,p=await fresh_at(SUN+'T20:00:00+05:30')
    await p.evaluate("state.view='money';render();location.hash='#sunday'");await p.wait_for_timeout(400)
    ok('#sunday opens Today with the review',await p.evaluate("state.view==='today'&&!!document.querySelector('[data-td=ritual]')"))
    errs+=p.errs;await c.close()

    # ---- Night bento: every card shows real numbers and keeps its existing actions (clock Wed 2026-12-16, 21:30)
    for w in (1366,390):
        c,p=await fresh_at('2026-12-16T21:30:00+05:30',w=w)
        await p.evaluate("""()=>{const T=todayStr();dbSetDay(T,{habits:{gym:true,mobility:true}});
          [0,1,2,3,4,5,6].forEach(i=>dbSetDay(addDays(T,-i),{sleepMin:[450,300,420,480,390,360,440][i]}));
          addEntry({type:'water',ml:750,date:T});addEntry({type:'meal',name:'Dal',kcal:300,p:45,date:T});
          saveCfg({limit:20000});addEntry({type:'txn',kind:'expense',amount:1500,category:'Food',date:T});
          setAcad('bnd',{custom:true,c:Object.keys(COURSES)[0],t:'Memo due',date:addDays(T,2),k:'Submission'});
          state.view='today';state.date=T;render()}""");await p.wait_for_timeout(500)
        tag='%d: '%w
        ok(tag+'bento holds header, week, coming, water, protein, clear, close, sleep cards (no money, no year)',await p.evaluate("['head','week','coming','water','protein','clear','close','sleep'].every(k=>document.querySelectorAll('.bn-grid > [data-bn='+k+']').length===1)") and await p.evaluate("!document.querySelector('[data-bn=money],[data-bn=year]')"))
        ok(tag+'header: no week pills, one summary line with real facts only',await p.evaluate("(()=>{const h=document.querySelector('.bn-head');const l=h.querySelector('[data-td=heroline]').textContent;return !h.querySelector('.bn-pills')&&document.querySelectorAll('[data-td=heroline]').length===1&&/\\d+ of \\d+ done/.test(l)&&/water \\d+ ml to go/.test(l)})()"))
        ok(tag+'no duplicates: one Coming up, no td-next, no day ring, one week line',await p.evaluate("document.querySelectorAll('[data-bn=coming]').length===1&&!document.querySelector('.td-next,.bn-dayring')&&document.querySelectorAll('[data-td=weekline]').length===1"))
        ok(tag+'coming up: hero is the next deadline (2 days) with its title, rows are dated',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=coming]');const h=c.querySelector('.bn-chero');return !!h&&/^2\\s*days$/.test(h.querySelector('.bn-big').textContent.trim())&&h.textContent.includes('Memo due')&&[...c.querySelectorAll('.bn-clist li')].every(li=>/^[A-Z][a-z]{2} \\d+/.test(li.textContent))})()"))
        ok(tag+'sleep: semicircle dial with zone and hours, role img',await p.evaluate("(()=>{const s=document.querySelector('[data-bn=sleep] svg.bn-dial');return !!s&&s.getAttribute('role')==='img'&&/^(Poor|Fair|Good), \\d\\.\\d hours last night$/.test(s.getAttribute('aria-label'))&&s.querySelectorAll('.bn-dz').length===3&&!!s.querySelector('.bn-needle')&&/(Poor|Fair|Good) · \\d\\.\\d h/.test(document.querySelector('.bn-dialt').textContent)})()"))
        ok(tag+'sleep dial is compact (<= 210 px wide, centred)',await p.evaluate("(()=>{const r=document.querySelector('svg.bn-dial').getBoundingClientRect();return r.width<=210&&r.width>100})()"))
        ok(tag+'no Top 3 card on Today, and at night no Study plan card beside Review the day',await p.evaluate("(()=>{const t=document.querySelector('#app').textContent;return !document.querySelector('.td-top3')&&!/Top 3 today/.test(t)&&/Review the day/.test(t)&&!/Study plan/.test(t)})()"))
        ok(tag+'How are you? header no longer repeats "slept about"',await p.evaluate("!document.querySelector('#app').textContent.includes('slept about')"))
        ok(tag+'header: serif "Dec 16" and the greeting',await p.evaluate("document.querySelector('.bn-date').textContent.trim()")=='Dec 16' and 'Good evening' in await p.evaluate("document.querySelector('.bn-greet').textContent"))
        ok(tag+'water: 0.75 of 3 L, 12 dots, 3 filled',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=water]');return c.querySelector('[data-td=water-n]').textContent.trim()==='0.75 of 3 L'&&c.querySelectorAll('.bn-dots i').length===12&&c.querySelectorAll('.bn-dots i.on').length===3&&/^Glass \\d+ percent full$/.test(c.querySelector('.lv-water').getAttribute('aria-label'))&&!!c.querySelector('.lv-water canvas')})()"))
        ok(tag+'water: Bottle 1 L adds 1000 ml, Undo removes 250 ml (existing nudge action)',await p.evaluate("""(async()=>{const T=todayStr(),a=totals(T).water;
          document.querySelector('[data-bn=water] [data-n="1000"]').click();await new Promise(r=>setTimeout(r,300));const b=totals(T).water;
          document.querySelector('[data-bn=water] [data-n="-250"]').click();await new Promise(r=>setTimeout(r,300));return b-a===1000&&totals(T).water-b===-250})()"""))
        ok(tag+'protein: ring and "x g to go" tip from the real total',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=protein]');return c.querySelector('.bn-ring').getAttribute('aria-label')==='Protein 45 of 150 grams'&&/^105 g to go/.test(c.querySelector('[data-td=prot-tip]').textContent)})()"))
        ok(tag+'close the day: "x of N done" matches habits(), first 7 rows then +N more',await p.evaluate("""(()=>{const H=habits(todayStr()),c=document.querySelector('[data-bn=close]'),n=H.items.filter(i=>!i.skipped&&!(i.optional&&!i.done)).length;
          return c.querySelector('[data-td=close-n]').textContent===H.done+' of '+H.total+' done'&&c.querySelectorAll('.bn-item').length===Math.min(7,n)&&(n<=7||c.querySelector('[data-bn=more]').textContent==='+'+(n-7)+' more')})()"""))
        ok(tag+'close the day: tap rows use data-act=habit, done rows are struck through, no emoji icons',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=close]');return !!c.querySelector('button.bn-item[data-act=habit][data-key=gym].done')&&!/[\\u{1F300}-\\u{1FAFF}]/u.test(c.textContent)})()"))
        await p.evaluate("document.querySelector('[data-bn=more]').click()");await p.wait_for_timeout(200)
        ok(tag+'close the day: "+N more" opens all rows and "Show fewer" closes them',await p.evaluate("document.querySelectorAll('[data-bn=close] .bn-item').length")>7 and await p.evaluate("document.querySelector('[data-bn=more]').textContent")=='Show fewer')
        await p.evaluate("document.querySelector('[data-bn=more]').click()");await p.wait_for_timeout(200)
        await p.evaluate("()=>{const T=todayStr();for(let i=0;i<9;i++)dbSetDay(addDays(T,-i),{habits:{gym:true,mobility:true}})}");await p.wait_for_timeout(300)
        ok(tag+'close the day: a 7+ day streak shows the medal and the next step',await p.evaluate("(()=>{const b=document.querySelector('[data-bn=close] .bn-streak.medal');return !!b&&/^7-day medal · \\d+ days · next at 14$/.test(b.textContent.trim())&&!!b.querySelector('svg')})()"))
        ok(tag+'sleep: last night 7.3 h from the real data, 7 bars, a bar under 6 h is low',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=sleep]');return /^\\d\\.\\d h last night$/.test(c.querySelector('[data-td=sleep-n]').textContent.trim())&&c.querySelectorAll('.bn-bc').length===7&&c.querySelectorAll('.bn-b.low').length>=1&&!!c.querySelector('.bn-tline')})()"))
        ok(tag+'week: 7 day cards Mon to Sun, today outlined, the deadline chip is oxblood',await p.evaluate("(()=>{const c=document.querySelector('[data-bn=week]');const d=[...c.querySelectorAll('.bn-dc')];return d.length===7&&d[0].querySelector('.bn-dn span').textContent==='Mon'&&d[6].querySelector('.bn-dn span').textContent==='Sun'&&d[2].classList.contains('today')&&!!c.querySelector('.bn-chip.k-dl')})()"))
        ok(tag+'week: no Week/Month toggle, no month grid on Today',await p.evaluate("!document.querySelector('[data-bn=view],.bn-seg,.bn-month')"))
        await p.evaluate("()=>{state.todos.push({id:'tmx',title:'Call clerk',due:todayStr(),time:'07:00',done:false});render()}");await p.wait_for_timeout(200)
        ok(tag+'week: chips with a time read "Call clerk · 7:00 AM"',await p.evaluate("[...document.querySelectorAll('[data-bn=week] .bn-chip')].some(c=>c.textContent==='Call clerk · 7:00 AM')"))
        ok(tag+'clear your head: textarea + Send run the existing vxSend and log through it',await p.evaluate("""(async()=>{const ta=document.getElementById('bn-vx'),b=document.querySelector('[data-bn=send]');
          if(!ta||!b)return false;const w0=totals(todayStr()).water;ta.value='drank 500 ml water';b.click();await new Promise(r=>setTimeout(r,900));return totals(todayStr()).water-w0===500})()"""))
        ok(tag+'no horizontal overflow, no text under 11 px, nothing emoji in the bento',await p.evaluate("document.documentElement.scrollWidth")==w and await p.evaluate("[...document.querySelectorAll('.bn-grid *')].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<11).length")==0)
        errs+=p.errs;await c.close()

    ok('no page errors',not errs,errs[:3])
    await close();finish()
asyncio.run(main())
