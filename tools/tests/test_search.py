"""Dashboard-wide search: button and "/" open it, finds meals, amounts, thoughts, usual meals, places; navigation; privacy; states; 44 px."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOT='/tmp/claude-0/-home-user-life-dashboard/8a912fcc-9986-53ff-ac39-7f02d28d5e9f/scratchpad/shots2'
os.makedirs(SHOT,exist_ok=True)
ISO='2026-12-08T10:00:00+05:30'
SEEDJS="""()=>{
 const add=e=>{e.id=uid()+Math.random().toString(36).slice(2,5);e.ts=Date.now();state.entries.push(e);return e.id};
 window.__ids={
  meal:add({type:'meal',date:'2026-12-05',name:'Paneer wrap',kcal:420,p:20,c:40,f:15,portion:'1 wrap'}),
  exp:add({type:'txn',kind:'expense',date:'2026-12-04',amount:450,category:'Food',note:'Dinner with Arnav',account:'km'}),
  th:add({type:'thought',date:'2026-12-03',text:'Wondering about a moot-court podcast',kind:'idea',tags:[]}),
  poker:add({type:'poker',date:'2026-12-01',buyin:500,cashout:900,note:'Friday home game'}),
 };
 state.cfg=Object.assign({},state.cfg,{mealTpl:[{id:'u1',name:'Overnight oats',items:[{name:'Oats',kcal:300,p:10,c:50,f:6,portion:'40 g'}]}],hprivate:{clean:true}});
 state.todos.push({id:'t1',title:'Draft the arbitration memo',done:false,pri:'high',q:'q2'});
 state.days['2026-12-02']=Object.assign({},state.days['2026-12-02'],{note:'Felt strong at the gym today'});
 state.days['2026-12-04']=Object.assign({},state.days['2026-12-04'],{hnotes:{clean:'secretword'}});
 render();
}"""
async def fresh_at(b,w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=(w<500))
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=ISO)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    await p.evaluate(SEEDJS)
    return c,p
async def q(p,text):
    await p.fill('#srch-q',text);await p.wait_for_timeout(350)
    return await p.evaluate("[...document.querySelectorAll('#srch .srch-row')].map(r=>r.querySelector('.srch-t').textContent+' | '+r.querySelector('.srch-s').textContent)")
async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    r=await ev("(()=>{const x=document.getElementById('srch-btn');if(!x)return null;const b=x.getBoundingClientRect();return {w:b.width,h:b.height,top:!!x.closest('.top')}})()")
    ok('search button in the top bar, 44 px',r and r['w']>=44 and r['h']>=44 and r['top'],r)
    ok('sheet closed at start',await ev("!document.getElementById('srch')||document.getElementById('srch').hidden"))
    await p.click('#srch-btn');await p.wait_for_timeout(200)
    ok('button opens the sheet, input focused, right placeholder',await ev("document.activeElement.id==='srch-q'&&document.activeElement.placeholder==='Search meals, money, notes, tasks…'"))
    ok('empty state shows hints',await ev("document.querySelector('#srch-body').textContent.includes('Try')"))
    await p.keyboard.press('Escape');await p.wait_for_timeout(100)
    ok('Escape closes',await ev("document.getElementById('srch').hidden"))
    await p.evaluate("document.activeElement&&document.activeElement.blur()")
    await p.keyboard.press('/');await p.wait_for_timeout(200)
    ok('"/" opens it',await ev("!document.getElementById('srch').hidden&&document.activeElement.id==='srch-q'"))
    await p.keyboard.press('Escape')
    await p.keyboard.press('Control+k');await p.wait_for_timeout(150)
    ok('Ctrl+K opens it',await ev("!document.getElementById('srch').hidden"))
    # finds
    rows=await q(p,'paneer')
    ok('finds a meal',any('Paneer wrap' in x and '420 kcal' in x for x in rows),rows)
    ok('match is highlighted',await ev("!!document.querySelector('#srch mark')"))
    rows=await q(p,'450')
    ok('finds an expense by amount',any('Dinner with Arnav' in x and '₹450' in x for x in rows),rows)
    rows=await q(p,'podcast')
    ok('finds a thought by word',any('moot-court podcast' in x for x in rows),rows)
    rows=await q(p,'oats')
    ok('finds a usual meal',any('Overnight oats' in x for x in rows),rows)
    rows=await q(p,'arbitration')
    ok('finds a task',any('arbitration memo' in x for x in rows),rows)
    rows=await q(p,'gym today')
    ok('finds a day note',any('Felt strong' in x for x in rows),rows)
    rows=await q(p,'5 dec')
    ok('date search "5 dec" finds that day',any('Paneer wrap' in x for x in rows) and not any('Dinner' in x for x in rows),rows)
    rows=await q(p,'poker')
    ok('"poker" offers Money › Poker place',any(x.startswith('Money › Poker') for x in rows),rows)
    ok('poker session also found, grouped under its label',await ev("[...document.querySelectorAll('#srch .srch-g')].some(g=>/^Poker/.test(g.textContent))"))
    # navigate to a place
    await ev("[...document.querySelectorAll('#srch .srch-row')].find(r=>r.textContent.startsWith('Money › Poker')).click()");await p.wait_for_timeout(500)
    st=await ev("({v:state.view,mm:state.mm,closed:document.getElementById('srch').hidden})")
    ok('place navigates to Money › Poker and closes',st['v']=='money' and st['mm']=='poker' and st['closed'],st)
    # navigate to an entry: date and view
    await p.click('#srch-btn');await q(p,'paneer')
    await p.click('#srch .srch-row');await p.wait_for_timeout(500)
    st=await ev("({v:state.view,d:state.date})")
    ok('meal result sets view Fuel and its date',st['v']=='fuel' and st['d']=='2026-12-05',st)
    await p.click('#srch-btn');await q(p,'dinner')
    await p.click('#srch .srch-row');await p.wait_for_timeout(500)
    st=await ev("({v:state.view,d:state.date})")
    ok('expense result sets view Money and its date',st['v']=='money' and st['d']=='2026-12-04',st)
    await p.click('#srch-btn');await q(p,'podcast')
    await p.click('#srch .srch-row');await p.wait_for_timeout(500)
    st=await ev("({v:state.view,d:state.date})")
    ok('thought result opens Thoughts on its date',st['v']=='thoughts' and st['d']=='2026-12-03',st)
    await p.click('#srch-btn');await q(p,'usual')
    await ev("[...document.querySelectorAll('#srch .srch-row')].find(r=>r.textContent.startsWith('Overnight')).click()");await p.wait_for_timeout(500)
    ok('usual meal result opens Fuel',await ev("state.view==='fuel'"))
    # recents
    await p.click('#srch-btn');await p.wait_for_timeout(200)
    ok('recent searches are listed',await ev("[...document.querySelectorAll('#srch .srch-chip')].some(c=>c.textContent==='usual')"))
    # no result
    await q(p,'zzzqqq')
    ok('no-result message',await ev("document.querySelector('#srch-body').textContent.trim()==='Nothing found for “zzzqqq”.'"))
    # private and hidden
    rows=await q(p,'secretword');rows2=await q(p,'porn');rows3=await q(p,'clean')
    ok('private habit notes and names are never found',not rows and not rows2 and not any('secretword' in x for x in rows3),(rows,rows2,rows3))
    await ev("localStorage.setItem('th.hide','1')")
    await ev("window.ldSearch.close();window.ldSearch.open()")
    rows=await q(p,'moot-court')
    ok('hidden Thoughts are not searchable',not rows,rows)
    await ev("localStorage.removeItem('th.hide');state.moneyHide=true;window.ldSearch.close();window.ldSearch.open()")
    rows=await q(p,'450')
    ok('hidden money amounts are not matched or shown',not any('Dinner' in x for x in rows),rows)
    rows=await q(p,'dinner')
    ok('hidden money shows masked amount',any('₹ ••••' in x and '450' not in x for x in rows),rows)
    await ev("state.moneyHide=false;window.ldSearch.close()")
    # show all
    await ev("for(let i=0;i<20;i++)state.entries.push({id:'bulk'+i,type:'meal',date:'2026-11-'+String(10+i%15),name:'Bulkfood '+i,kcal:100+i,ts:i});window.ldSearch.open()")
    await q(p,'bulkfood')
    n=await ev("document.querySelectorAll('#srch .srch-row').length");more=await ev("document.querySelector('.srch-more')&&document.querySelector('.srch-more').textContent")
    ok('max 8 per group with Show all N',n==8 and more=='Show all 20',(n,more))
    await p.click('.srch-more');await p.wait_for_timeout(200)
    ok('Show all expands',await ev("document.querySelectorAll('#srch .srch-row').length")==20)
    ok('newest first within a group',await ev("document.querySelector('#srch .srch-s').textContent.startsWith('24 Nov')"))
    ok('every control 44 px',await ev("[...document.querySelectorAll('#srch button')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<43.5)}).length")==0,
       await ev("[...document.querySelectorAll('#srch button')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<43.5)}).map(x=>x.outerHTML.slice(0,80))"))
    ok('no sideways scroll',await ev("document.documentElement.scrollWidth<=innerWidth"))
    # screenshot with results
    await ev("window.ldSearch.close();window.ldSearch.open()")
    await q(p,'d')
    await q(p,'poker')
    await p.screenshot(path=os.path.join(SHOT,'search-poker.png'))
    await q(p,'dinner 450')
    await p.screenshot(path=os.path.join(SHOT,'search-expense.png'))
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close()
    await b.close();await _h.close()
asyncio.run(main())
finish()
