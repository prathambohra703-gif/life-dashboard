"""Fitbit sync: private link, iPhone Shortcut POST (real service_health SQL in the stand-in), ring, sleep line, Recovery card, Fitbit-tagged activities."""
import sys,os,asyncio,json,urllib.request,urllib.error,datetime
from zoneinfo import ZoneInfo
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h

OP=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def post(tok,body,raw=None):
    data=raw if raw is not None else json.dumps(body).encode()
    req=urllib.request.Request(MOCK+'/functions/v1/remind?health='+tok,data=data,headers={'Content-Type':'application/json'},method='POST')
    try:
        r=OP.open(req);return r.status,json.loads(r.read())
    except urllib.error.HTTPError as e:
        try: return e.code,json.loads(e.read())
        except Exception: return e.code,None

# The browser clock starts at a pinned time so the suite gives the same result at any hour. FIT_CLOCK=HH:MM (India time) picks the start time, default 15:00.
# The cloud function files days by the calendar date in India (the real clock of the stand-in database); the app's logical day ends at 4 AM.
# So the start time sits on today's real India calendar date: at 01:30 the app's day is still yesterday (the case that used to fail), at 15:00 it is today.
IST=ZoneInfo('Asia/Kolkata')
CLOCK=os.environ.get('FIT_CLOCK','15:00')
CAL=datetime.datetime.now(IST).date()   # the calendar date the cloud function treats as today
FROZEN=datetime.datetime.combine(CAL,datetime.time(*map(int,CLOCK.split(':'))),tzinfo=IST)
LOGICAL=CAL-datetime.timedelta(days=1) if FROZEN.hour<4 else CAL   # the app's day ends at 4 AM

async def fresh_frozen(b):
    """Same as _h.fresh, but the page clock starts at FROZEN before the app loads."""
    c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Kolkata')
    await c.clock.install(time=FROZEN)   # starts at FROZEN and then ticks normally (a fully pinned start time makes later edits tie with earlier ones in sync)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(500)
    return c,p

