"""Tell the dashboard: a mic button beside + Log, a sheet that parses what he says on the device (no AI, no network) into Wispr items.
Non-money items apply at once with Undo all; money and anything not understood wait in Needs you."""
import sys,os,asyncio,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOT=os.path.join(os.path.dirname(_h.TOOLS),'screenshots')
SAY="drank 500 ml, weight 69.8, paid 340 for lunch from KM split with Wrik, ran 3 km in 14:23, email JSA HR tomorrow 5 PM"
SNAP="""(()=>{const T=todayStr(),d=day(T);return {water:totals(T).water,weight:d.weight==null?null:d.weight,acts:JSON.stringify((d.acts||d.activities||[])).length,
 todo:state.todos.filter(t=>t.title==='Email JSA HR').length,txn:state.entries.filter(e=>e.type==='txn'&&e.amount===340).length}})()"""
async def fresh_at(b,w=390,h=844,speech=True,iso='2026-11-30T10:00:00+05:30'):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    if speech: await p.add_init_script("window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=()=>{this.onresult&&this.onresult({results:[[{transcript:'water 250'}]]});this.onend&&this.onend()};this.stop=()=>{}}")
    else: await p.add_init_script("delete window.SpeechRecognition;delete window.webkitSpeechRecognition")
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    return c,p
async def main():
    b=await _h.launch()
    for w,h in((390,844),(1366,800)):
        c,p=await fresh_at(b,w,h);ev=p.evaluate
        r=await ev("""()=>{const f=document.getElementById('fab').getBoundingClientRect(),m=document.getElementById('vmic');if(!m)return null;const r=m.getBoundingClientRect();
          return {w:r.width,h:r.height,left:r.right<=f.left,vis:r.width>0,al:m.getAttribute('aria-label'),dy:Math.abs((r.top+r.bottom)/2-(f.top+f.bottom)/2),sw:document.documentElement.scrollWidth,iw:innerWidth}}""")
        ok(f'{w}: mic button sits left of + Log, 44 px or more, labelled',r and r['vis'] and r['left'] and r['w']>=44 and r['h']>=44 and r['al']=='Tell the dashboard' and r['dy']<6 and r['sw']<=r['iw'],r)
        await p.screenshot(path=os.path.join(SHOT,f'voice-mic-{w}.png'))
        await p.click('#vmic');await p.wait_for_timeout(300)
        r=await ev("()=>({f:document.activeElement&&document.activeElement.id,h:document.querySelector('#layer h2').textContent,hint:document.querySelector('#layer').innerText.includes('Mac: press your Wispr Flow shortcut and speak. iPhone: switch to the Wispr keyboard, or tap 🎤.'),ph:document.querySelector('#vx-text').placeholder.startsWith('Say or type anything'),mic:!!document.querySelector('[data-x=vlisten]')})")
        ok(f'{w}: sheet opens, textarea focused, hint and placeholder shown, 🎤 offered when supported',r['f']=='vx-text' and r['h']=='Tell the dashboard' and r['hint'] and r['ph'] and r['mic'],r)
        await p.screenshot(path=os.path.join(SHOT,f'voice-sheet-{w}.png'))
        await p.click('[data-x=vlisten]');await p.wait_for_timeout(200)
        ok(f'{w}: dictation fills the box',await ev("document.querySelector('#vx-text').value")=='water 250')
        await c.close()
    # unsupported: no 🎤 button
    c,p=await fresh_at(b,speech=False)
    await p.click('#vmic');await p.wait_for_timeout(300)
    ok('Web Speech button hidden when the browser lacks it',await p.evaluate("!document.querySelector('[data-x=vlisten]')")  and await p.evaluate("!!document.querySelector('#vx-text')"))
    await c.close()
    # the multi-clause message
    c,p=await fresh_at(b);ev=p.evaluate
    await p.evaluate("()=>{state.det.needs=true;state.det.wispr=true;render()}")
    before=await ev(SNAP)
    await p.click('#vmic');await p.fill('#vx-text',SAY);await p.click('[data-x=vsend]');await p.wait_for_timeout(1200)
    after=await ev(SNAP);toast=await ev("document.querySelector('#toast').innerText")
    ok('send: water, weight, run and task applied',after['water']-before['water']==500 and after['weight']==69.8 and after['todo']==1,(before,after))
    ok('send: toast counts the logged and the money to confirm',toast.startswith('Logged 4 · 1 to confirm') and 'Undo all' in toast and 'not understood' not in toast,toast)
    ok('send: money is not applied, it waits in Needs you',after['txn']==0 and await ev("(document.body.innerText.match(/Approve/g)||[]).length>=1"))
    await p.wait_for_timeout(3600)
    ok('send: nothing is applied twice',(await ev(SNAP))['water']-before['water']==500 and (await ev(SNAP))['todo']==1)
    items=await ev("XS.props.filter(p=>/-voice-/.test(p.id)).flatMap(p=>p.items.map(i=>({s:i.src,k:i.kind,a:i.auto})))")
    ok('items are auto with src voice-<ts>#n',len(items)==5 and all(i['a'] and i['s'].startswith('voice-') and i['s'].split('#')[1]==str(n) for n,i in enumerate(items)),items)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(500)
    u=await ev(SNAP)
    ok('Undo all reverts the logged items and clears the waiting one',u['water']==before['water'] and u['todo']==0 and u['weight']==before['weight'] and await ev("(document.body.innerText.match(/Approve/g)||[]).length")==0,u)
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close()
    # unknown clause -> ask with three options
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("()=>{state.det.needs=true;state.det.wispr=true;render()}")
    await p.click('#vmic');await p.fill('#vx-text','water 250. blorp the zang');await p.click('[data-x=vsend]');await p.wait_for_timeout(1200)
    toast=await ev("document.querySelector('#toast').innerText")
    ok('unknown clause: toast says how many were not understood',toast.startswith('Logged 1 · 1 not understood'),toast)
    txt=await ev("document.body.innerText")
    ok('unknown clause: waits in Needs you with the three options','Didn’t catch: “blorp the zang”' in txt and all(x in txt for x in ['Add as task','Add to today’s note','Save as thought','Dismiss']),txt[-400:])
    await p.click('button[data-x=wopt][data-o="0"]');await p.wait_for_timeout(600)
    ok('unknown clause: Add as task saves it as a task',await ev("state.todos.some(t=>t.title==='Blorp the zang')"))
    await c.close()
    # unsent text survives a reload
    c,p=await fresh_at(b)
    await p.click('#vmic');await p.fill('#vx-text','half written thought');await p.wait_for_timeout(200)
    await p.reload();await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    await p.click('#vmic');await p.wait_for_timeout(300)
    ok('unsent text survives a reload',await p.evaluate("document.querySelector('#vx-text').value")=='half written thought')
    await c.close()
    await b.close();await _h.close()
asyncio.run(main())
finish()
