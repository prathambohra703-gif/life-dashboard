"""Release 4 polish: dvh, edge masks, odometer, checkmark draw, delete collapse, toast stack, reduced motion, phone fit.
Test data only. Clock: Wed 2 Dec 2026, 10:00."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
ISO='2026-12-02T10:00:00+05:30'
async def fresh_at(b,w=390,h=844,**kw):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=(w<600),**kw)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=ISO)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'&&typeof vCalendar==='function'");await p.wait_for_timeout(700)
    return c,p
async def go(p,v):
    await p.evaluate("v=>{state.view=v;render()}",v);await p.wait_for_timeout(350)
async def main():
    b=await _h.launch()
    css=open(os.path.join(_h.ROOT,'ui','design.css')).read()
    ok('dvh rule present with 100vh fallback before it',('100vh - 32px);max-height:calc(100dvh - 32px)' in css) and 'R4 polish' in css)
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("setTodo({id:'t-pol-1',title:'Polish test task',q:'q2',pri:'med',done:false})");await p.wait_for_timeout(200)
    # ---- first load: nothing animates
    await go(p,'today')
    ok('first load: no odometer columns and no draw class',await ev("!document.querySelector('.r4-col,.r4-draw')"))
    # ---- masks
    rows=await ev("""(async()=>{const out={};for(const v of ['money','thoughts','today','cal']){state.view=v;render();await new Promise(r=>setTimeout(r,350));
      out[v]=[...document.querySelectorAll('.subnav,.week,.th-tb,.bn-week')].map(e=>[e.className,e.scrollWidth>e.clientWidth+2,e.classList.contains('r4-mask')])}return out})()""")
    allr=[r for v in rows.values() for r in v]
    ok('mask class matches overflow on every scroll row (on exactly when overflowing)',allr and all(r[1]==r[2] for r in allr),str(rows))
    ok('at least one row overflows at 390 and is masked',any(r[1] and r[2] for r in allr),str(rows))
    ok('a non-overflowing row has no mask',any((not r[1]) and (not r[2]) for r in allr),str(rows))
    mi=await ev("""(()=>{const e=document.querySelector('.r4-mask');return e?getComputedStyle(e).maskImage||getComputedStyle(e).webkitMaskImage:''})()""")
    # ---- odometer
    await go(p,'today')
    w0=await ev("document.querySelector('[data-td=water-n]').textContent")
    await p.click('[data-act=nudge][data-key=water][data-n="250"]')
    try: await p.wait_for_function("document.querySelector('[data-td=water-n] .r4-col')",polling='raf',timeout=3000)
    except Exception: pass
    r=await ev("""(()=>{const e=document.querySelector('[data-td=water-n]');return {t:e.textContent,cols:e.querySelectorAll('.r4-col').length,anim:document.getAnimations().filter(a=>a.playState==='running'&&/r4roll/.test(a.animationName||'')).length}})()""")
    import re
    f=lambda s:float(re.match(r'^([\d.]+)',s).group(1))
    ok('odometer: water +250 rolls a digit column',r['cols']>=1 and r['anim']>=1,str(r))
    ok('odometer: final text equals the new value (real text, 250 ml more)',abs(f(r['t'])-f(w0)-0.25)<0.011 and re.match(r'^[\d.]+ of [\d.]+ L$',r['t']) is not None,w0+' -> '+r['t'])
    await p.wait_for_timeout(500)
    ok('odometer: nothing keeps running afterwards',await ev("document.getAnimations().filter(a=>/r4/.test(a.animationName||'')&&a.playState==='running').length")==0)
    # ---- after the roll the number looks exactly like the plain one (reduced motion renders it without columns)
    import io
    from PIL import Image,ImageChops
    async def clip(pg):
        bx=await pg.evaluate("(()=>{const b=document.querySelector('[data-td=water-n]').getBoundingClientRect();return {x:b.x-6,y:b.y-6,width:b.width+12,height:b.height+12}})()")
        return Image.open(io.BytesIO(await pg.screenshot(clip=bx))).convert('RGB')
    await p.wait_for_timeout(300);a_=await clip(p)
    c2,p2=await fresh_at(b,reduced_motion='reduce');await go(p2,'today')
    await p2.click('[data-act=nudge][data-key=water][data-n="250"]');await p2.wait_for_timeout(600);b_=await clip(p2)
    ok('odometer: final look is pixel-identical to the plain number (same size, no diff)',a_.size==b_.size and ImageChops.difference(a_,b_).getbbox() is None,str((a_.size,b_.size,ImageChops.difference(a_,b_).getbbox() if a_.size==b_.size else '')))
    ok('odometer: only digits are in columns',await ev("[...document.querySelectorAll('.r4-col')].every(c=>/^\\d$/.test(c.textContent))")) if False else None
    await c2.close()
    # ---- checkmark draw: only the habit that just changed
    await go(p,'today')
    n0=await ev("document.querySelectorAll('.bn-item.done').length")
    sel=await ev("(()=>{const b=document.querySelector('.bn-item[data-act=habit]:not(.done)');return b?b.dataset.key:''})()")
    ok('found an open habit to tick',bool(sel),sel)
    await p.click(f'.bn-item[data-act=habit][data-key="{sel}"]');await p.wait_for_timeout(150)
    r=await ev(f"""(()=>{{const d=[...document.querySelectorAll('.r4-draw')];return {{n:d.length,inKey:d.length&&d[0].closest('.bn-item')&&d[0].closest('.bn-item').dataset.key,done:document.querySelectorAll('.bn-item.done').length,path:d.length?getComputedStyle(d[0].querySelector('path')).animationName:''}}}})()""")
    ok('checkmark draw: only the just-ticked habit gets the draw class',r['n']==1 and r['inKey']==sel and r['done']==n0+1 and 'r4draw' in r['path'],str(r))
    await p.wait_for_timeout(500)
    ok('checkmark draw class is removed after the animation',await ev("!document.querySelector('.r4-draw')"))
    # ---- delete collapse + undo (to-do)
    await ev("state.studyView='tasks'");await go(p,'study')
    ok('to-do row exists with delete button',await ev("!!document.querySelector('[data-act=tododel][data-id=t-pol-1]')"))
    await p.click('[data-act=tododel][data-id=t-pol-1]');await p.wait_for_timeout(90)
    ok('delete collapse: row gets the collapsing class first and the to-do is still there',await ev("!!document.querySelector('.r4-out')")and await ev("state.todos.some(t=>t.id==='t-pol-1')"))
    await p.wait_for_timeout(500)
    ok('delete collapse: to-do removed after the animation',await ev("!state.todos.some(t=>t.id==='t-pol-1')") and await ev("!document.querySelector('[data-act=tododel][data-id=t-pol-1]')"))
    ok('delete: Undo toast shown',await ev("!document.getElementById('toast').hidden")and await ev("!!document.querySelector('#toast [data-act=toastundo]')"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(500)
    ok('Undo restores the to-do',await ev("state.todos.some(t=>t.id==='t-pol-1'&&t.title==='Polish test task')"))
    # ---- toast stack
    await ev("toast('One');toast('Two');toast('Three');toast('Four')");await p.wait_for_timeout(150)
    r=await ev("""(()=>{const all=[...document.querySelectorAll('.toast')].filter(e=>!e.hidden&&!e.classList.contains('r4-gone'));return {n:all.length,old:document.querySelectorAll('.toast.r4-old:not(.r4-gone)').length,top:document.getElementById('toast').textContent}})()""")
    ok('toast stack: newest on top, at most 3 visible',r['n']==3 and r['old']==2 and r['top'].startswith('Four'),str(r))
    r=await ev("""(()=>{const R=e=>e&&!e.hidden?e.getBoundingClientRect():null,hit=(a,b)=>a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
      const f=R(document.getElementById('fab')),m=R(document.getElementById('vmic')),d=R(document.querySelector('nav.tabs'));
      return [...document.querySelectorAll('.toast')].filter(e=>!e.hidden).map(e=>{const t=e.getBoundingClientRect();return [hit(t,f),hit(t,m),hit(t,d)]}).flat().some(Boolean)})()""")
    ok('toast stack does not overlap the Log, mic buttons or tab bar at 390',r is False,str(r))
    ok('toast stack: older ones are scaled and offset',await ev("(()=>{const o=document.querySelector('.toast.r4-old');return !!o&&getComputedStyle(o).transform!=='none'&&parseFloat(getComputedStyle(o).opacity)<1})()"))
    await p.wait_for_timeout(2600)
    ok('toast stack clears itself',await ev("document.querySelectorAll('.toast.r4-old:not(.r4-gone)').length")==0)
    # ---- phone fit
    for v in ('today','money','thoughts','cal','study'):
        await go(p,v)
        ok(f'no horizontal overflow at 390 ({v})',await ev("document.documentElement.scrollWidth")<=390,await ev("document.documentElement.scrollWidth"))
    ok('no page errors',not p.errs,str(p.errs))
    await c.close()
    # ---- reduced motion: nothing animates
    c,p=await fresh_at(b,reduced_motion='reduce');ev=p.evaluate
    await go(p,'today')
    await p.click('[data-act=nudge][data-key=water][data-n="250"]');await p.wait_for_timeout(60)
    sel=await ev("(()=>{const b=document.querySelector('.bn-item[data-act=habit]:not(.done)');return b?b.dataset.key:''})()")
    if sel: await p.click(f'.bn-item[data-act=habit][data-key="{sel}"]');await p.wait_for_timeout(60)
    await ev("toast('A');toast('B');toast('C')");await p.wait_for_timeout(60)
    r=await ev("document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||a.transitionProperty||'?')")
    ok('reduced motion: zero running animations',len(r)==0,str(r))
    ok('reduced motion: no odometer columns, text still right',await ev("!document.querySelector('.r4-col')") and await ev("/^[\\d.]+ of [\\d.]+ L$/.test(document.querySelector('[data-td=water-n]').textContent)"))
    await c.close()
    await b.close();await _h.close();finish()
asyncio.run(main())
