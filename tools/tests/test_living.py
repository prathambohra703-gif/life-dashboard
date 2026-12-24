"""Living Today (ui/living.js) and Max's table arithmetic. Test data only. Clock: Wed 2 Dec 2026, 10:00."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
async def at(b,iso='2026-12-02T10:00:00+05:30',w=390,h=844,**kw):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',**kw);p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)));await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&window.LIVING&&typeof vCalendar==='function'");await p.wait_for_timeout(600)
    await p.evaluate("()=>{state.view='today';render()}");await p.wait_for_timeout(200);return c,p
async def main():
    b=await _h.launch();errs=[]
    c,p=await at(b);ev=p.evaluate
    # ---- landscape
    g="habits(todayStr()).items.filter(i=>!i.skipped&&!(i.optional&&!i.done))"
    ok('garden: one flower per counted habit',await ev("document.querySelectorAll('.lv-sway').length===%s.length"%g))
    lab="document.querySelector('.lv-scene').getAttribute('aria-label')"
    n0=await ev("habits(todayStr()).done")
    await p.click('.bn-item[data-act=habit][data-key=mobility]');await p.wait_for_timeout(120)
    ok('garden: ticking a habit blooms exactly one flower',await ev("document.querySelectorAll('.lv-bloom').length")==1 and (' %d of '%(n0+1)) in await ev(lab),await ev(lab))
    ok('garden: the tile fills fully',await ev("document.querySelector('.lv-fill[data-lvk=mobility]').style.getPropertyValue('--f').trim()")=='1.000')
    ok('petals: overlay never takes taps',await ev("(()=>{const d=document.querySelector('.lv-dust');return !d||getComputedStyle(d).pointerEvents==='none'})()"))
    await p.wait_for_timeout(2200);await ev("render()")
    ok('garden: no bloom replays on a later redraw',await ev("document.querySelectorAll('.lv-bloom').length")==0)
    ok('petals: overlay removes itself',await ev("!document.querySelector('.lv-dust')"))
    # ---- water
    await ev("document.querySelector('.bn-water').scrollIntoView({block:'center'})");await p.wait_for_timeout(300)
    t0=await ev("totals(todayStr()).water");await p.click('.bn-water [data-n="250"]');await p.wait_for_timeout(200)
    ok('water: one tap saves once and starts one pour',await ev("totals(todayStr()).water")==t0+250 and await ev("LIVING._w.pour>0"))
    await ev("render()");ok('water: a redraw does not restart the pour',await ev("LIVING._w.pour>.02"))
    await p.wait_for_timeout(2600)
    ok('water: the level settles on the real total',await ev("Math.abs(LIVING._w.shown-totals(todayStr()).water/C().targets.waterMl)<.002&&LIVING._w.pour===0"),await ev("[LIVING._w.shown,LIVING._w.pour]"))
    await p.click('.bn-water [data-n="-250"]');await p.wait_for_timeout(1500)
    ok('water: Undo lowers the level, no jug',await ev("LIVING._w.pour===0&&Math.abs(LIVING._w.shown-totals(todayStr()).water/C().targets.waterMl)<.01"))
    await ev("state.view='money';render()");await p.wait_for_timeout(200)
    ok('water: drawing stops away from Today',await ev("LIVING._w.raf")==0)
    errs+=p.errs;await c.close()
    # ---- sky by hour, phone fit
    for iso,sky in [('T06:00','dawn'),('T12:00','day'),('T18:00','dusk'),('T23:00','night')]:
        c,p=await at(b,'2026-12-02'+iso+':00+05:30');ok('sky at '+iso+' is '+sky,await p.evaluate("document.querySelector('.lv-scene').dataset.sky")==sky)
        ok('no sideways scroll at '+iso,await p.evaluate("document.documentElement.scrollWidth")==390);errs+=p.errs;await c.close()
    # ---- reduced motion
    c,p=await at(b,reduced_motion='reduce');ev=p.evaluate
    await p.click('.bn-water [data-n="250"]');await p.wait_for_timeout(100)
    ok('reduced motion: level is right at once, nothing loops',await ev("LIVING._w.shown===LIVING._w.target&&LIVING._w.raf===0&&!document.getAnimations().some(a=>/^lv/.test(a.animationName||''))"))
    # ---- Max: table arithmetic
    cl=lambda it:ev("i=>window.bodyMax.clean({items:[i]}).items[0]",it)
    r=await cl({'name':'Phulka','portion':'4','ref':'Phulka plain','qty':4,'kcal':300,'p':9,'c':50,'f':1})
    ok('max: a table food uses table numbers times the count',(r['kcal'],r['p'],r['c'],r['f'])==(340,12,68,2) and r['ref']=='Phulka plain',r)
    r2=await cl({'name':'Phulka','ref':'phulka plain','qty':4,'kcal':400});ok('max: same food, same number, whatever Max guessed',r2['kcal']==340,r2)
    r=await cl({'name':'Paneer','ref':'Paneer full-fat','qty':20,'kcal':282});ok('max: a miscounted portion is not trusted',r['kcal']==282 and 'ref' not in r,r)
    r=await cl({'name':'Bar','ref':'Made up','qty':1,'kcal':200});ok('max: an unknown table name keeps the estimate',r['kcal']==200 and 'ref' not in r,r)
    pr=await ev("""()=>{for(let i=0;i<40;i++)addEntry({type:'meal',name:'A rather long meal name number '+i,portion:'one very large serving bowl with everything',kcal:300,p:10,c:30,f:9,date:todayStr()});return window.bodyMax.prompt('2 phulka and dal '.repeat(20),[],2)}""")
    ok('max: prompt fits the 20,000 limit with the table last',len(pr)<=19500 and 'Phulka plain |' in pr and pr.index('FOOD TABLE. One line')>pr.index('strict JSON'),len(pr))
    ok('max: the whole table fits on a normal day',await ev("()=>{state.entries.filter(e=>/rather long/.test(e.name||'')).forEach(e=>delEntry(e.id));const p=window.bodyMax.prompt('2 phulka',[],0);return REF.every(r=>p.includes('\\n'+r[0]+' | '))}"))
    await ev("()=>{addEntry({type:'meal',name:'Small puris',kcal:700,p:13,c:85,f:35,date:todayStr()});state.view='fuel';state.mx.items=window.bodyMax.clean({items:[{name:'small puris',ref:'Small puri',qty:10,kcal:700}]}).items;render()}")
    ok('max: warns when that food is already logged that day',await ev("/Already logged on this day/.test(document.querySelector('.mx-basis').textContent)&&/food table: Small puri/.test(document.querySelector('.mx-basis').textContent)"))
    errs+=p.errs;ok('no page errors',not errs,errs);await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
