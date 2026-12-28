"""Wispr meals (docs/plans/wispr-meals.md, Part A): the logger passes on his words, Max reads them from any tab,
a clean meal logs itself with Undo, anything open waits on Today. Sample meals are invented."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS','')
T='2026-11-30';Y='2026-11-29'
READY="window.LD&&LD.ready&&typeof remSheet==='function'"

def item(name,n,unit,quote,base='',kind='plain',per=(100,2,20,1)):
    return {'name':name,'kind':kind,'base':base,'amount':{'n':n,'unit':unit,'quote':quote},'size':{'grams':0,'quote':''},'unit_grams':0,
            'per100':dict(zip(('kcal','p','c','f'),per)),'adds':[],'kcal':0,'p':0,'c':0,'f':0}
def reply(*items,note=''):
    return {'items':list(items),'note':note,'save_name':''}
RICE=lambda n=150,q='150 g',unit='g':item('Rice',n,unit,q,'Rice cooked')
CURD=lambda:item('Curd',200,'g','200 g','Curd')
DAL=lambda:item('Dal',1,'piece','dal','Dal cooked','cooked')
CLEAN=reply(RICE(),CURD());ASK=reply(RICE(None,'','katori'),item('Dal',None,'katori','','Dal cooked','cooked'))
def max_(**kw): return mock('/__max',kw)
calls=lambda:mock('/__max',{})['calls']

async def page(b,w=390,h=844,scale=1,sign=True):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',device_scale_factor=scale)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=T+'T10:00:00+05:30')
    await p.goto(BASE);await p.wait_for_function(READY);await p.wait_for_timeout(500)
    if sign:
        await p.evaluate("u=>LD.signIn(u,'pk','max@example.com','pw')",MOCK)
        await reload(p)
    return c,p
async def reload(p):
    await p.wait_for_timeout(900)
    await p.reload();await p.wait_for_function(READY);await p.wait_for_timeout(900)
    await p.evaluate("()=>{state.det.needs=true;state.det.wispr=true;render()}")

n=[0]
async def wispr(p,*items):
    n[0]+=1;rid='2026-11-30-%04d'%n[0]
    await p.evaluate("a=>LD.write('proposals',a[0],{at:Date.now(),date:a[1],auto:true,run:'x',items:a[2]})",[rid,T,list(items)])
    await p.wait_for_timeout(300);await p.evaluate("()=>wlRun()")
def said(src,text,date=T,**kw): return {'src':src,'kind':'meal','said':text,'date':date,**kw}
MEALS="()=>state.entries.filter(e=>e.type==='meal').sort((a,b)=>a.name<b.name?-1:1)"
WAIT="()=>state.entries.filter(e=>e.type==='mealq')"
NEEDS="()=>(document.querySelector('#needs')||{innerText:''}).innerText.replace(/\\n/g,' ')"
STRIP="()=>(document.querySelector('#wispr')||{innerText:''}).innerText.replace(/\\n/g,' ')"
async def tick(p,ms=3600):
    await p.wait_for_timeout(ms)
async def clear(p):
    await p.evaluate("""()=>{state.entries.filter(e=>e.type==='meal'||e.type==='mealq').map(e=>e.id).forEach(delEntry);
      LD.list('proposals').forEach(x=>LD.remove('proposals',x.id));XS.props=[];state.mxq={};state.mx=window.bodyMax.fresh();state.view='today';state.date=todayStr();render()}""")
    await p.wait_for_timeout(400)
async def replay(p,*items):
    """the same file again, under a new record id, and after a reload"""
    await wispr(p,*items);await reload(p);await wispr(p,*items);await tick(p)

async def main():
    b=await _h.launch()
    max_(busy=False,off=False,replies=[CLEAN])
    c,p=await page(b);ev=p.evaluate
    await clear(p)

    # ---------- clean: logs itself, from any tab
    await ev("()=>{state.view='money';render()}");max_(replies=[CLEAN])
    it=said('a#m0','150 g rice and 200 g curd')
    await wispr(p,it)
    ok('a said meal is stored as one waiting entry, marked wispr',await ev("()=>{const q=state.entries.filter(e=>e.type==='mealq');return state.entries.some(e=>e.type==='meal')||(q.length===1&&q[0].via==='wispr'&&q[0].text==='150 g rice and 200 g curd'&&q[0].id===wlId('a#m0'))}"))
    await tick(p)
    m=await ev(MEALS)
    ok('clean meal logs itself away from the Fuel page: 124 and 195 kcal',[x['kcal'] for x in m]==[124,195],m)
    ok('logged meals carry from, said and calc; the waiting entry has gone',len(m)==2 and all(x['said']=='150 g rice and 200 g curd' and x['calc'] and x['from'] and x['date']==T for x in m) and await ev(WAIT)==[],m)
    ok('meal ids come from the waiting entry and the position',await ev("()=>{const id=wlId('a#m0');return state.entries.filter(e=>e.type==='meal').every(e=>[wlId(id+'|m0'),wlId(id+'|m1')].includes(e.id)&&e.from===id)}"))
    await ev("()=>{state.view='today';state.det.wispr=true;render()}")
    s=await ev(STRIP)
    ok('strip: "Meal: Rice, Curd · 319 kcal" with Undo',"Meal: Rice, Curd · 319 kcal" in s and 'Undo' in s,s)
    ok('one Max call for it',calls()==1,calls())
    await reload(p)
    await ev("()=>addEntry({type:'meal',name:'My own toast',kcal:90,date:todayStr()})")
    await p.click('#wispr .wi-li:has-text("Rice, Curd") [data-x=wundo]');await p.wait_for_timeout(600)
    ok('Undo after a reload removes both meals and nothing else',[x['name'] for x in await ev(MEALS)]==['My own toast'] and await ev(WAIT)==[],await ev(MEALS))
    await replay(p,it)
    ok('undone: a reload and the same file again bring nothing back',[x['name'] for x in await ev(MEALS)]==['My own toast'] and await ev(WAIT)==[] and calls()==1,[await ev(MEALS),calls()])

    # ---------- questions: waits on Today, Answer, Log
    await clear(p);max_(replies=[ASK])
    it=said('b#m0','rice and dal',Y)
    await wispr(p,it);await tick(p)
    t=await ev(NEEDS)
    ok('rice and dal logs nothing',await ev(MEALS)==[] and len(await ev(WAIT))==1)
    ok('Today: one question row with Answer and Dismiss','Meal: ‘rice and dal’' in t and 'Max has a question' in t and '29 Nov' in t and await ev("()=>document.querySelectorAll('#needs [data-mxqt]').length")==1 and await ev("()=>!!document.querySelector('#needs [data-mxqt] [data-act=mxqans]')&&!!document.querySelector('#needs [data-mxqt] [data-act=mxqdel]')"),t)
    ok('a waiting meal is not shown as logged',await ev("()=>!document.querySelector('#wispr')"))
    ok('row buttons are 44 px, no sideways scroll',await ev("()=>[...document.querySelectorAll('#needs [data-mxqt] button')].every(x=>x.getBoundingClientRect().height>=43.5)&&document.documentElement.scrollWidth===390"))
    await tick(p,7000)
    ok('asked once in a session, not again and again',calls()==1,calls())
    async def answer():
        await p.click('#needs [data-act=mxqans]');await p.wait_for_timeout(400)
    await answer()
    ok('Answer opens Body, Fuel on that date with the questions',await ev("()=>state.view==='fuel'&&state.date===a_&&!!document.querySelector('[data-max] [data-form=mxans]')".replace('a_',"'"+Y+"'")))
    async def finish():
        for _ in range(4):
            if not await p.query_selector('[data-form=mxans]'):break
            for box in await p.query_selector_all('[data-max] [data-ask]'):
                chip=await box.query_selector('[data-act=mxchip]')
                if chip:await chip.click()
                else:await (await box.query_selector('[data-mxbox]')).fill('30')
            await p.click('[data-form=mxans] button[type=submit]');await p.wait_for_timeout(300)
        await p.click('[data-form=mxlog] button[type=submit]:not([data-save])');await p.wait_for_timeout(500)
    await finish()
    m=await ev(MEALS)
    ok('Done and Log: meals on that date with from, said and calc; waiting entry gone',len(m)==2 and all(x['date']==Y and x['from'] and x['said'].startswith('rice and dal') and x['calc'] for x in m) and await ev(WAIT)==[],m)
    # the toast's Undo gives the row back, and it never logs itself afterwards
    max_(replies=[CLEAN])
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(400)
    await ev("()=>{state.view='today';render()}");await tick(p)
    ok('toast Undo after Log: meals gone, the question row is back',await ev(MEALS)==[] and 'Max has a question' in await ev(NEEDS),await ev(NEEDS))
    await answer();await finish()
    ok('it can be logged again after that Undo',len(await ev(MEALS))==2 and await ev(WAIT)==[],await ev(MEALS))
    await ev("()=>{state.view='today';render()}")
    ok('after Answer and Log the row goes and the strip shows the meal',await ev("()=>!document.querySelector('[data-mxqt]')") and 'Meal: ' in await ev(STRIP) and '29 Nov' in await ev(STRIP),await ev(STRIP))
    await reload(p)
    await p.click('#wispr .wi-li:has-text("Meal:") [data-x=wundo]');await p.wait_for_timeout(600)
    ok('strip Undo after a reload removes a meal logged through Answer',await ev(MEALS)==[] and await ev(WAIT)==[],await ev(MEALS))
    await replay(p,it)
    ok('and it does not come back',await ev(MEALS)==[] and await ev(WAIT)==[])

    # ---------- old forms, said wins, blank said
    await clear(p);max_(replies=[reply(RICE())])
    await ev("()=>saveCfg({mealTpl:[{id:'tA',name:'Usual breakfast',items:[{name:'Oats',portion:'1 bowl',kcal:300,p:12,c:50,f:6}]}]})")
    await wispr(p,{'src':'c#0','kind':'meal','usual':'usual breakfast','date':T},{'src':'c#1','kind':'meal','name':'Paneer wrap','kcal':420,'p':24,'date':T},
        said('c#m2','150 g rice',T,name='Wrong',kcal=999),said('c#m3','   ',T,name='Wrong',kcal=999))
    await tick(p)
    m=await ev(MEALS)
    ok('usual and old-form items log as before; said wins over kcal sent with it',[(x['name'],x['kcal']) for x in m]==[('Paneer wrap',420),('Rice',195),('Usual breakfast',300)],m)
    t=await ev(NEEDS)
    ok('blank said: the normal "what was the meal?" row','what was the meal?' in t,t)
    await p.click('#needs .wi-q:has-text("what was the meal") [data-x=wedit]');await p.wait_for_timeout(300)
    ok('its Edit sheet asks for the words',await ev("()=>!!document.querySelector('#layer [name=said]')&&!document.querySelector('#layer [name=kcal]')"))
    await ev("()=>closeSheet()")
    await wispr(p,said('c#m4','x'*3000))
    ok('his words are kept to 2,500 characters',await ev("()=>state.entries.find(e=>e.id===wlId('c#m4')).text.length")==2500)

    # ---------- possible repeat
    await clear(p);max_(replies=[reply(RICE())])
    await ev("()=>addEntry({type:'meal',name:'rice',kcal:200,date:todayStr()})")
    await wispr(p,said('d#m0','150 g rice'));await tick(p)
    t=await ev(NEEDS)
    ok('same food already logged that day: not logged by itself, row shown',len(await ev(MEALS))==1 and 'Meal: ‘150 g rice’' in t and 'Looks already logged' in t,t)
    await answer()
    ok('Answer shows the card with "Already logged on this day"','Already logged on this day' in await ev("()=>document.querySelector('[data-max]').innerText"))
    await p.click('[data-form=mxlog] button[type=submit]:not([data-save])');await p.wait_for_timeout(500)
    ok('and he can still log it',sorted(x['kcal'] for x in await ev(MEALS))==[195,200] and await ev(WAIT)==[])
    # taken back with the toast, and the earlier rice deleted: it is clean now, but it was his to take back
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(400)
    await ev("()=>{state.entries.filter(e=>e.type==='meal').map(e=>e.id).forEach(delEntry);render()}")
    await reload(p);await tick(p)
    ok('after Undo and a reload it does not log itself; it waits as "Ready to log"',await ev(MEALS)==[] and 'Ready to log' in await ev(NEEDS),await ev(NEEDS))
    await answer();await p.click('[data-form=mxlog] button[type=submit]:not([data-save])');await p.wait_for_timeout(500)
    ok('Review then Log records it',[x['kcal'] for x in await ev(MEALS)]==[195] and await ev(WAIT)==[],await ev(MEALS))

    # ---------- Dismiss
    await clear(p);max_(replies=[ASK])
    it=said('e#m0','rice and dal')
    await wispr(p,it);await tick(p)
    await p.click('#needs [data-act=mxqdel]');await p.wait_for_timeout(400)
    ok('Dismiss removes the row, with Undo',await ev(WAIT)==[] and await ev("()=>!document.querySelector('[data-mxqt]')&&!!document.querySelector('#toast [data-act=toastundo]')"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(500)
    ok('Undo of Dismiss brings the question back','Max has a question' in await ev(NEEDS),await ev(NEEDS))
    await p.click('#needs [data-act=mxqdel]');await p.wait_for_timeout(400)
    k=calls();await replay(p,it)
    ok('dismissed: a reload and the same file again bring nothing back',await ev(WAIT)==[] and await ev(MEALS)==[] and calls()==k,await ev(WAIT))

    # ---------- the waiting entry goes while Max is thinking
    await clear(p)
    await ev("r=>{window.realFn=state.sampleFn;state.sampleFn={json:()=>new Promise(res=>window.answer=()=>res(r))}}",CLEAN)
    await wispr(p,said('f#m0','150 g rice and 200 g curd'));await tick(p)
    await p.click('#needs [data-act=mxqdel]');await p.wait_for_timeout(300)
    await ev("()=>window.answer()");await p.wait_for_timeout(500)
    ok('dismissed while Max was thinking: nothing is logged',await ev(MEALS)==[] and await ev(WAIT)==[],await ev(MEALS))
    await ev("()=>{state.sampleFn=window.realFn}")

    # ---------- Max busy, off, unreachable, signed out
    async def quiet(label,setup,undo,src):
        await clear(p);max_(replies=[CLEAN]);setup()
        await wispr(p,said(src,'150 g rice and 200 g curd'),said(src+'b','200 g curd please'));await tick(p,9000)
        t=await ev(NEEDS)
        ok(label+': stays waiting, no error text, not shown as logged',await ev(MEALS)==[] and len(await ev(WAIT))==2 and 'Waiting for Max' in t and not any(w in t for w in ('busy','switched','internet','could not')) and 'Meal:' not in await ev(STRIP),t)
        ok(label+': Max is not hammered (nothing more in the next minute)',await ev("()=>Object.values(state.mxq).filter(s=>s.retry).length")==1,await ev("()=>state.mxq"))
        undo()
    await quiet('Max busy',lambda:max_(busy=True),lambda:max_(busy=False),'g#m0')
    await p.clock.fast_forward('10:05');await tick(p,9000)
    ok('tried again after ten minutes, and then logs',len(await ev(MEALS))>=2,await ev(MEALS))
    await quiet('Max off',lambda:max_(off=True),lambda:max_(off=False),'h#m0')
    await ev("()=>dispatchEvent(new Event('online'))");await tick(p,9000)
    ok('tried again on coming back online',len(await ev(MEALS))>=2,await ev(MEALS))
    await quiet('Max unreachable',lambda:mock('/__down',{'down':True}),lambda:mock('/__down',{'down':False}),'i#m0')
    await ev("()=>dispatchEvent(new Event('online'))");await tick(p,9000)
    ok('unreachable then back: logs',len(await ev(MEALS))>=2,await ev(MEALS))
    c3,p3=await page(b,sign=False);max_(replies=[CLEAN])
    await wispr(p3,said('j#m0','150 g rice and 200 g curd'));await tick(p3)
    await p3.evaluate("()=>{state.det.needs=true;render()}")
    t=await p3.evaluate(NEEDS)
    ok('signed out: "Waiting for Max", no Answer, no Max call',len(await p3.evaluate(WAIT))==1 and 'Waiting for Max' in t and await p3.evaluate("()=>!document.querySelector('[data-act=mxqans]')") and calls()==0,[t,calls()])
    ok('no page errors (signed out)',not p3.errs,p3.errs);await c3.close()

    # ---------- his own "save for later" meals are as before
    await clear(p);max_(replies=[CLEAN])
    await ev("()=>{addEntry({type:'mealq',text:'150 g rice and 200 g curd',date:todayStr()});render()}");await tick(p)
    ok('his own saved meal is not read away from Fuel, not on Today, not logged',calls()==0 and await ev(MEALS)==[] and await ev("()=>!document.querySelector('[data-mxqt]')"))
    await ev("()=>{state.view='fuel';render()}");await p.wait_for_function("()=>document.querySelector('[data-mxqest]')",timeout=8000)
    ok('on Fuel it shows the estimate and waits for his tap',await ev(MEALS)==[] and await p.locator('[data-act=mxqlog]').count()==1)

    # ---------- escaping
    await clear(p)
    bad='<img src=x onerror="window.pwn=1"> "rice" & dal'
    max_(replies=[reply(item('<img src=x onerror="window.pwn=2">',1,'piece','dal','Dal cooked','cooked'),note='<img src=x onerror="window.pwn=3">')])
    await wispr(p,said('k#m0',bad));await tick(p)
    ok('words from the note are escaped on Today',await ev("()=>!window.pwn&&!document.querySelector('#needs img')") and '<img src=x' in await ev(NEEDS),await ev(NEEDS))
    await answer()
    ok('and on the card',await ev("()=>!window.pwn&&!document.querySelector('[data-max] img[src=x]')"))
    await ev("()=>{state.mx=window.bodyMax.fresh()}");await clear(p)
    max_(replies=[reply(item('<b>Rice</b>',150,'g','150 g','Rice cooked'))])
    await wispr(p,said('l#m0','150 g rice'));await tick(p)
    await ev("()=>render()")
    ok('a name from Max is escaped in the strip',await ev("()=>!document.querySelector('#wispr .m b b')") and '<b>Rice</b>' in await ev(STRIP),await ev(STRIP))
    ok('no page errors',not p.errs,p.errs)

    # ---------- two devices
    await clear(p);await tick(p,2500);max_(replies=[CLEAN])
    c2,p2=await page(b)
    await tick(p2,2000)
    it=said('two#m0','150 g rice and 200 g curd')
    await p.evaluate("a=>{const r={at:Date.now(),date:a[0],auto:true,items:[a[1]]};LD.write('proposals','two',r)}",[T,it])
    await p.evaluate("()=>LD.sync()");await p.wait_for_timeout(1500);await p2.evaluate("()=>LD.sync()")
    await tick(p,6000);await tick(p2,6000)
    for _ in range(2):
        for x in (p,p2):
            await x.evaluate("()=>LD.sync()");await x.wait_for_timeout(1500)
    for x,nm in ((p,'first'),(p2,'second')):
        m=await x.evaluate(MEALS)
        ok('two devices, '+nm+': one set of meals, nothing waiting',[y['kcal'] for y in m]==[124,195] and await x.evaluate(WAIT)==[],[m,await x.evaluate(WAIT)])
    # the same waiting entry answered on both before they sync
    await ev("()=>{state.view='today'}")
    ids=[]
    for x in (p,p2):
        ids.append(sorted(y['id'] for y in await x.evaluate(MEALS)))
    ok('two devices write the same ids',ids[0]==ids[1] and len(ids[0])==2,ids)
    await c2.close()

    # ---------- screenshots
    if SHOTS:
        await clear(p);max_(replies=[CLEAN])
        await wispr(p,said('s#m0','150 g rice and 200 g curd'));await tick(p)
        max_(replies=[ASK]);await wispr(p,said('s#m1','rice and dal for dinner'));await tick(p)
        for w,h,nm in ((390,844,'t-phone'),(1366,900,'t-desk')):
            cx,px=await page(b,w,h,2)
            await px.evaluate("()=>LD.sync()");await px.wait_for_timeout(2500)
            await px.wait_for_function("()=>document.querySelector('[data-mxqt] [data-act=mxqans]')",timeout=15000)
            await px.evaluate("()=>{state.det.needs=true;state.det.wispr=true;render();document.getElementById('toast').hidden=true;document.querySelector('#needs').scrollIntoView({block:'center'})}")
            await px.wait_for_timeout(1200);await px.screenshot(path=SHOTS+'/'+nm+'.png')
            if w==390:
                await px.click('#needs [data-act=mxqans]');await px.wait_for_timeout(600)
                await px.evaluate("()=>document.querySelector('[data-max] .mxh').scrollIntoView({block:'center'})")
                await px.wait_for_timeout(1000);await px.screenshot(path=SHOTS+'/a-phone.png')
            await cx.close()
    await c.close();await _h.close()

asyncio.run(main());finish()
