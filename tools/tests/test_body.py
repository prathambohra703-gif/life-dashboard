"""Task B2: Body section (Train and Fuel): heroes, set count, session done, week strip, rule-based meal estimator."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h

REFV="""(names)=>names.map(n=>{const r=REF.find(x=>x[0]===n);return r})"""

async def fresh_at(b,iso='2026-11-12T10:00:00+05:30'):
    """like _h.fresh, but with the clock pinned so the suite does not depend on the real date"""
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

    # ---------- Train
    await ev("()=>{state.date=todayStr();state.view='train';render()}");await p.wait_for_timeout(300)
    ok('train: hero first, segment directly under it, not duplicated',await ev("()=>{const a=document.querySelector('#app');return a.firstElementChild.classList.contains('sec-hero')&&a.firstElementChild.dataset.scene==='gym'&&a.children[1].querySelector('.subnav')&&document.querySelectorAll('.subnav,.seg').length===1}"))
    n0=await ev("()=>{const el=document.querySelector('.sec-hero__num');return el?parseInt(el.textContent):-1}")
    pl=await ev("()=>{const pl=PLAN[DOW[parse(state.date).getDay()]];return pl.ex&&pl.ex.length?{id:slug(pl.ex[0].n),n:pl.ex[0].n,rest:pl.ex[0].rest}:null}")
    ok('train: today has planned exercises',pl is not None)
    base=await ev("()=>Object.values(day(state.date).lifts||{}).reduce((a,x)=>a+x.length,0)")
    ok('train: hero number equals sets logged today before logging',n0==base,(n0,base))
    await ev("x=>{addSet(x.id,40,8,0,x.n)}",pl);await p.wait_for_timeout(400)
    n1=await ev("()=>parseInt(document.querySelector('.sec-hero__num').textContent)")
    ok('train: hero number counts the new set',n1==base+1,(n1,base))
    ok('train: hero unit shows the planned total',await ev("()=>/of \\d+ sets/.test(document.querySelector('.sec-hero__num small').textContent)"))
    ok('train: effort line, minutes chip, week label',await ev("()=>{const h=document.querySelector('.sec-hero');return /Week \\d+ of \\d+/.test(h.textContent)&&/reps in reserve/.test(h.textContent)&&/\\d+ min/.test(h.textContent)}"))
    await ev("()=>{const h=day(state.date).habits||{};if(h.gym)dbSetDay(state.date,{habits:{gym:false}});render()}");await p.wait_for_timeout(300)
    btn=p.locator('.sec-hero [data-act="habit"][data-key="gym"]')
    ok('train: Mark session done button is in the hero',await btn.count()==1 and 'Mark session done' in await btn.inner_text())
    await btn.click();await p.wait_for_timeout(400)
    ok('train: Mark session done ticks the gym habit',await ev("()=>!!(day(state.date).habits||{}).gym"))
    wk=await ev("()=>Array.from(document.querySelectorAll('.week button')).map(b=>{const r=b.getBoundingClientRect();return [r.width,r.height]})")
    ok('train: week strip has 7 buttons, each at least 44 px',len(wk)==7 and all(w>=43.5 and h>=43.5 for w,h in wk),wk)
    inp=await ev("()=>Array.from(document.querySelectorAll('#app input:not([type=hidden]),#app button,#app summary')).filter(e=>e.getBoundingClientRect().width&&(e.getBoundingClientRect().height<43.5)).map(e=>(e.dataset.act||e.name||e.tagName)).slice(0,8)")
    ok('train: no control under 44 px',not inp,inp)
    ok('train: no horizontal overflow at 390',await ev("()=>document.documentElement.scrollWidth")==390)
    ok('train: PRs and library are quiet cards',await ev("()=>document.querySelectorAll('.card.quiet').length>=2"))


    # ---------- Did something else (swap the planned session for another activity)
    await ev("()=>{const d=todayStr();dbSetDay(d,{habits:{gym:false}});Object.keys(day(d).lifts||{}).length;state.entries.filter(e=>e.type==='activity').forEach(e=>delEntry(e.id));state.view='train';state.date=d;render()}");await p.wait_for_timeout(300)
    plan=await ev("()=>PLAN[DOW[parse(todayStr()).getDay()]].name")
    ok('swap: card offers Log today\'s workout and Did something else',await ev("()=>{const c=document.querySelector('[data-act-card]');return !!c&&/Log today/.test(c.innerText)&&/Did something else/.test(c.innerText)}"))
    await p.click('[data-act-card] [data-act=actswap]');await p.wait_for_timeout(300)
    ok('swap: sheet has the nine chips, other field, duration',await ev("()=>document.querySelectorAll('#layer [data-act=actchip]').length===9&&!!document.querySelector('#layer input[name=other]')&&!!document.querySelector('#layer input[name=min]')"))
    ok('swap: chips wrap without sideways scroll and every control is 44 px',await ev("()=>document.documentElement.scrollWidth===390&&Array.from(document.querySelectorAll('#layer button,#layer input')).filter(e=>e.type!=='hidden'&&e.getBoundingClientRect().height&&e.getBoundingClientRect().height<43.5).length===0"))
    await p.click('#layer [data-act=actchip][data-n=Run]');await p.fill('#layer input[name=min]','35');await p.fill('#layer input[name=km]','5');await p.wait_for_timeout(150)
    est=await ev("()=>document.getElementById('actest').textContent")
    exp=await ev("()=>ACT.estimate('Run',35,'')")
    ok('swap: kcal estimate shown when calories are blank',('about '+str(exp)+' kcal') in est and exp>0,(est,exp))
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    a=await ev("()=>{const e=state.entries.filter(x=>x.type==='activity');return {n:e.length,e:e[0],gym:!!(day(todayStr()).habits||{}).gym}}")
    ok('swap: saves an activity entry with replaces, estimated kcal',a['n']==1 and a['e']['name']=='Run' and a['e']['min']==35 and a['e']['km']==5 and a['e']['replaces']==plan and a['e']['kcalEst'] is True and a['e']['kcal']==exp,a)
    ok('swap: ticks the gym habit (session done)',a['gym'] is True)
    ok('swap: hero shows Session done',await ev("()=>/Session done/.test(document.querySelector('.sec-hero').innerText)"))
    ok('swap: card reads "<plan> → swapped for Run · 35 min · 5 km" with Edit and Undo',await ev("p=>{const c=document.querySelector('[data-act-card]').innerText;return c.indexOf(p+' → swapped for Run · 35 min · 5 km')>=0&&!!document.querySelector('[data-act-card] [data-act=actedit]')&&!!document.querySelector('[data-act-card] [data-act=actundo]')&&/about \\d+ kcal/.test(c)}",plan))
    await ev("()=>{state.view='progress';state.progView='habits';render()}");await p.wait_for_timeout(300)
    ok('swap: weekly "Gym N of 5" counts the swapped day, Swaps line shown',await ev("()=>{const w=document.querySelector('[data-td=wk][data-k=gym]');return !!w&&/\\b1 of 5 days/.test(w.innerText)&&/1 swap this week: Run/.test(document.querySelector('#app').innerText)}"))
    await ev("()=>{state.view='train';render()}");await p.wait_for_timeout(300)
    ok('swap: activity totals feed cardio minutes',await ev("()=>ACT.totals(todayStr()).min===35"))
    ok('swap: Swaps line names the activity',await ev("()=>/1 swap this week: Run/.test(ACT.swaps([todayStr()]))"))
    ok('swap: no horizontal overflow on the swapped card',await ev("()=>document.documentElement.scrollWidth")==390)
    await p.click('[data-act-card] [data-act=actedit]');await p.wait_for_timeout(300)
    await p.fill('#layer input[name=min]','40');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('swap: Edit changes minutes and keeps replaces',await ev("()=>{const e=state.entries.find(x=>x.type==='activity');return e.min===40&&!!e.replaces}"))
    # seconds
    await p.click('[data-act-card] [data-act=actedit]');await p.wait_for_timeout(300)
    ok('swap: Edit pre-fills Min/Sec from an old minutes-only entry',await ev("()=>{const f=document.querySelector('#layer form');return f.elements.min.value==='40'&&f.elements.sec.value==='0'}"))
    ok('swap: Min/Sec inputs are 44 px and fit at 390',await ev("()=>['min','sec'].every(n=>{const r=document.querySelector('#layer input[name='+n+']').getBoundingClientRect();return r.height>=43.5&&r.right<=390})"))
    await p.fill('#layer input[name=min]','14');await p.fill('#layer input[name=sec]','75');await p.fill('#layer input[name=km]','3.01');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('swap: sec 75 is rejected',await ev("()=>{const e=state.entries.find(x=>x.type==='activity');return e.min===40&&!!document.querySelector('#layer form')}"))
    await p.fill('#layer input[name=sec]','23');await p.wait_for_timeout(150)
    ok('swap: pace shows under the inputs',await ev("()=>document.getElementById('actpace').textContent")=='Pace 4:47 /km')
    await p.screenshot(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','screenshots','swap-sec.png'))
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('swap: 14 min 23 s saves sec 863, min 14.38',await ev("()=>{const e=state.entries.find(x=>x.type==='activity');return e.sec===863&&e.min===14.38&&e.km===3.01}"))
    ok('swap: card shows 14:23 and 4:47 /km',await ev("()=>{const c=document.querySelector('[data-act-card]').innerText;return c.includes('14:23')&&c.includes('4:47 /km')}"))
    ok('swap: durations format',await ev("()=>[ACT.dur(840),ACT.dur(863),ACT.dur(3900)].join('|')")=='14 min|14:23|1 h 05 min')
    await p.click('[data-act-card] [data-act=actedit]');await p.wait_for_timeout(300)
    await p.fill('#layer input[name=min]','40');await p.fill('#layer input[name=sec]','0');await p.fill('#layer input[name=km]','');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    await p.click('[data-act-card] [data-act=actundo]');await p.wait_for_timeout(400)
    ok('swap: Undo removes the activity and un-ticks the session',await ev("()=>state.entries.filter(x=>x.type==='activity').length===0&&!(day(todayStr()).habits||{}).gym")and await ev("()=>/Log today/.test(document.querySelector('[data-act-card]').innerText)"))
    await ev("()=>{const d=todayStr();state.date=d;state.view='train';addEntry({type:'activity',date:d,name:'Run',min:49.42,sec:2965,kcal:297});render()}");await p.wait_for_timeout(300)
    ok('swap: Activities today reads 49 min 25 s',await ev("()=>/Activities today: 49 min 25 s · about 297 kcal/.test(document.querySelector('[data-act-card]').innerText)"))
    await ev("()=>{state.entries.filter(e=>e.type==='activity').forEach(e=>delEntry(e.id));render()}")
    # custom Other becomes a chip next time
    await p.click('[data-act-card] [data-act=actswap]');await p.wait_for_timeout(300)
    await p.fill('#layer input[name=other]','Rowing');await p.fill('#layer input[name=min]','20');await p.fill('#layer input[name=kcal]','180');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('swap: typed Other is stored in config activities and saved as typed kcal',await ev("()=>(C().activities||[]).includes('Rowing')&&state.entries.some(e=>e.type==='activity'&&e.name==='Rowing'&&e.kcal===180&&!e.kcalEst)"))
    await p.click('[data-act-card] [data-act=actswap]');await p.wait_for_timeout(300)
    ok('swap: Rowing is now a chip',await ev("()=>Array.from(document.querySelectorAll('#layer [data-act=actchip]')).some(b=>b.dataset.n==='Rowing')"))
    await ev("()=>closeSheet()")
    await ev("()=>{state.entries.filter(e=>e.type==='activity').forEach(e=>{delEntry(e.id)});dbSetDay(todayStr(),{habits:{gym:false}});render()}")
    # rest day: an extra activity must not tick the session or break streaks
    rest=await ev("()=>{for(let i=0;i<7;i++){const d=addDays(todayStr(),i);if(PLAN[DOW[parse(d).getDay()]].name==='Rest')return d}return null}")
    s0=await ev("()=>streak()")
    await ev("d=>{state.date=d;render()}",rest);await p.wait_for_timeout(300)
    ok('swap: rest day offers Add an activity only',await ev("()=>{const c=document.querySelector('[data-act-card]').innerText;return /Add an activity/.test(c)&&!/Did something else/.test(c)}"))
    await p.click('[data-act-card] [data-act=actswap]');await p.wait_for_timeout(300)
    await p.click('#layer [data-act=actchip][data-n=Swim]');await p.fill('#layer input[name=min]','30');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    r=await ev("d=>({a:state.entries.filter(e=>e.type==='activity'&&e.date===d),gym:!!(day(d).habits||{}).gym,st:streak()})",rest)
    ok('swap: rest-day activity saved without a session tick and streak intact',len(r['a'])==1 and not r['a'][0].get('replaces') and r['gym'] is False and r['st']>=s0,r)
    ok('swap: rest-day card reads Extra',await ev("()=>/Extra · Swim · 30 min/.test(document.querySelector('[data-act-card]').innerText)"))
    ok('train: swap card keeps 44 px controls at 390',not await ev("()=>Array.from(document.querySelectorAll('#app button')).filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height<43.5).map(e=>e.innerText)"))
    await ev("()=>{state.entries.filter(e=>e.type==='activity').forEach(e=>delEntry(e.id));state.date=todayStr();render()}")

    # ---------- Fuel
    await ev("()=>{state.view='fuel';state.est={busy:false,items:null,text:'',msg:'',summary:''};render()}");await p.wait_for_timeout(300)
    ok('fuel: hero first with table scene, segment under it',await ev("()=>{const a=document.querySelector('#app');return a.firstElementChild.classList.contains('sec-hero')&&a.firstElementChild.dataset.scene==='table'&&document.querySelectorAll('.subnav,.seg').length===1}"))
    pr0=await ev("()=>parseInt(document.querySelector('.sec-hero__num').textContent)")
    ok('fuel: hero number is protein so far',pr0==round_(await ev("()=>totals(state.date).p")),pr0)
    ok('fuel: no Max or permission wording',await ev("()=>!/\\bMax\\b|permission/i.test(document.querySelector('#app').innerText)"))
    ok('fuel: no AI button without the optional AI',await ev("()=>!state.sampleFn&&!document.querySelector('[data-act=bmai]')"))
    txt="2 roti, dal 1 katori, paneer 100 g"
    await p.fill('#bmtext',txt);await p.click('form[data-form=bmest] button[type=submit]');await p.wait_for_timeout(300)
    items=await ev("()=>state.est.items")
    ref=await ev(REFV,['Roti / chapati plain','Dal tadka','Paneer full-fat'])
    exp=[(ref[0][3]*2,ref[0][4]*2),(ref[1][3],ref[1][4]),(ref[2][3],ref[2][4])]
    ok('estimator: 3 matched rows',items and len(items)==3 and all(i['basis']=='ref' for i in items),items)
    close=lambda a,e:abs(a-e)<=.15*e
    ok('estimator: kcal and protein within 15% of REF-scaled values',items and all(close(i['kcal'],e[0]) and close(i['p'],e[1]) for i,e in zip(items,exp)),(items,exp))
    ok('estimator: result form shows editable rows',await ev("()=>document.querySelectorAll('form[data-form=bmsave] .pend').length")==3)
    items2=await ev("t=>bodyEstimate(t)","2 veg puffs, 1 samosa and a chai with sugar")
    ok('estimator: chai with sugar matches the chai row',len(items2)==3 and items2[2]['name']=='Chai with milk and sugar' and items2[0]['name']=='Veg puff bakery' and items2[0]['kcal']==566,items2)
    items3=await ev("t=>bodyEstimate(t)","half samosa, 200 ml milk, zorblax flurbo")
    ok('estimator: half, ml and an unknown item',items3[0]['kcal']>100 and items3[0]['kcal']<150 and items3[1]['basis']=='ref' and items3[2]['basis']=='none' and items3[2]['kcal']=='',items3)
    # quantity maths: bare counts, grams, household units, fractions
    E=lambda t:ev("t=>bodyEstimate(t)",t)
    a7=(await E("7 peeled almonds"))[0]
    ok('qty: "7 peeled almonds" is about 7 almonds, not 7 servings of 10',a7['name']=='Almonds' and 45<=a7['kcal']<=55 and 1.5<=a7['p']<=2.2 and a7['qty'].startswith('7 pieces') and '×' not in a7['qty'],a7)
    a10=(await E("10 almonds"))[0]
    ok('qty: "10 almonds" is one table serving (73 kcal)',a10['kcal']==73,a10)
    a50=(await E("50 g almonds"))[0]
    ok('qty: "50 g almonds" scales by weight',270<=a50['kcal']<=310 and a50['qty']=='50 g',a50)
    ok('qty: "50g badam" and "50 grams almonds" parse the same',(await E("50g badam"))[0]['kcal']==a50['kcal'] and (await E("50 grams almonds"))[0]['kcal']==a50['kcal'])
    e1=(await E("1 egg"))[0];e2=(await E("2 eggs"))[0]
    ok('qty: "2 eggs" is twice "1 egg"',e1['name']=='Egg boiled' and abs(e2['kcal']-2*e1['kcal'])<=1 and 70<=e1['kcal']<=90,(e1,e2))
    rd=await E("2 roti and 1 bowl dal")
    ok('qty: "2 roti and 1 bowl dal"',len(rd)==2 and rd[0]['name']=='Roti / chapati plain' and abs(rd[0]['kcal']-236)<=2 and rd[1]['name']=='Dal tadka' and 200<=rd[1]['kcal']<=240,rd)
    hb=(await E("half banana"))[0]
    ok('qty: "half banana" is half a banana',hb['name']=='Banana' and 48<=hb['kcal']<=58,hb)
    rc=(await E("1.5 cup rice"))[0]
    ok('qty: "1.5 cup rice" converts cups to the katori serving',rc['name']=='Steamed rice cooked' and 280<=rc['kcal']<=340 and '1.5 cup' in rc['qty'],rc)
    sm=(await E("a samosa"))[0]
    ok('qty: "a samosa" is one samosa',sm['name']=='Samosa fried medium' and sm['kcal']==263,sm)
    ok('qty: ml, glass and tbsp',(await E("200 ml milk"))[0]['kcal']==118 and (await E("1 glass milk"))[0]['kcal']==147 and (await E("2 tbsp peanut butter"))[0]['kcal']==200)
    ok('qty: pieces of a counted serving (6 pani puri = one serving, 3 dhokla = 1.5)',(await E("6 pani puri"))[0]['kcal']==179 and abs((await E("3 dhokla"))[0]['kcal']-197)<=2)
    ok('qty: size words scale a medium fruit',(await E("large apple"))[0]['kcal']>(await E("1 apple"))[0]['kcal']>(await E("small apple"))[0]['kcal'])
    ok('qty: fractions and words (1/2 cup, two slices)',(await E("1/2 cup curd"))[0]['kcal']<65 and (await E("two slices bread"))[0]['kcal']==150)
    # unknown row in the UI plus save
    await p.fill('#bmtext',txt+", zorblax flurbo");await p.click('form[data-form=bmest] button[type=submit]');await p.wait_for_timeout(300)
    ok('estimator: unknown item is an unmatched row with empty numbers',await ev("()=>{const r=state.est.items[3];return r&&r.basis==='none'&&r.kcal===''&&document.querySelector('input[name=k3]').value===''}"))
    d=await ev("()=>state.date");before=await ev("d=>entriesOn(d,'meal').length",d)
    await p.click('form[data-form=bmsave] button[type=submit]');await p.wait_for_timeout(400)
    after=await ev("d=>entriesOn(d,'meal').length",d)
    ok('save: 3 matched rows saved to the viewed date, empty row skipped',after-before==3,(before,after))
    pr1=await ev("()=>parseInt(document.querySelector('.sec-hero__num').textContent)")
    ok('fuel: hero protein updates after saving',pr1>pr0,(pr0,pr1))
    # other viewed date
    await ev("()=>{state.date=addDays(todayStr(),-2);render()}");await p.wait_for_timeout(300)
    await p.fill('#bmtext',"1 banana");await p.click('form[data-form=bmest] button[type=submit]');await p.wait_for_timeout(300)
    await p.click('form[data-form=bmsave] button[type=submit]');await p.wait_for_timeout(400)
    ok('save: writes to the viewed (not today) date',await ev("()=>entriesOn(addDays(todayStr(),-2),'meal').some(e=>/banana/i.test(e.name))"))
    await ev("()=>{state.date=todayStr();render()}");await p.wait_for_timeout(300)
    ok('fuel: sections present',await ev("()=>{const t=document.querySelector('#app').innerText;return ['Log a meal','Meals','Water','My usual meals','Quick add','Enter numbers yourself'].every(s=>t.includes(s))}"))
    ok('fuel: no control under 44 px',not await ev("()=>Array.from(document.querySelectorAll('#app input:not([type=hidden]):not([type=range]),#app button,#app summary')).filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height<43.5).length"))
    ok('fuel: no horizontal overflow at 390',await ev("()=>document.documentElement.scrollWidth")==390)
    # segment switches
    await p.click('.subnav button[data-v=train]');await p.wait_for_timeout(300)
    ok('segment: Train button switches view',await ev("()=>state.view==='train'&&document.querySelector('.sec-hero').dataset.scene==='gym'"))
    ok('no page errors',not p.errs,p.errs)
    await b.close();await _h.close()
    finish()

def round_(x): return int(x+.5)
asyncio.run(main())
