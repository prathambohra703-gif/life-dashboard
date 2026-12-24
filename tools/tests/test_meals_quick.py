"""MEALS: one-tap usual/recent chips in the Log sheet, and "Save for later" when Max is down."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS','')

async def fresh_at(b,iso='2026-11-12T10:00:00+05:30'):
    c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(500)
    return c,p

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b)
    ev=p.evaluate
    await ev("s=>LD.importPayload(s)",seed);await p.wait_for_timeout(600)
    mock('/__max',{'busy':False,'off':False})
    await ev("()=>{state.view='fuel';state.date=todayStr();state.entries=state.entries.filter(e=>e.type!=='meal'&&e.type!=='mealq');saveCfg({mealTpl:[{id:'tA',name:'Usual breakfast',items:[{name:'Oats',portion:'1 bowl',kcal:300,p:12,c:50,f:6},{name:'Milk',portion:'1 glass',kcal:150,p:8,c:12,f:8}]},{id:'tB',name:'Protein shake',items:[{name:'Whey',portion:'1 scoop',kcal:120,p:24,c:3,f:1}]}]});render()}");await p.wait_for_timeout(300)
    d=await ev("()=>state.date")
    # ---- no history yet: usual chips only
    await p.click('#fab');await p.wait_for_timeout(300)
    ok('log sheet: Usual meals row sits above the Quick add grid',await ev("()=>{const c=document.querySelector('#layer [data-qchips]'),g=document.querySelector('#layer .qgrid');return !!c&&!!g&&(c.compareDocumentPosition(g)&4)>0&&/usual meals/i.test(c.innerText)}"))
    ok('log sheet: one chip per usual meal, at least 44 px, no Recent row yet',await ev("()=>{const b=[...document.querySelectorAll('#layer [data-act=qchipt]')];return b.length===2&&b.every(x=>x.getBoundingClientRect().height>=43.5)&&!/Recent/.test(document.querySelector('#layer [data-qchips]').innerText)}"))
    # most used first
    await ev("()=>{closeSheet();const t=(C().mealTpl||[]).find(x=>x.id==='tB');for(let i=0;i<2;i++)addEntry({type:'meal',name:t.name,portion:'1 scoop',kcal:120,p:24,c:3,f:1,tpl:'tB',date:addDays(todayStr(),-1-i)})}")
    await p.click('#fab');await p.wait_for_timeout(300)
    ok('log sheet: most-used usual meal comes first',await ev("()=>document.querySelector('#layer [data-act=qchipt]').dataset.id")=='tB')
    await ev("()=>closeSheet()")
    # ---- one tap logs ONE combined entry with Undo
    n0=await ev("d=>entriesOn(d,'meal').length",d)
    await p.click('#fab');await p.wait_for_timeout(250)
    await p.click('#layer [data-act=qchipt][data-id=tA]');await p.wait_for_timeout(350)
    ok('one tap: sheet closes',await ev("()=>!document.getElementById('layer').innerHTML"))
    e=await ev("d=>entriesOn(d,'meal').filter(x=>x.tpl==='tA')",d)
    ok('one tap: exactly one combined entry (name, joined portion, summed macros, tpl id, today)',len(e)==1 and e[0]['name']=='Usual breakfast' and e[0]['kcal']==450 and e[0]['p']==20 and e[0]['c']==62 and e[0]['f']==14 and 'Oats (1 bowl)' in e[0]['portion'] and 'Milk' in e[0]['portion'] and e[0]['date']==d,e)
    ok('one tap: toast offers Undo',await p.locator('#toast [data-act=toastundo]').count()==1)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('one tap: Undo removes it',await ev("d=>entriesOn(d,'meal').filter(x=>x.tpl==='tA').length",d)==0 and await ev("d=>entriesOn(d,'meal').length",d)==n0)
    # ---- recents: a meal logged twice in 14 days by name
    await ev("()=>{for(let i=1;i<=2;i++)addEntry({type:'meal',name:'Poha',portion:'1 plate',kcal:250,p:6,c:45,f:5,date:addDays(todayStr(),-i)});addEntry({type:'meal',name:'Once only',kcal:100,date:addDays(todayStr(),-1)});addEntry({type:'meal',name:'Old thing',kcal:100,date:addDays(todayStr(),-30)});addEntry({type:'meal',name:'Old thing',kcal:100,date:addDays(todayStr(),-31)})}")
    await p.click('#fab');await p.wait_for_timeout(300)
    ok('recents: Recent row shows meals logged twice in 14 days, not one-offs or old ones, not usual meals',await ev("()=>{const n=[...document.querySelectorAll('#layer [data-act=qchipr] b')].map(x=>x.textContent);return n.length===1&&n[0]==='Poha'}"))
    if SHOTS: await p.screenshot(path=SHOTS+'/meals-logsheet.png')
    await p.click('#layer [data-act=qchipr]');await p.wait_for_timeout(300)
    ok('recents: tap re-logs the same numbers today with Undo',await ev("d=>{const x=entriesOn(d,'meal').find(e=>e.name==='Poha');return !!x&&x.kcal===250&&x.p===6&&x.c===45&&x.f===5&&x.portion==='1 plate'&&!x.tpl}",d) and await p.locator('#toast [data-act=toastundo]').count()==1)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(250)
    ok('recents: Undo removes it',await ev("d=>entriesOn(d,'meal').filter(e=>e.name==='Poha').length",d)==0)
    # ---- pending on Max outage
    await ev("u=>LD.signIn(u,'pk','mealq@example.com','pw')",MOCK)
    await ev("async()=>{state.sampleFn=await claude.use('sample');state.mx=window.bodyMax.fresh();render()}");await p.wait_for_timeout(300)
    t0=await ev("d=>totals(d)",d)
    mock('/__max',{'busy':True})
    await p.fill('#mxtext','100 g roti, 150 g dal, 100 g paneer sabzi');await p.click('form[data-form=mxask] button[type=submit]');await p.wait_for_function("()=>state.mx.msg");await p.wait_for_timeout(150)
    ok('outage: busy shows Save for later and keeps his text',await p.locator('[data-act=mxqsave]').count()==1 and await ev("()=>document.getElementById('mxtext').value")=='100 g roti, 150 g dal, 100 g paneer sabzi')
    await p.click('[data-act=mxqsave]');await p.wait_for_timeout(350)
    q=await ev("()=>state.entries.filter(e=>e.type==='mealq')")
    ok('outage: a pending meal is stored with the text and the date',len(q)==1 and q[0]['text']=='100 g roti, 150 g dal, 100 g paneer sabzi' and q[0]['date']==d,q)
    ok('outage: Meals card shows Waiting for Max with the text, Estimate now and delete',await ev("()=>{const c=document.querySelector('[data-meals]');return /Waiting for Max/.test(c.innerText)&&/100 g roti, 150 g dal, 100 g paneer sabzi/.test(c.innerText)&&!!c.querySelector('[data-act=mxqnow]')&&!!c.querySelector('[data-act=mxqdel]')}"))
    ok('outage: the Max box is cleared and totals() ignore the pending item',await ev("()=>document.getElementById('mxtext').value")=='' and await ev("d=>totals(d)",d)==t0 and await ev("d=>entriesOn(d,'meal').length",d)==0)
    ok('outage: pending controls are 44 px and no sideways scroll',await ev("()=>[...document.querySelectorAll('[data-mxq] button')].every(b=>b.getBoundingClientRect().height>=43.5)&&document.documentElement.scrollWidth===390"))
    if SHOTS:
        await ev("()=>{document.getElementById('toast').hidden=true;document.querySelector('[data-meals]').scrollIntoView({block:'center'})}");await p.wait_for_timeout(200);await p.screenshot(path=SHOTS+'/meals-pending.png')
    # signed-out / switched-off must NOT offer it
    mock('/__max',{'busy':False,'off':True});await p.fill('#mxtext','roti');await p.click('form[data-form=mxask] button[type=submit]');await p.wait_for_function("()=>state.mx.msg");await p.wait_for_timeout(100)
    ok('outage: switched-off (503) does not offer Save for later',await p.locator('[data-act=mxqsave]').count()==0)
    mock('/__max',{'off':False})
    await ev("()=>{state.mx=window.bodyMax.fresh();render()}")
    ok('outage: the classifier accepts 429, 500, network; refuses 401 and 503',await ev("()=>{const f=window.bodyMax.down;return f({status:429})&&f({status:500})&&f({status:502})&&f(new TypeError('Failed to fetch'))&&!f({status:401})&&!f({status:503})&&!f({status:400})}"))
    # survives reload (local store)
    await p.wait_for_timeout(700)
    await p.reload();await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    ok('reload: the pending meal is still there',await ev("()=>state.entries.filter(e=>e.type==='mealq'&&e.text==='100 g roti, 150 g dal, 100 g paneer sabzi').length")==1)
    # ---- Estimate now: shows a confirm, never logs by itself
    mock('/__max',{'busy':False})
    await ev("async()=>{state.sampleFn=state.sampleFn||await claude.use('sample');state.view='fuel';state.date=todayStr();render()}")
    await p.wait_for_function("()=>{const s=Object.values(state.mxq||{})[0];return s&&(s.items||s.msg)}",timeout=8000);await p.wait_for_timeout(200)
    ok('auto: when Max is reachable it estimates once and shows a confirm, nothing logged yet',await ev("()=>/max says/i.test(document.querySelector('[data-meals]').innerText)&&!!document.querySelector('[data-act=mxqlog]')")and await ev("d=>entriesOn(d,'meal').length",d)==0)
    ok('auto: the prompt carries the saved text',('100 g roti, 150 g dal, 100 g paneer sabzi' in mock_last()))
    await p.click('[data-act=mxqlog]');await p.wait_for_timeout(350)
    ok('confirm: one tap logs the estimate on the pending date and removes the pending item',await ev("d=>entriesOn(d,'meal').length",d)==3 and await ev("()=>state.entries.filter(e=>e.type==='mealq').length")==0)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('confirm: Undo removes the meals and brings the waiting item back',await ev("d=>entriesOn(d,'meal').length",d)==0 and await ev("()=>state.entries.filter(e=>e.type==='mealq').length")==1)
    # Estimate now button (manual) + delete with undo
    await ev("()=>{state.mxq={};render()}");await p.wait_for_timeout(200)
    await p.click('[data-act=mxqnow]');await p.wait_for_function("()=>Object.values(state.mxq)[0]&&Object.values(state.mxq)[0].items");await p.wait_for_timeout(150)
    ok('estimate now: shows Max says with a Log this button',await p.locator('[data-act=mxqlog]').count()==1)
    await p.click('[data-act=mxqskip]');await p.wait_for_timeout(200)
    ok('Not now: keeps the waiting item, hides the estimate',await ev("()=>state.entries.filter(e=>e.type==='mealq').length")==1 and await p.locator('[data-act=mxqlog]').count()==0)
    await ev("()=>document.querySelector('[data-act=mxqdel]').click()");await p.wait_for_timeout(250)
    ok('delete: removes the waiting item',await ev("()=>state.entries.filter(e=>e.type==='mealq').length")==0)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(250)
    ok('delete: Undo brings it back',await ev("()=>state.entries.filter(e=>e.type==='mealq').length")==1)
    ok('no page errors',not p.errs,p.errs)
    await b.close();await _h.close()
    finish()

def mock_last():
    return (mock('/__max',{}) or {}).get('last',{}).get('prompt','')
asyncio.run(main())
