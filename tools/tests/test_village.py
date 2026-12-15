"""My village: Today card, island view, one character per agent record, statuses, sheet, empty state, layout, reduced motion."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS_DIR','/tmp/ld-shots')+'/'
os.makedirs(SHOTS,exist_ok=True)
NOW='2026-11-30T10:00:00+05:30'

async def fresh_at(b,iso=NOW,w=390,h=844,**kw):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',**kw)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    return c,p
def agent(key,hours_ago=3,ok=True,summary='Synced 2 days',detail='',items=None):
    d={'at':'@@'+str(hours_ago),'ok':ok,'summary':summary}
    if detail:d['detail']=detail
    if items:d['items']=items
    return "LD.write('meta','agent-"+key+"',"+json.dumps(d).replace('"@@'+str(hours_ago)+'"','Date.now()-'+str(hours_ago)+'*36e5')+")"

async def seed9(p):
    js=[agent('fitbit',3),agent('paper',5),agent('lawfeed',2,ok=False,summary='Could not sign in',detail='Sign-in was refused twice.\nTry again tomorrow.',items=[{'title':'Sign-in','why':'refused'}]),
        agent('cfa',100),agent('outlook',130,summary='Read 4 mails'),agent('health',1),agent('night',10),agent('sunday',20),agent('nova-sync',4,summary='Checked 3 things')]
    await p.evaluate("()=>{"+';'.join(js)+"}");await p.wait_for_timeout(600)


CHROME='Claude in Chrome not connected'
async def seed_v2(p,night=True):
    js=[agent('fitbit',3),agent('lawfeed',2,ok=False,summary='Law scout failed: '+CHROME),agent('outlook',1,ok=False,summary='Outlook not reachable: '+CHROME),
        agent('cfa',300,summary='Plan sent'),agent('paper',4),agent('nova-sync',2,ok=False,summary='Something odd happened')]
    if night:js.append("LD.write('meta','night-2026-11-30',{at:Date.now()-36e5,status:'running',summary:''})")
    await p.evaluate("()=>{"+';'.join(js)+"}");await p.wait_for_timeout(600)

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    ok('card present with empty line when no records',await ev("(document.querySelector('#villagecard [data-vl-sum]')||{}).textContent")=='No agents have reported yet')
    await p.click('#villagecard [data-vl=open]');await p.wait_for_timeout(300)
    ok('empty state shown, no characters',await ev("!!document.querySelector('#layer [data-vl-empty]')&&!document.querySelector('#layer .vl-ch')"))
    await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(200)
    await seed9(p)
    # worked 5 (fitbit, paper, health, night, sunday? 20h ok), nova ok; bad lawfeed; quiet cfa(100h<240 ok), outlook 130h quiet
    txt=await ev("document.querySelector('#villagecard [data-vl-sum]').textContent")
    ok('card names the agent that needs me',txt=='Law feed needs you',txt)
    await p.screenshot(path=SHOTS+'village-today-card.png')
    await p.click('#villagecard [data-vl=open]');await p.wait_for_timeout(400)
    ok('village opens with scene',await ev("!!document.querySelector('#layer .vl svg.vl-art')"))
    ok('one character per agent',await ev("document.querySelectorAll('#layer .vl-ch').length")==9)
    ok('one list row per agent',await ev("document.querySelectorAll('#layer .vl-row').length")==9)
    ok('failed agent says had a problem',await ev("(()=>{const r=document.querySelector('#layer .vl-row[data-k=lawfeed] .vl-pill');return r&&r.textContent==='Had a problem'&&document.querySelector('#layer .vl-ch[data-k=lawfeed]').classList.contains('bad')})()"))
    ok('old agent says quiet',await ev("document.querySelector('#layer .vl-row[data-k=outlook] .vl-pill').textContent")=='Quiet for a long time')
    ok('weekly agent not quiet at 100 h',await ev("document.querySelector('#layer .vl-row[data-k=cfa] .vl-pill').textContent")=='Worked')
    ok('plain names and unknown title-cased',await ev("(()=>{const n=k=>document.querySelector('#layer .vl-row[data-k='+k+'] b').textContent;return n('paper')==='Morning paper'&&n('lawfeed')==='Law feed'&&n('nova-sync')==='Nova Sync'&&n('night')==='Night shift'})()"))
    ok('time text',await ev("document.querySelector('#layer .vl-row[data-k=fitbit] .w').textContent")=='Last ran 3 h ago')
    ok('names are real html text',await ev("[...document.querySelectorAll('#layer .vl-ch .vl-nm')].every(e=>e.textContent.length>2)&&getComputedStyle(document.querySelector('#layer .vl-nm')).fontSize==='11px'"))
    ok('no horizontal scroll at 390',await ev("document.documentElement.scrollWidth<=window.innerWidth&&document.querySelector('#layer .card').scrollWidth<=document.querySelector('#layer .card').clientWidth"))
    ok('characters are 44px targets',await ev("[...document.querySelectorAll('#layer .vl-ch')].every(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.width>=44})"))
    ok('characters do not overlap each other',await ev("(()=>{const a=[...document.querySelectorAll('#layer .vl-ch')].map(e=>e.getBoundingClientRect());for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const x=a[i],y=a[j];if(x.left<y.right-4&&y.left<x.right-4&&x.top<y.bottom-4&&y.top<x.bottom-4)return false}return true})()"))
    ok('animated by default',await ev("getComputedStyle(document.querySelector('#layer .vl-body')).animationName")!='none')
    await p.screenshot(path=SHOTS+'village-390-dark.png')
    await ev("document.querySelector('#layer .vl').scrollIntoView()");await p.wait_for_timeout(200)
    await p.screenshot(path=SHOTS+'village-390-dark-scene.png')
    # tap opens sheet
    await p.click('#layer .vl-ch[data-k=lawfeed]');await p.wait_for_timeout(300)
    ok('sheet shows summary and detail',await ev("(()=>{const l=document.querySelector('#layer');return /Law feed/.test(l.textContent)&&/Had a problem/.test(l.textContent)&&l.querySelector('[data-vl-sheet-sum]').textContent==='Could not sign in'&&/Sign-in was refused twice/.test(l.querySelector('[data-vl-sheet-detail]').textContent)&&/refused/.test(l.querySelector('.vl-items').textContent)})()"))
    await p.screenshot(path=SHOTS+'village-sheet.png')
    await p.click('#layer [data-vl=open]');await p.wait_for_timeout(300)
    ok('back to village works',await ev("document.querySelectorAll('#layer .vl-ch').length")==9)
    await p.click('#layer .vl-row[data-k=fitbit]');await p.wait_for_timeout(300)
    ok('list row opens sheet too',await ev("/Synced 2 days/.test(document.querySelector('#layer').textContent)"))
    await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(200)
    # times of day tint
    for iso,tone in [('2026-11-30T10:00:00+05:30','day'),('2026-11-30T18:00:00+05:30','dusk'),('2026-11-30T23:00:00+05:30','night')]:
        c2,p2=await fresh_at(b,iso);await seed9(p2)
        await p2.evaluate("VILLAGE.open()");await p2.wait_for_timeout(300)
        ok('tone '+tone,await p2.evaluate("document.querySelector('#layer .vl').dataset.tone")==tone)
        await p2.screenshot(path=SHOTS+'village-390-'+tone+'.png');await c2.close()
    ok('no page errors',not p.errs,p.errs);await c.close()
    # desktop
    c,p=await fresh_at(b,w=1280,h=900);await seed9(p)
    await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(300)
    await p.screenshot(path=SHOTS+'village-1280-dark.png')
    await c.close()
    # ---- v2: motion, fixes, lantern, card line ----
    c,p=await fresh_at(b);ev=p.evaluate;await seed_v2(p)
    txt=await ev("document.querySelector('#villagecard [data-vl-sum]').textContent")
    ok('card names bad agents in plain words',txt=='Law feed, Outlook and Nova Sync need you',txt)
    await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(400)
    ok('ok characters walk (animation + distance)',await ev("(()=>{const e=document.querySelector('#layer .vl-ch[data-k=fitbit] .vl-walk');if(!e)return false;const s=getComputedStyle(e);return s.animationName==='vl-walk'&&parseFloat(s.animationDuration)>=12&&e.style.getPropertyValue('--d').endsWith('cqw')})()"))
    ok('walkers differ in speed or phase',await ev("(()=>{const a=[...document.querySelectorAll('#layer .vl-walk')].map(e=>e.style.cssText);return a.length>=2&&new Set(a).size===a.length})()"))
    ok('walking changes position over time',await ev("new Promise(r=>{const e=document.querySelector('#layer .vl-ch[data-k=fitbit] .vl-walk');const a=e.getBoundingClientRect().left;setTimeout(()=>r(Math.abs(e.getBoundingClientRect().left-a)>0.3),2500)})"))
    ok('bad stays put, shows flag',await ev("(()=>{const b=document.querySelector('#layer .vl-ch[data-k=outlook]');return !b.querySelector('.vl-walk')&&!!b.querySelector('.vl-flag')&&getComputedStyle(b.querySelector('.vl-flag')).animationName==='vl-flag'})()"))
    ok('quiet shows z, rest/ok do not',await ev("(()=>{const q=document.querySelector('#layer .vl-ch[data-k=cfa]');return !!q.querySelector('.vl-z')&&getComputedStyle(q.querySelector('.vl-z')).animationName==='vl-z'&&!document.querySelector('#layer .vl-ch[data-k=fitbit] .vl-z')})()"))
    ok('lantern only on night shift, flickering',await ev("(()=>{const n=document.querySelector('#layer .vl-ch[data-k=night]');return !!n&&!!n.querySelector('.vl-flick')&&getComputedStyle(n.querySelector('.vl-flick')).animationName==='vl-flick'&&document.querySelectorAll('#layer .vl-flick').length>0&&!document.querySelector('#layer .vl-ch[data-k=fitbit] .vl-flick')})()"))
    ok('night shift appears with no agent-night record',await ev("!!LD.list('meta').length&&!LD.get('meta','agent-night')&&!!document.querySelector('#layer .vl-row[data-k=night]')"))
    await p.screenshot(path=SHOTS+'village-v2-night-or-day.png')
    await p.click('#layer .vl-ch[data-k=night]');await p.wait_for_timeout(300)
    ok('night sheet says Working right now',await ev("(document.querySelector('#layer [data-vl-working]')||{}).textContent")=='Working right now')
    await p.click('#layer [data-vl=open]');await p.wait_for_timeout(300)
    await p.click('#layer .vl-ch[data-k=lawfeed]');await p.wait_for_timeout(300)
    ok('chrome failure gets the chrome fix',await ev("(document.querySelector('#layer [data-vl-fix]')||{}).textContent")=='What to do: On your Mac, open Chrome and turn on the Claude in Chrome extension, then leave the Mac awake.')
    await p.click('#layer [data-vl=open]');await p.wait_for_timeout(300)
    await p.click('#layer .vl-ch[data-k=nova-sync]');await p.wait_for_timeout(300)
    ok('unknown failure says ask Claude',await ev("(document.querySelector('#layer [data-vl-fix]')||{}).textContent")=='What to do: Ask Claude to look at the Nova Sync agent.')
    await p.click('#layer [data-vl=open]');await p.wait_for_timeout(300)
    await p.click('#layer .vl-ch[data-k=cfa]');await p.wait_for_timeout(300)
    ok('quiet fix names the last run',await ev("/^What to do: It has not run since \\w{3} \\d+ \\w{3}\\. Ask Claude to check its schedule\\.$/.test((document.querySelector('#layer [data-vl-fix]')||{}).textContent)"))
    await p.click('#layer [data-vl=open]');await p.wait_for_timeout(300)
    await p.click('#layer .vl-ch[data-k=fitbit]');await p.wait_for_timeout(300)
    ok('ok agent sheet has no What to do',not await ev("!!document.querySelector('#layer [data-vl-fix]')"))
    ok('v2 no page errors',not p.errs,p.errs);await c.close()
    # a finished night does not light the lantern
    c,p=await fresh_at(b);await seed_v2(p,night=False)
    await p.evaluate("LD.write('meta','night-2026-11-30',{at:Date.now(),status:'done',summary:'ok'})");await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(300)
    ok('done night: no lantern, no night character',await p.evaluate("!document.querySelector('#layer .vl-flick')&&!document.querySelector('#layer .vl-ch[data-k=night]')"))
    await c.close()
    # day and night tones with seed, screenshots
    for iso,tn in [('2026-11-30T10:00:00+05:30','day'),('2026-11-30T23:00:00+05:30','night')]:
        c,p=await fresh_at(b,iso);await seed_v2(p)
        await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(500)
        await p.evaluate("document.querySelector('#layer .vl').scrollIntoView()");await p.wait_for_timeout(200)
        await p.screenshot(path=SHOTS+'village-v2-'+tn+'.png');await c.close()
    # reduced motion
    c,p=await fresh_at(b,reduced_motion='reduce');await seed9(p)
    await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(300)
    await p.evaluate("LD.write('meta','night-2026-11-30',{at:Date.now(),status:'running'});LD.write('meta','agent-cfa',{at:Date.now()-300*36e5,ok:true,summary:'x'});LD.write('meta','agent-fitbit',{at:Date.now(),ok:true,summary:'y'})");await p.evaluate("VILLAGE.open()");await p.wait_for_timeout(300)
    ok('reduced motion stops walking, z and lantern flicker',await p.evaluate("['.vl-walk','.vl-z','.vl-flick','.vl-flag','.vl-leg'].every(s=>{const l=[...document.querySelectorAll('#layer '+s)];return l.every(e=>getComputedStyle(e).animationName==='none')})&&!!document.querySelector('#layer .vl-z')&&!!document.querySelector('#layer .vl-flick')&&!!document.querySelector('#layer .vl-walk')"))
    ok('reduced motion stops animation',await p.evaluate("['.vl-body','.vl-cloud','.vl-wave','.vl-tree','.vl-smoke'].every(s=>{const e=document.querySelector('#layer '+s);return !e||getComputedStyle(e).animationName==='none'})"))
    await c.close()
    await b.close();await _h.close();finish()
asyncio.run(main())