async def main():
    b=await _h.launch()
    c,p=await fresh_frozen(b)
    ev=p.evaluate
    p.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
    t=await ev("todayStr()");y=await ev("addDays(todayStr(),-1)");d2=await ev("addDays(todayStr(),-2)");d3=await ev("addDays(todayStr(),-3)");d4=await ev("addDays(todayStr(),-5)")
    cal=CAL.isoformat()   # calendar date in India: what the cloud function files "stepsToday" under and treats as "today" for the future check
    fut=await ev("d=>addDays(d,1)",cal);old=await ev("d=>addDays(d,-20)",cal)
    ok('clock: the pinned time gives the expected app day (%s at %s India time)'%(LOGICAL,CLOCK),t==LOGICAL.isoformat(),(t,LOGICAL))

    # ---------- the sheet, before and after connecting
    await ev("sheet(xMenu())")
    ok('menu: has a "Fitbit sync" button',await ev("xMenu().includes('data-x=\"fitfeed\">Fitbit sync</button>')"))
    await p.click('#layer [data-x=fitfeed]');await p.wait_for_timeout(200)
    ok('sheet: says "Connect the cloud first" when not signed in',await ev("/Connect the cloud first/.test(document.querySelector('#layer').innerText)"))
    st=await ev("u=>LD.signIn(u,'pk','fit@example.com','pw')",MOCK)
    ok('cloud: signed in',st['mode'] in ('synced','pending'),st)
    await ev("LD.sync()");await p.wait_for_timeout(500)
    await ev("fitSheet()");await p.wait_for_timeout(300)
    if not await ev("!!LD.get('meta','health-link')"):
        await ev("LD.sync()");await p.wait_for_timeout(800);await ev("fitSheet()");await p.wait_for_timeout(300)
    tok=await ev("(LD.get('meta','health-link')||{}).token||''")
    ok('link: a 24-character base64url token is stored in meta/health-link',len(tok)==24 and all(ch.isalnum() or ch in '-_' for ch in tok),tok)
    url=await ev("(document.querySelector('#fiturl')||{}).value||''")
    ok('sheet: shows the full health link',url==MOCK+'/functions/v1/remind?health='+tok,url)
    txt=await ev("document.querySelector('#layer').innerText")
    ok('sheet: numbered guide has the key wording',all(x in txt for x in ['Partner apps','Send health to dashboard','Find Health Samples','Calculate Statistics','Get Contents of URL','POST','Time of Day','9:30 AM','Run Immediately','Notify When Run']),txt[:200])
    ok('sheet: shows "No sync yet." before the first sync','No sync yet' in txt)
    await ev("window.__cp=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.__cp.push(v)}},configurable:true})")
    await p.click('#fitcopy');await p.wait_for_timeout(200)
    ok('copy: the link is copied and the button says Copied',(await ev("window.__cp"))==[url] and (await ev("document.querySelector('#fitcopy').textContent"))=='Copied')
    await ev("Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('blocked')}},configurable:true});document.execCommand=()=>false")
    await p.wait_for_timeout(2700)
    await p.click('#fitcopy');await p.wait_for_timeout(200)
    ok('copy: when blocked it does not say Copied',(await ev("document.querySelector('#fitcopy').textContent"))=='Copy link')
    await ev("closeSheet()");await ev("LD.sync()");await p.wait_for_timeout(600)

    # ---------- POST: flat shape from the Shortcut, with strings
    code,r=post(tok,{'date':y,'steps':'8,123','sleepHours':'7.5','restHR':'58','activeKcal':'430','weight':'69.8'})
    ok('post flat: 200 with days:1',code==200 and r.get('ok') and r['days']==1 and r['workouts']==0,(code,r))
    code,r=post(tok,{'date':t,'steps':'4,500','sleepHours':'7.33','restHR':'57 count/min','activeKcal':'210'})
    ok('post flat: today accepted',code==200 and r.get('ok'),(code,r))
    # earlier days for the 7-day average and the heart-rate trend
    for i,(sm,hr) in enumerate([(420,60),(400,61),(380,62)]):
        post(tok,{'date':await ev("n=>addDays(todayStr(),-n)",i+2),'sleepMin':sm,'restHR':hr})
    for n,hr in ((8,66),(9,64)): post(tok,{'date':await ev("n=>addDays(todayStr(),-n)",n),'restHR':hr})
    await ev("LD.sync()");await p.wait_for_timeout(600)
    dy=await ev("d=>{const x=state.days[d]||{};return {steps:x.steps,sleepMin:x.sleepMin,restHR:x.restHR,activeKcal:x.activeKcal,weight:x.weight,fitAt:x.fit&&x.fit.at,keys:x.fit&&x.fit.keys}}",y)
    ok('day fields set from the strings',dy['steps']==8123 and dy['sleepMin']==450 and dy['restHR']==58 and dy['activeKcal']==430 and dy['weight']==69.8,dy)
    ok('day carries fit/at and the keys list',dy['fitAt'] and 'steps' in dy['keys'] and 'weight' in dy['keys'],dy)
    dt=await ev("d=>({s:state.days[d].steps,m:state.days[d].sleepMin})",t)
    ok('today: 4,500 steps and 7.33 h become 440 min',dt==dict(s=4500,m=440),dt)
    am=await ev("LD.get('meta','agent-fitbit')")
    ok('meta/agent-fitbit written',am and am.get('ok') is True and 'Synced' in am.get('summary',''),am)

    # ---------- display: ring, sleep line, Recovery card
    await ev("()=>{state.date=todayStr();state.view='today';render()}");await p.wait_for_timeout(400)
    pill=await ev("(document.querySelector('[data-td=steps]')||{}).innerText||''")
    ok('today: the hero steps pill uses the synced steps (4.5k steps)',pill=='4.5k steps',pill)
    ok('today: no rings any more (sleep lives on Body > Recovery)',await ev("!document.querySelector('[data-td=ring],[data-td=sleepline]')"))
    await ev("()=>{state.date=todayStr();state.view='train';render()}");await p.wait_for_timeout(400)
    rc=(await ev("(document.querySelector('[data-bd=recovery]')||{}).innerText||''")).lower()
    ok('body: Recovery card shows sleep last night, average, resting HR, active energy',all(x in rc for x in ['recovery','7 h 30 m','resting heart rate','57 bpm','active energy','210 kcal','7-day sleep average','bpm on the week before']),rc)
    # Recovery follows the viewed day: a night is filed under the evening it started
    await ev("()=>{dbSetDay('2026-01-10',{sleepMin:354,steps:7247})}");await p.wait_for_timeout(200)
    await ev("()=>{state.date='2026-01-11';state.view='train';render()}");await p.wait_for_timeout(400)
    rc=(await ev("(document.querySelector('[data-bd=recovery]')||{}).innerText||''")).lower()
    ok('body: viewing the morning after shows that night (5 h 54 m)','5 h 54 m' in rc,rc)
    ok('body: past date with no steps shows "Steps" with a dash and Yesterday 7,247',await ev("()=>{const c=document.querySelector('[data-bd=recovery] .fgrid').children;const t=c[0].innerText;return c.length===5&&/^steps\\s*–/i.test(t)&&!/steps today/i.test(t)&&/yesterday 7,247/i.test(t)}"),rc)
    await ev("()=>{state.date='2026-01-10';state.view='train';render()}");await p.wait_for_timeout(400)
    rc=(await ev("(document.querySelector('[data-bd=recovery]')||{}).innerText||''")).lower()
    ok('body: viewing the evening it started shows a dash for sleep last night','5 h 54 m' not in rc and 'sleep last night' in rc,rc)
    ok('body: a past date shows that day\'s own steps (7,247), no "updated" line',await ev("()=>{const t=document.querySelector('[data-bd=recovery] .fgrid').children[0].innerText;return /^steps\\s*7,247/i.test(t)&&!/updated/i.test(t)&&!/steps today/i.test(t)}"),rc)
    await ev("()=>{state.date=todayStr();state.view='train';render()}");await p.wait_for_timeout(400)
    ok('body: today shows "Steps today" 4,500, an updated time and no Yesterday line when yesterday has 8,123',await ev("()=>{const t=document.querySelector('[data-bd=recovery] .fgrid').children[0].innerText;return /^steps today\\s*4,500/i.test(t)&&/updated \\d\\d:\\d\\d/.test(t)&&/yesterday 8,123/i.test(t)}"),rc)
    await ev("()=>{state.date='2026-01-20';state.view='train';render()}");await p.wait_for_timeout(400)
    ok('body: a day with no steps shows a dash, never 0',await ev("()=>{const t=document.querySelector('[data-bd=recovery]');return !t||/^steps\\s*–/i.test(t.querySelector('.fgrid').children[0].innerText)}"),rc)
    await ev("()=>{state.date=todayStr();state.view='train';render()}")

    # ---------- repeat syncs: highest steps, first restHR/activeKcal kept, latest sleep (>=30) wins
    d5=await ev("n=>addDays(todayStr(),-n)",12)
    post(tok,{'date':d5,'steps':3000,'restHR':60,'activeKcal':100,'sleepMin':400});await ev("LD.sync()");await p.wait_for_timeout(500)
    code,r=post(tok,{'date':d5,'steps':9000,'restHR':55,'activeKcal':900,'sleepMin':300});await ev("LD.sync()");await p.wait_for_timeout(500)
    x=await ev("d=>{const x=state.days[d];return [x.steps,x.restHR,x.activeKcal,x.sleepMin]}",d5)
    ok('repeat sync: highest steps wins (9000), first restHR, activeKcal kept; a later, shorter sleep replaces',code==200 and x==[9000,60,100,300],(code,x))
    d6=await ev("n=>addDays(todayStr(),-n)",13)
    post(tok,{'date':d6,'steps':5000});await ev("LD.sync()");await p.wait_for_timeout(500)
    post(tok,{'date':d6,'steps':4000});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('repeat sync: a lower steps count does not reduce it',await ev("d=>state.days[d].steps",d6)==5000)
    post(tok,{'date':d5,'sleepMin':450});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('repeat sync: a longer sleep replaces',await ev("d=>state.days[d].sleepMin",d5)==450)
    code,r=post(tok,{'date':d5,'sleepMin':0});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('repeat sync: sleep 0 (run before he wakes) does not overwrite',code==200 and await ev("d=>state.days[d].sleepMin",d5)==450,(code,r))
    post(tok,{'date':d5,'sleepMin':29});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('repeat sync: sleep under 30 does not overwrite',await ev("d=>state.days[d].sleepMin",d5)==450)
    post(tok,{'date':d5,'sleepMin':30});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('repeat sync: sleep of exactly 30 replaces',await ev("d=>state.days[d].sleepMin",d5)==30)

    # ---------- live steps today: stepsToday raises today's count, a lower value never reduces it, yesterday's rolling number is ignored
    ys=await ev("d=>state.days[d].steps",y)
    code,r=post(tok,{'date':y,'steps':99999,'sleepMin':350,'stepsToday':3000})
    ok('stepsToday: accepted and files two days (yesterday sleep, today steps)',code==200 and r['days']==2,(code,r))
    code,r=post(tok,{'date':y,'steps':99999,'stepsToday':'5,200'});await ev("LD.sync()");await p.wait_for_timeout(600)
    x=await ev("d=>[state.days[d].steps,state.days[y0].steps]".replace('y0',"'"+y+"'"),cal)
    ok('stepsToday: 3000 then 5200 leaves today at 5200, yesterday steps untouched by the rolling 24 h number',code==200 and x==[5200,ys],(code,x,ys))
    post(tok,{'date':y,'stepsToday':4000});await ev("LD.sync()");await p.wait_for_timeout(600)
    ok('stepsToday: a lower later value (4000) does not reduce today',await ev("d=>state.days[d].steps",cal)==5200)

    # ---------- his own weight is not replaced; a device weight is
    await ev("d=>{dbSetDay(d,{weight:71.2})}",d4);await p.wait_for_timeout(200);await ev("LD.sync()");await p.wait_for_timeout(500)
    code,r=post(tok,{'date':d4,'weight':'69.0','steps':'1,000'})
    ok('weight: post still succeeds (steps written)',code==200 and r['days']==1,(code,r))
    await ev("LD.sync()");await p.wait_for_timeout(600)
    w=await ev("d=>({w:state.days[d].weight,s:state.days[d].steps})",d4)
    ok('weight: the one he typed is kept, steps from the device win',w['w']==71.2 and w['s']==1000,w)
    post(tok,{'date':y,'weight':'69.4'});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('weight: a previous device weight is updated',(await ev("d=>state.days[d].weight",y))==69.4)
    # The stand-in database stamps its own writes with the real clock, so his edit must be stamped with the real clock too ("he edited after the last device write").
    # Everything else keeps the pinned page clock: only this one edit borrows real time, then Date.now goes back.
    skew=int(datetime.datetime.now().timestamp()*1000)-await ev("Date.now()")
    await ev("k=>{window.__dn=Date.now;Date.now=()=>window.__dn()+k}",skew)
    await ev("d=>{dbSetDay(d,{weight:70.1})}",y)
    await ev("()=>{Date.now=window.__dn}")
    await p.wait_for_timeout(200);await ev("LD.sync()");await p.wait_for_timeout(500)
    post(tok,{'date':y,'weight':'68.0'});await ev("LD.sync()");await p.wait_for_timeout(500)
    ok('weight: a device weight he later edited is kept',(await ev("d=>state.days[d].weight",y))==70.1)

    # ---------- rules
    code,r=post(tok,{'date':fut,'steps':5000})
    ok('future date rejected',code==400 and r.get('ok') is False,(code,r))
    code,r=post(tok,{'date':old,'steps':5000})
    ok('date older than 14 days rejected',code==400,(code,r))
    code,r=post(tok,{'date':d3,'steps':'999999','restHR':'10','sleepMin':'9999999'})
    ok('out-of-range numbers rejected',code==400,(code,r))
    code,r=post('x'*24,{'date':y,'steps':5})
    ok('bad token: 404',code==404,(code,r))
    code,r=post('short',{'date':y,'steps':5})
    ok('malformed token: 404',code==404)
    code,_=post(tok,None,raw=b'not json')
    ok('non-JSON body: 400',code==400)

    # ---------- workouts
    wk={'days':[{'date':y,'steps':8200}],'workouts':[{'type':'Running','start':y+'T07:10:00+05:30','min':'32','km':'5.2','kcal':'300'},{'type':'Functional Strength Training','start':y+'T18:00:00+05:30','min':45}]}
    code,r=post(tok,wk)
    ok('workouts: 2 accepted',code==200 and r['workouts']==2,(code,r))
    code,r=post(tok,wk)
    ok('workouts: re-post adds none',code==200 and r['workouts']==0,(code,r))
    await ev("LD.sync()");await p.wait_for_timeout(700)
    acts=await ev("d=>state.entries.filter(e=>e.type==='activity'&&e.date===d).map(e=>({n:e.name,m:e.min,k:e.km,kc:e.kcal,s:e.src,id:e.id}))",y)
    ok('workouts: one Run and one Home workout, tagged fitbit',sorted(a['n'] for a in acts)==['Home workout','Run'] and all(a['s']=='fitbit' for a in acts) and all(a['id'].startswith('fit-'+y+'-') for a in acts),acts)
    await ev("d=>{state.date=d;state.view='train';render()}",y);await p.wait_for_timeout(400)
    card=await ev("(document.querySelector('[data-act-card]')||{}).innerText||''")
    ok('train: Run shows with a Fitbit tag, Edit and Undo',await ev("document.querySelectorAll('[data-act-card] [data-tag=fitbit]').length")==2 and 'Run' in card and await ev("document.querySelectorAll('[data-act-card] [data-act=actedit]').length")==2,card)
    rid=[a['id'] for a in acts if a['n']=='Run'][0]
    await p.click('[data-act-card] [data-act=actedit][data-id="%s"]'%rid);await p.wait_for_timeout(300)
    await p.fill('#layer input[name=min]','40');await p.click('#layer form[data-form=actsave] button[type=submit]');await p.wait_for_timeout(300)
    ok('edit: a Fitbit activity is editable and keeps its tag',await ev("id=>{const e=state.entries.find(x=>x.id===id);return e.min==40&&e.src==='fitbit'}",rid))
    await p.click('[data-act-card] [data-act=actundo][data-id="%s"]'%rid);await p.wait_for_timeout(300)
    await ev("LD.sync()");await p.wait_for_timeout(500)
    code,r=post(tok,wk)
    await ev("LD.sync()");await p.wait_for_timeout(600)
    ok('delete: a removed Fitbit workout is not brought back by the next sync',r['workouts']==0 and await ev("d=>state.entries.filter(e=>e.type==='activity'&&e.date===d&&e.name==='Run').length",y)==0,r)

    # ---------- Agents panel and last-sync line
    await ev("agentSheet()");await p.wait_for_timeout(300)
    row=await ev("(document.querySelector('[data-agent=fitbit]')||{}).innerText||''")
    ok('agents: Fitbit sync row with its description and Worked',all(x in row for x in ['Fitbit sync','Your iPhone sends steps, sleep and heart rate each morning.','Worked']),row)
    await ev("fitSheet()");await p.wait_for_timeout(300)
    ok('sheet: shows the last sync time',await ev("/Last sync: /.test(document.querySelector('#fitlast').innerText)"))

    # ---------- rotate the link
    await p.click('#layer [data-x=fitreset]');await p.wait_for_timeout(300)
    tok2=await ev("LD.get('meta','health-link').token")
    ok('rotate: a new token is made',tok2 and tok2!=tok)
    await ev("LD.sync()");await p.wait_for_timeout(600)
    code,_=post(tok,{'date':y,'steps':5})
    ok('rotate: the old link now gives 404',code==404,code)
    code,_=post(tok2,{'date':y,'steps':8200})
    ok('rotate: the new link works',code==200,code)
    ok('no page errors',not p.errs,p.errs)
    await c.close();await b.close();await _h.close()
    finish()
asyncio.run(main())
