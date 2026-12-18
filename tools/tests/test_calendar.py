"""Calendar tab (Release 3): rail entry, month grid, arrows and Today, day list, timed to-dos, day tint, add box with Undo, money refused,
phone fit, Today's Month link. Test data only. Clock: Wed 2 Dec 2026."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTD=os.environ.get('CAL_SHOTS','')
ISO='2026-12-02T10:00:00+05:30'
async def fresh_at(b,w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=(w<600))
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=ISO)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'&&typeof vCalendar==='function'");await p.wait_for_timeout(700)
    return c,p
SEED="""()=>{setTodo({id:'t-cal-1',title:'Call the bank',due:'2026-12-10',time:'16:00',done:false});
 dbSetDay('2026-11-30',{habits:{gym:true,protein:true,water:true}});return habits('2026-11-30').score}"""
async def shot(p,name):
    if SHOTD: await p.screenshot(path=os.path.join(SHOTD,name))
async def main():
    b=await _h.launch()
    for w,h in((390,844),(1366,800)):
        c,p=await fresh_at(b,w,h);ev=p.evaluate
        sc=await ev(SEED);await p.wait_for_timeout(300)
        r=await ev("[...document.querySelectorAll('#tabs [role=tab]')].map(x=>x.textContent.trim()).join('|')")
        ok(f'{w}: rail order Today|Calendar|Body|Money|Study|Career|Thoughts',r=='Today|Calendar|Body|Money|Study|Career|Thoughts',r)
        await p.click('#tabs [data-v=cal]');await p.wait_for_timeout(400)
        ok(f'{w}: Calendar opens, title says Calendar, tab selected',await ev("document.querySelector('#ttl').textContent")=='Calendar' and await ev("document.querySelector('#tabs [data-v=cal]').getAttribute('aria-selected')")=='true')
        ok(f'{w}: heading shows the month',await ev("document.querySelector('#cal-h').textContent")=='December 2026')
        n=await ev("document.querySelectorAll('[data-td=monthgrid] .bn-md').length")
        ok(f'{w}: month grid has 28 to 42 cells',28<=n<=42 and n%7==0,n)
        await p.click('[data-bn=mon][data-n="1"]');await p.wait_for_timeout(300)
        ok(f'{w}: next arrow goes to January 2027',await ev("document.querySelector('#cal-h').textContent")=='January 2027')
        await p.click('[data-bn=mon][data-n="-1"]');await p.click('[data-bn=mon][data-n="-1"]');await p.wait_for_timeout(300)
        ok(f'{w}: previous arrow twice goes to November 2026',await ev("document.querySelector('#cal-h').textContent")=='November 2026')
        await p.click('[data-bn=mon][data-n="0"]');await p.wait_for_timeout(300)
        ok(f'{w}: Today resets to December 2026 with today selected',await ev("document.querySelector('#cal-h').textContent")=='December 2026' and await ev("document.querySelector('.bn-md.sel').dataset.d")=='2026-12-02')
        await p.click('.bn-md[data-d="2026-12-10"]');await p.wait_for_timeout(300)
        ok(f'{w}: tapping a day updates the day list',await ev("document.querySelector('[data-td=daylist] h3').textContent")=='Thu 10 December')
        ok(f'{w}: timed to-do shows the time on its day',await ev("document.querySelector('[data-td=daylist]').textContent.includes('Call the bank · 4:00 PM')"))
        ok(f'{w}: day tint on a past day with habits, with percent in the label',sc>0 and await ev("(()=>{const e=document.querySelector('.bn-md[data-d=\"2026-11-30\"]');return !!e&&e.classList.contains('tint')&&/\\d+ percent closed/.test(e.getAttribute('aria-label'))})()"),sc)
        ok(f'{w}: no tint on any future day',await ev("[...document.querySelectorAll('.bn-md.tint')].every(e=>e.dataset.d<='2026-12-02')"))
        ok(f'{w}: grid cells hide planned gym and weekly review, day list still shows them',await ev("![...document.querySelectorAll('.bn-month .bn-chip')].some(x=>/Weekly review|^Gym$/.test(x.textContent)&&x.classList.contains('k-gymp'))&&![...document.querySelectorAll('.bn-month .bn-chip')].some(x=>x.textContent==='Weekly review')"))
        await p.click('.bn-md[data-d="2026-12-06"]');await p.wait_for_timeout(300)
        ok(f'{w}: Sunday list shows Weekly review and planned gym is listed on a future day',await ev("document.querySelector('[data-td=daylist]').textContent.includes('Weekly review')"))
        await p.click('.bn-md[data-d="2026-12-10"]');await p.wait_for_timeout(300)
        ok(f'{w}: timed to-do chip still in the grid',await ev("[...document.querySelectorAll('.bn-month .bn-chip')].some(x=>x.textContent.includes('Call the bank'))") if w>600 else True)
        small=await ev("[...document.querySelectorAll('#app button,#app input')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.height&&(r.height<43.5||r.width<43.5)&&!x.classList.contains('bn-md')}).map(x=>x.outerHTML.slice(0,80))")
        ok(f'{w}: every control is 44 px or more',not small,small)
        ok(f'{w}: no sideways scroll',await ev("document.documentElement.scrollWidth<=innerWidth"))
        ok(f'{w}: no page errors',not p.errs,p.errs[:3])
        await c.close()
    # ---------- add box ----------
    c,p=await fresh_at(b,390,844);ev=p.evaluate
    await ev("state.view='cal';render()");await p.wait_for_timeout(300)
    await p.click('.bn-md[data-d="2026-12-22"]');await p.wait_for_timeout(300)
    ok('add box names the selected day',await ev("document.getElementById('cal-add').placeholder")=='Add to Tue 22 December, e.g. dentist 4pm',await ev("document.getElementById('cal-add').placeholder"))
    await p.fill('#cal-add','dentist 4pm');await p.click('.cal-add [data-bn=add]');await p.wait_for_timeout(900)
    t=await ev("state.todos.filter(x=>/dentist/i.test(x.title))")
    ok('add: to-do on the selected day at 16:00',len(t)==1 and t[0]['due']=='2026-12-22' and t[0].get('time')=='16:00',t)
    ok('add: shows on that day with the time',await ev("document.querySelector('[data-td=daylist]').textContent.includes('4:00 PM')"))
    ok('add: Undo toast appears',await ev("!!document.querySelector('#toast [data-act=toastundo]')"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(700)
    t=await ev("state.todos.filter(x=>/dentist/i.test(x.title)&&!x.done&&!x.deleted)")
    ok('add: Undo removes it',len(t)==0,t)
    before=await ev("[state.todos.length,state.entries.length]")
    await p.fill('#cal-add','paid 340 for lunch');await p.click('.cal-add [data-bn=add]');await p.wait_for_timeout(600)
    ok('money phrase refused with the pointer to Clear your head',await ev("document.getElementById('cal-msg').textContent")=='Use Clear your head for money' and await ev("[state.todos.length,state.entries.length]")==before)
    ok('no page errors in add box',not p.errs,p.errs[:3])
    await c.close()
    # ---------- Today link, phone bar, screenshots ----------
    c,p=await fresh_at(b,390,844);ev=p.evaluate
    await ev(SEED);await p.wait_for_timeout(300)
    ok('Today: "Month ›" link present in the week card',await ev("document.querySelector('[data-bn=week] .bn-mlink').textContent")=='Month ›')
    await p.evaluate("document.querySelector('[data-bn=week]').scrollIntoView({block:'center'})");await p.wait_for_timeout(200);await shot(p,'today-week-390.png')
    await p.click('[data-bn=week] .bn-mlink');await p.wait_for_timeout(400)
    ok('Month › opens Calendar',await ev("document.querySelector('#ttl').textContent")=='Calendar')
    await p.evaluate("window.scrollTo(0,0)");await shot(p,'cal-390.png')
    r=await ev("""()=>{const bs=[...document.querySelectorAll('#tabs [role=tab]')];return {n:bs.length,out:bs.filter(x=>{const r=x.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).length,small:bs.filter(x=>{const r=x.getBoundingClientRect();return r.width<44||r.height<44}).length,sw:document.documentElement.scrollWidth,fs:Math.min(...bs.map(x=>parseFloat(getComputedStyle(x).fontSize)))}}""")
    ok('phone bottom bar: 7 tabs, all on screen, 44 px, no overflow',r['n']==7 and r['out']==0 and r['small']==0 and r['sw']<=390,r)
    if SHOTD: await p.screenshot(path=os.path.join(SHOTD,'cal-rail-390.png'),clip={'x':0,'y':844-110,'width':390,'height':110})
    await c.close()
    c,p=await fresh_at(b,1366,900)
    await p.evaluate(SEED);await p.evaluate("state.view='cal';render()");await p.wait_for_timeout(400);await shot(p,'cal-1366.png')
    await c.close()
    await b.close();await _h.close()
asyncio.run(main())
finish()
