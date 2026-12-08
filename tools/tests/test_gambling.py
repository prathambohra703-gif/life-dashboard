"""Gambling (was Poker): games, bets, legacy poker entries, exam mode, Wispr bet; recurring posted once; Set today's balances."""
import sys,os,asyncio,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS','')

async def fresh_at(b,iso='2026-12-01T10:00:00+05:30'):
    c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    await p.evaluate("()=>{state.det.needs=true;state.det.wispr=true;render()}")
    return c,p

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    SEED_JS="""()=>{
      LD.write('config','main',{pkTables:[{id:'t5day',name:'5 Day Sesh',game:'poker',players:['Meet','Wrik','Harsha','Raghav']},{id:'tmumbai',name:'Mumbai',game:'poker',players:['Shreyaans']}]});
      const E=(id,o)=>LD.write('entries',id,{date:'2026-12-01',ts:Date.now(),...o});
      E('s1',{type:'debt',person:'Meet',amount:21450,table:'t5day',game:'poker'});
      E('s2',{type:'debt',person:'Raghav',amount:16500,table:'t5day',game:'poker'});
      E('s3',{type:'owe',person:'Harsha',amount:1000,table:'t5day',game:'poker'});
      E('s4',{type:'owe',person:'Shreyaans',amount:7000,table:'tmumbai',game:'poker'});
      E('s5',{type:'owe',person:'Adit',amount:3250,game:'fifa'});
      E('b1',{type:'bet',game:'poker',table:'t5day',stake:37950,ret:1000});
      E('b2',{type:'bet',game:'poker',table:'tmumbai',stake:0,ret:7000});
      E('b3',{type:'bet',game:'fifa',stake:0,ret:3250});
    }"""
    await ev(SEED_JS);await p.wait_for_timeout(500)
    await ev("state.view='money';state.mm='poker';render()");await p.wait_for_timeout(300)
    T=lambda sel:p.inner_text(sel)
    row=lambda t,n:f".gb-tab[data-table={t}] .gb-p[data-p={n}]"
    # ---- tab, defaults, old clutter gone
    ok('sub-tab is labelled Gambling',await ev("document.querySelector('.subnav [data-v=poker]').textContent")=='Gambling')
    ok('default games are Poker and FIFA',await ev("gbGames().map(g=>g.name).join('|')")=='Poker|FIFA')
    ok('old Poker tools fold, Tables card and Other people card are gone',await ev("!document.querySelector('details.fold[data-det=gpoker]')&&![...document.querySelectorAll('#app h2')].some(h=>/Poker tools|Other people|^Tables|Log a result/.test(h.textContent))"))
    # ---- summary strip
    st=(await T('.gb-all')).lower()
    ok('summary: To collect 11,250, To pay 37,950, Net this month -26,700',all(x in st for x in ['to collect','₹11,250','to pay','₹37,950','net this month','−₹26,700']),st)
    # ---- tables
    ok('two table cards with names and game chip',await ev("[...document.querySelectorAll('.gb-tab h2')].map(h=>h.textContent.replace(/\\s+/g,' ').trim()).join('|')")=='5 Day Sesh Poker|Mumbai Poker')
    ok('5 Day Sesh total: you pay 36,950',"You pay ₹36,950" in await T('.gb-tab[data-table=t5day] .gb-tot'))
    ok('Mumbai total: you get 7,000',"You get ₹7,000" in await T('.gb-tab[data-table=tmumbai] .gb-tot'))
    ok('Meet: you owe 21,450',"you owe ₹21,450" in await T(row('t5day','Meet')))
    ok('Raghav: you owe 16,500',"you owe ₹16,500" in await T(row('t5day','Raghav')))
    ok('Harsha: owes you 1,000',"owes you ₹1,000" in await T(row('t5day','Harsha')))
    ok('Wrik: settled, no Settle button',"settled" in await T(row('t5day','Wrik')) and await ev("!document.querySelector('.gb-tab[data-table=t5day] .gb-p[data-p=Wrik] [data-act=gset]')"))
    ok('Shreyaans under Mumbai owes you 7,000',"owes you ₹7,000" in await T(row('tmumbai','Shreyaans')))
    ok('Not at a table: Adit owes you 3,250 with Settle',"owes you ₹3,250" in await T('.gb-loose') and await ev("!!document.querySelector('.gb-loose [data-act=gset]')"))
    ok('each table has Add result and Edit table',await ev("document.querySelectorAll('.gb-tab [data-act=gtlog]').length===2&&document.querySelectorAll('.gb-tab [data-act=gtedit]').length===2&&!!document.querySelector('[data-act=gtnew]')"))
    # ---- games and recent
    ok('games: one line each with net this month, all time, sessions',await ev("(()=>{const l=[...document.querySelectorAll('.gb-gl')].map(x=>x.innerText.replace(/\\s+/g,' '));return l.length===2&&/Poker 2 sessions −₹29,950 this month −₹29,950 all time/.test(l[0])&&/FIFA 1 session \\+₹3,250 this month/.test(l[1])})()"),await ev("[...document.querySelectorAll('.gb-gl')].map(x=>x.innerText)"))
    await p.click('.gb-gl[data-id=poker]');await p.wait_for_timeout(250)
    ok('tap a game: detail sheet with chart and last results',await ev("!!document.querySelector('#layer .gb-game[data-game=poker] svg.gb-cum polyline')&&document.querySelectorAll('#layer .gb-res').length===2"))
    await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(150)
    ok('recent results: bets listed with table name',await ev("(()=>{const l=[...document.querySelectorAll('.gb-recent .li')].map(x=>x.innerText.replace(/\\s+/g,' '));return l.length===3&&l.some(t=>/Poker · 5 Day Sesh/.test(t)&&/−₹36,950/.test(t))})()"))
    ok('Gambling page has no Stake or Returned or ROI wording',await ev("!/Stake|Returned|ROI|rawdown/.test(document.querySelector('#app').innerText)"))
    if SHOTS:
        await ev("window.scrollTo(0,0)");await p.screenshot(path=os.path.join(SHOTS,'gamb2-top-390.png'))
        await p.screenshot(path=os.path.join(SHOTS,'gamb2-full-390.png'),full_page=True)
    # ---- settle
    await p.click(row('t5day','Harsha')+' [data-act=gset]');await p.wait_for_timeout(250)
    ok('settle sheet: amount prefilled, account, date',await ev("(()=>{const f=document.querySelector('form[data-form=gset]');return f.amount.value==='1000'&&!!f.account&&f.date.value==='2026-12-01'})()"))
    fc0=await ev("accountBal(C().accounts.find(a=>a.id==='fc')).b")
    await p.select_option('form[data-form=gset] select[name=account]','fc');await p.click('form[data-form=gset] button[type=submit]');await p.wait_for_timeout(300)
    ok('settle Harsha writes a repay with account, table and game',await ev("state.entries.some(e=>e.type==='repay'&&e.person==='Harsha'&&e.amount===1000&&e.account==='fc'&&e.table==='t5day'&&e.game==='poker')"))
    ok('Harsha row now settled; table total updates',"settled" in await T(row('t5day','Harsha')) and "You pay ₹37,950" in await T('.gb-tab[data-table=t5day] .gb-tot'))
    ok('bank balance updated by the settlement',await ev("accountBal(C().accounts.find(a=>a.id==='fc')).b")-fc0==1000)
    ok('summary: To collect 10,250 now',"₹10,250" in await T('.gb-all'))
    await p.click(row('t5day','Meet')+' [data-act=gset]');await p.wait_for_timeout(250)
    await p.fill('form[data-form=gset] input[name=amount]','1450');await p.select_option('form[data-form=gset] select[name=account]','km')
    await p.click('form[data-form=gset] button[type=submit]');await p.wait_for_timeout(300)
    ok('part payment to Meet writes paid with account and table',await ev("state.entries.some(e=>e.type==='paid'&&e.person==='Meet'&&e.amount===1450&&e.account==='km'&&e.table==='t5day')") and "you owe ₹20,000" in await T(row('t5day','Meet')))
    await p.click('.gb-loose [data-act=gset]');await p.wait_for_timeout(250)
    await p.click('form[data-form=gset] button[type=submit]');await p.wait_for_timeout(300)
    ok('settling Adit tags the game and clears Not at a table',await ev("state.entries.some(e=>e.type==='repay'&&e.person==='Adit'&&e.game==='fifa'&&!e.table)&&!document.querySelector('.gb-loose')"))
    # ---- log a result
    await p.click('.gb-tab[data-table=tmumbai] [data-act=gtlog]');await p.wait_for_timeout(250)
    ok('Add result preselects the table and game',await ev("(()=>{const f=document.querySelector('form[data-form=glog]');return f.table.value==='tmumbai'&&f.game.value==='poker'&&document.querySelector('form[data-form=glog] input[name=ln_p]').value==='Shreyaans'})()"))
    await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(150)
    await p.click('[data-act=gblog]');await p.wait_for_timeout(250)
    ok('log sheet: game, table, date, Won/Lost, net result, note',await ev("(()=>{const f=document.querySelector('form[data-form=glog]');return !!f.game&&!!f.table&&!!f.date&&f.wl.length===2&&!!f.amount&&!!f.note})()"))
    await p.select_option('form[data-form=glog] select[name=game]','fifa')
    ok('table list is filtered by game (FIFA has none)',await ev("[...document.querySelectorAll('form[data-form=glog] select[name=table] option')].map(o=>o.value).join()")=='')
    await p.select_option('form[data-form=glog] select[name=game]','poker')
    await p.select_option('form[data-form=glog] select[name=table]','t5day')
    await p.check('form[data-form=glog] input[name=wl][value=lost]')
    await p.fill('form[data-form=glog] input[name=amount]','5000');await p.fill('form[data-form=glog] input[name=note]','Sat night')
    await p.fill('form[data-form=glog] input[name=ln_p] >> nth=0','Wrik');await p.fill('form[data-form=glog] input[name=ln_a] >> nth=0','5000')
    ok('Lost switches the line direction to you owe',await ev("document.querySelector('form[data-form=glog] select[name=ln_d]').value")=='debt')
    await p.click('form[data-form=glog] button[type=submit]');await p.wait_for_timeout(300)
    ok('Lost stores stake=amount, ret=0, with table',await ev("state.entries.some(e=>e.type==='bet'&&e.stake===5000&&e.ret===0&&e.table==='t5day'&&e.game==='poker'&&e.note==='Sat night')"))
    ok('settlement line creates a debt tagged with table and game',await ev("state.entries.some(e=>e.type==='debt'&&e.person==='Wrik'&&e.amount===5000&&e.table==='t5day'&&e.game==='poker')") and "you owe ₹5,000" in await T(row('t5day','Wrik')))
    await p.click('[data-act=gblog]');await p.wait_for_timeout(250)
    await p.check('form[data-form=glog] input[name=wl][value=won]')
    await p.fill('form[data-form=glog] input[name=amount]','2000');await p.fill('form[data-form=glog] input[name=ln_p] >> nth=0','Zed');await p.fill('form[data-form=glog] input[name=ln_a] >> nth=0','2000')
    await p.click('form[data-form=glog] button[type=submit]');await p.wait_for_timeout(300)
    ok('Won stores stake 0, ret=amount; line owes you; no table means Not at a table',await ev("state.entries.some(e=>e.type==='bet'&&e.stake===0&&e.ret===2000&&!e.table)&&state.entries.some(e=>e.type==='owe'&&e.person==='Zed'&&e.game==='poker'&&!e.table)") and "owes you ₹2,000" in await T('.gb-loose'))
    # ---- edit table, new table
    await p.click('.gb-tab[data-table=tmumbai] [data-act=gtedit]');await p.wait_for_timeout(250)
    await p.fill('#layer textarea[name=players]','Shreyaans, Dev');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('edit table adds a player shown as settled',"settled" in await T(row('tmumbai','Dev')))
    await p.click('[data-act=gtnew]');await p.wait_for_timeout(250)
    await p.fill('#layer input[name=name]','Goa');await p.fill('#layer textarea[name=players]','Ria');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('new table saved with game and players',await ev("(()=>{const t=C().pkTables.find(x=>x.name==='Goa');return !!t&&t.game==='poker'&&t.players.join()==='Ria'&&!!document.querySelector('.gb-tab[data-table=\\''+t.id+'\\']')})()"))
    # ---- edit a recent result and delete
    await p.click('.gb-recent .li >> nth=0');await p.wait_for_timeout(250)
    ok('tap a recent result opens the edit sheet with Delete',await ev("!!document.querySelector('#layer form[data-form=edit] input[name=stake]')&&!!document.querySelector('#layer [data-act=entdel]')"))
    await p.click('#layer [data-act=entdel]');await p.wait_for_timeout(250)
    ok('delete from the sheet removes it, closes the sheet and offers undo',await ev("state.entries.filter(x=>x.type==='bet').length")==4 and await ev("!document.querySelector('#layer .sheet')&&!!document.querySelector('#toast [data-act=undo]')"))
    await p.click('#toast [data-act=undo]');await p.wait_for_timeout(250)
    # ---- add game, legacy poker, overview line
    await p.click('[data-act=gbnew]');await p.wait_for_timeout(200)
    await p.fill('#layer input[name=name]','Cricket bets');await p.fill('#layer input[name=opening]','500')
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('add game: saved with opening and date, defaults kept',await ev("(()=>{const g=C().games.find(x=>x.name==='Cricket bets');return !!g&&g.id==='cricket-bets'&&g.opening===500&&g.since==='2026-12-01'&&C().games.map(x=>x.id).join()==='poker,fifa,cricket-bets'})()") and await ev("!!document.querySelector('.gb-gl[data-id=cricket-bets]')"))
    await p.click('.gb-gl[data-id=cricket-bets]');await p.wait_for_timeout(250)
    await p.click('#layer [data-act=gbremove]');await p.wait_for_timeout(300)
    ok('remove hides the game and keeps entries; Bring back restores it',await ev("!document.querySelector('.gb-gl[data-id=cricket-bets]')&&!gbGames().some(g=>g.id==='cricket-bets')") and await ev("!!document.querySelector('[data-act=gbrestore][data-id=cricket-bets]')"))
    await p.click('[data-act=gbrestore][data-id=cricket-bets]');await p.wait_for_timeout(300)
    await ev("addEntry({type:'poker',buyin:500,cashout:300,date:todayStr(),hours:2,note:'old'});render()");await p.wait_for_timeout(250)
    ok('legacy poker entry counts as a poker result',await ev("gbOverall().rows.find(x=>x.g.id==='poker').n")==5)
    ok('month report includes bets and legacy sessions',await ev("/## Gambling/.test(monthMd(todayStr().slice(0,7)))"))
    ok('export carries bet entries',await ev("exportPayload().entries.filter(e=>e.type==='bet').length")==5)
    # legacy pktab entries still count in the table total
    await ev("addEntry({type:'pktab',table:'tmumbai',amount:500,note:'old tab',date:todayStr()});render()");await p.wait_for_timeout(250)
    ok('legacy pktab entries add to the table total',"You get ₹7,500" in await T('.gb-tab[data-table=tmumbai] .gb-tot'))
    # ---- planner
    ok('planner link is the only tools link at the bottom',await ev("document.querySelectorAll('.gb-foot [data-act=gplan]').length")==1)
    await p.click('[data-act=gplan]');await p.wait_for_timeout(300)
    ok('planner sheet opens with plan, progress and analytics',await ev("['Bankroll planner and stats','Plan and calculator','Progress','Poker analytics'].every(h=>[...document.querySelectorAll('#layer h2')].some(x=>x.textContent.startsWith(h)))"))
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'gamb2-planner-390.png'))
    await p.click('#layer .gb-plan [data-act=sheetclose]');await p.wait_for_timeout(150)
    sm=await ev("""(()=>{const out=[];document.querySelectorAll('#app button,#app a[href],#app select,#app input,#app summary,#app .li[role=button]').forEach(el=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return;if(el.type==='radio'||el.type==='checkbox')return;if(r.height<43.5||r.width<43.5)out.push(el.className+'|'+(el.textContent||'').slice(0,20)+'|'+Math.round(r.width)+'x'+Math.round(r.height))});return out})()""")
    ok('no small controls on the Gambling page',not sm,sm)
    ok('no horizontal scroll at 390',await ev("document.documentElement.scrollWidth")<=390)
    # ---- masking
    ok('private amounts are masked on Gambling',await ev("(()=>{state.moneyHide=true;state.mm='poker';render();const t=document.querySelector('#app').innerText;state.moneyHide=false;render();return !/₹\\d/.test(t.split('Money')[1]||t)})()"))
    await ev("saveCfg({games:C().games.filter(g=>g.id!=='cricket-bets')})")
    await ev("state.view='money';state.mm='spend';render()");await p.wait_for_timeout(200)
    ok('Money Overview shows a Gambling line',await ev("/Gambling this month/.test(document.querySelector('#app').innerText)"))
    await ev("state.mm='poker';render()");await p.wait_for_timeout(150)
    # ---- exam mode
    await ev("saveCfg({examMode:'on'});render()");await p.wait_for_timeout(300)
    ok('exam mode: Gambling tab hidden and view falls back',await ev("![...document.querySelectorAll('.subnav button')].some(b=>b.textContent==='Gambling')&&state.mm==='spend'")and 'Exam mode is on, so Gambling is hidden' in await p.inner_text('#app'))
    ok('exam mode: no Gambling line on Overview',await ev("!/Gambling this month/.test(document.querySelector('#app').innerText)"))
    await ev("saveCfg({examMode:'off'});render()")

    # ---- Wispr: bet and poker wait for approval, apply once
    await ev("state.view='today';render()");await p.wait_for_timeout(200)
    items=[{'src':'g1#0','kind':'bet','game':'Poker','stake':500,'ret':900,'note':'night game','date':'2026-12-01','auto':True},
           {'src':'g1#1','kind':'poker','buyin':1000,'cashout':1800,'hours':3,'date':'2026-12-01','auto':True},
           {'src':'g1#2','kind':'bet','game':'Blackjack','stake':100,'ret':0,'date':'2026-12-01','auto':True}]
    nb0=await ev("state.entries.filter(e=>e.type==='bet').length")
    await ev("it=>LD.write('proposals','2026-12-01-1400',{at:Date.now(),date:'2026-12-01',auto:true,run:'14:00',items:it})",items);await p.wait_for_timeout(1500)
    ok('wispr bet and poker are NOT applied automatically',await ev("state.entries.filter(e=>e.type==='bet').length")==nb0)
    q=await p.inner_text('#needs')
    ok('both wait in To confirm with Approve',all(x in q for x in ['Poker · stake ₹500, back ₹900','Poker · in ₹1,000, out ₹1,800','Approve']),q)
    ok('unknown game becomes a question with games and Add as new game',await ev("(()=>{const x=wlQuestions().find(q=>q.ask&&/Blackjack/.test(q.ask.question));return !!x&&['Poker','FIFA','Add as new game','Skip'].every(l=>x.ask.options.some(o=>o.label===l))})()"))
    await p.click('#needs .wi-q:has-text("stake ₹500") [data-x=wapprove]');await p.wait_for_timeout(500)
    ok('approve applies the bet once',await ev("state.entries.filter(e=>e.type==='bet'&&e.game==='poker'&&e.stake===500&&e.ret===900&&e.note==='night game').length")==1)
    await ev("(()=>{wlRun()})()");await ev("it=>LD.write('proposals','2026-12-01-1401',{at:Date.now(),date:'2026-12-01',auto:true,run:'14:01',items:it})",items);await p.wait_for_timeout(1200)
    ok('same item again does not apply twice',await ev("state.entries.filter(e=>e.type==='bet'&&e.stake===500&&e.ret===900).length")==1)
    await p.click('#needs .wi-q:has-text("Poker · in") [data-x=wapprove]');await p.wait_for_timeout(500)
    ok('legacy poker kind is saved as a bet on game Poker',await ev("state.entries.filter(e=>e.type==='bet'&&e.game==='poker'&&e.stake===1000&&e.ret===1800&&e.hours===3).length")==1)
    await p.click('#needs .wi-q:has-text("Blackjack") [data-x=wopt]:has-text("Add as new game")');await p.wait_for_timeout(500)
    ok('Add as new game creates the game and saves the bet',await ev("(()=>{const g=C().games.find(x=>x.name==='Blackjack');return !!g&&state.entries.filter(e=>e.type==='bet'&&e.game===g.id&&e.stake===100&&e.ret===0).length===1})()"))
    ok('approved items leave To confirm',await ev("!document.querySelector('#needs .wi-q')||!/Blackjack|stake ₹500/.test(document.querySelector('#needs').innerText)"))

    # ---- recurring: one posting per rule and due date
    await ev("saveCfg({recurring:[{id:'rA',name:'Allowance',amount:25000,category:'Income',account:'km',day:1,from:'2026-12',paused:false,kind:'income'}]})");await p.wait_for_timeout(200)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('recurring posts with a deterministic id',await ev("LD.list('entries').filter(e=>e.rec==='rA').map(e=>e.id).join()")=='rec-rA-2026-12-01')
    # device B has not received the entry yet (not in memory) and runs the poster
    await ev("state.entries=state.entries.filter(e=>e.rec!=='rA');runRecurring()");await p.wait_for_timeout(300)
    ok('a second device running the poster does not add a second entry',await ev("LD.list('entries').filter(e=>e.rec==='rA').length")==1)
    # legacy random id
    await ev("saveCfg({recurring:[...C().recurring,{id:'rB',name:'Rent',amount:9000,category:'Bills',account:'km',day:1,from:'2026-12',paused:false}]});addEntry({type:'txn',kind:'expense',amount:9000,category:'Bills',account:'km',note:'Rent (recurring)',date:'2026-12-01',rec:'rB'})");await p.wait_for_timeout(200)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('an existing posting with a random id blocks a second one',await ev("LD.list('entries').filter(e=>e.rec==='rB').length")==1 and not await ev("LD.raw('entries','rec-rB-2026-12-01')"))
    # deleted posting is not re-posted
    await ev("saveCfg({recurring:[...C().recurring,{id:'rC',name:'Gym',amount:1500,category:'Health and gym',account:'km',day:1,from:'2026-12',paused:false}]})");await p.wait_for_timeout(200)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('rule C posted once',await ev("state.entries.filter(e=>e.rec==='rC').length")==1)
    await ev("delEntry('rec-rC-2026-12-01')");await p.wait_for_timeout(400)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('a deleted posting (soft-deleted in the store) is not posted again',await ev("state.entries.filter(e=>e.rec==='rC').length")==0 and await ev("LD.list('entries').filter(e=>e.rec==='rC').length")==0 and await ev("LD.raw('entries','rec-rC-2026-12-01')"))
    # deleted by another device, never seen here
    await ev("saveCfg({recurring:[...C().recurring,{id:'rD',name:'Cloud',amount:100,category:'Bills',account:'km',day:1,from:'2026-12',paused:false}]});LD.write('entries','rec-rD-2026-12-01',{type:'txn',kind:'expense',amount:100,account:'km',date:'2026-12-01',rec:'rD'});LD.remove('entries','rec-rD-2026-12-01')");await p.wait_for_timeout(300)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('a posting deleted on another device stays deleted',await ev("LD.list('entries').filter(e=>e.rec==='rD').length")==0)
    # skipUntil
    await ev("saveCfg({recurring:[...C().recurring,{id:'rE',name:'Phone',amount:500,category:'Bills',account:'km',day:1,from:'2026-12',paused:false,skipUntil:'2026-12-31'}]})");await p.wait_for_timeout(200)
    await ev("runRecurring()");await p.wait_for_timeout(300)
    ok('skipUntil keeps the rule from posting until after that date',await ev("LD.list('entries').filter(e=>e.rec==='rE').length")==0)
    await ev("saveCfg({recurring:C().recurring.map(r=>r.id==='rE'?{...r,from:'2027-01'}:r)})");await p.wait_for_timeout(100)
    ok('skipUntil: a later due date is not blocked by it',await ev("(()=>{const r=C().recurring.find(x=>x.id==='rE');return r.skipUntil<'2027-01-01'})()"))
    ok('seeded allowance rule has a fixed id',await ev("allowSeed.toString().includes(\"id:'allowance'\")"))

    # ---- Set today's balances
    await ev("saveCfg({recurring:C().recurring.map(r=>r.id==='rE'?{...r,from:'2026-12'}:r)});state.view='money';state.mm='manage';render()");await p.wait_for_timeout(300)
    ok('Manage has the Set today\u2019s balances button',await ev("!!document.querySelector('[data-act=sbopen]')"))
    await p.click('[data-act=sbopen]');await p.wait_for_timeout(250)
    ok('sheet has a date defaulting to today, one input per account and per game, and the rules',await ev("(()=>{const f=document.querySelector('form[data-form=sbal]');return f.date.value==='2026-12-01'&&C().accounts.every(a=>!!f.elements['a_'+a.id])&&gbGames().every(g=>!!f.elements['g_'+g.id])&&!!f.elements['r_rA']})()"))
    await p.fill('#layer input[name=a_km]','12345.5');await p.fill('#layer input[name=a_cc]','2000');await p.fill('#layer input[name=g_poker]','700')
    await p.check('#layer input[name=r_rA]')
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    rv=await p.inner_text('#layer')
    ok('review step lists what will change',all(x in rv for x in ['Confirm these changes','KM Bank','12,345.50','Credit Card','2,000.00 owed','Poker game: opening','Allowance','will not post again until next month']),rv)
    ok('nothing is saved before confirming',await ev("C().balanceFrom")=='2026-10-04' and await ev("(C().recurring.find(r=>r.id==='rA')||{}).skipUntil")==None)
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'gamb-balances-review-390.png'))
    await p.click('#layer [data-act=sbback]');await p.wait_for_timeout(200)
    ok('Back keeps what was typed',await ev("document.querySelector('#layer input[name=a_km]').value")=='12345.5')
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'gamb-balances-390.png'))
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(250)
    await p.click('#layer [data-act=sbconfirm]');await p.wait_for_timeout(400)
    ok('confirm writes opening for the account, credit as negative',await ev("(()=>{const A=C().accounts;return A.find(a=>a.id==='km').opening===12345.5&&A.find(a=>a.id==='cc').opening===-2000&&A.find(a=>a.id==='fc').opening!==12345.5})()"))
    ok('confirm writes balanceFrom = chosen date',await ev("C().balanceFrom")=='2026-12-01')
    ok('confirm writes the game opening and since',await ev("(()=>{const g=C().games.find(x=>x.id==='poker');return g.opening===700&&g.since==='2026-12-01'})()"))
    ok('confirm sets skipUntil to the end of the month on checked rules only',await ev("C().recurring.find(r=>r.id==='rA').skipUntil")=='2026-12-31' and await ev("C().recurring.find(r=>r.id==='rB').skipUntil")==None)
    ok('entries before the chosen date no longer count in balances',await ev("(()=>{addEntry({type:'txn',kind:'expense',amount:999,category:'Food',account:'cash',note:'old',date:'2026-11-20'});const a=C().accounts.find(x=>x.id==='cash');const b=accountBal(a).b;return b===0||b===(a.opening||0)})()"))
    ok('poker balance uses the new opening',await ev("(()=>{const r=gbOverall().rows.find(r=>r.g.id==='poker');return r.balance===700+r.all})()"))
    # ---- how a balance was built (tap a person row)
    await c.close()
    c,p=await fresh_at(b);ev=p.evaluate;T=lambda sel:p.inner_text(sel)
    await ev("""()=>{
      const E=(id,o)=>LD.write('entries',id,{ts:Date.now(),...o});
      LD.write('config','main',{...(LD.read?LD.read('config','main'):{}),games:[...(C().games||[]),{id:'pickleball',name:'Pickleball'}]});
      E('a1',{type:'owe',person:'Adit',amount:3250,game:'fifa',date:'2026-12-01',note:'FIFA settlement'});
      E('a2',{type:'owe',person:'Adit',amount:450,game:'pickleball',date:'2026-12-03',note:'Against Samkit - Set off against Adit'});
      E('a3',{type:'owe',person:'Adit',amount:1300,game:'pickleball',date:'2026-12-03',note:'Against Samkit - Set off against Adit'});
      E('a4',{type:'owe',person:'Kiran, Ravi',amount:1001,game:'fifa',date:'2026-12-02'});
      E('a5',{type:'repay',person:'Kiran',amount:200,game:'fifa',date:'2026-12-02'});
    }""");await p.wait_for_timeout(500)
    await ev("state.view='money';state.mm='poker';state.gbOpen={};render()");await p.wait_for_timeout(300)
    ar=".gb-loose .gb-p[data-p=Adit]"
    ok('breakdown starts collapsed, row is a button with chevron',await ev("(()=>{const b=document.querySelector('%s .gb-pb');return !!b&&b.getAttribute('aria-expanded')==='false'&&b.offsetHeight>=44&&!document.querySelector('%s .gb-bd-wrap').offsetHeight})()"%(ar,ar)))
    await p.click(ar+' .gb-pb');await p.wait_for_timeout(150)
    bt=await T(ar+' .gb-bd-wrap')
    ok('expanded: three Adit lines newest first',all(x in bt for x in ['3 Dec','+₹450','+₹1,300','1 Dec','FIFA settlement','+₹3,250','Set off against Adit']) and bt.rindex('+₹450')<bt.rindex('+₹3,250') and bt.rindex('+₹1,300')<bt.rindex('+₹3,250') and await ev("document.querySelectorAll('%s .gb-bl:not(.gb-btot)').length"%ar)==3,bt)
    ok('per-game subtotals FIFA and Pickleball',"FIFA +₹3,250" in bt.replace('\n',' ') and "Pickleball +₹1,750" in bt.replace('\n',' '),bt)
    ok('Total line equals the row balance ₹5,000',await ev("(()=>{const t=document.querySelector('%s .gb-btot').innerText.replace(/\\s+/g,' ');return /Total \\+₹5,000/.test(t)})()"%ar) and "owes you ₹5,000" in await T(ar))
    ok('expanded button reports aria-expanded and Settle still works',await ev("document.querySelector('%s .gb-pb').getAttribute('aria-expanded')"%ar)=='true' and await ev("!!document.querySelector('%s [data-act=gset]')"%ar))
    await p.click(ar+' .gb-pb');await p.wait_for_timeout(150)
    ok('tap again collapses',await ev("document.querySelector('%s .gb-bd-wrap').hidden"%ar))
    await p.click(ar+' .gb-pb');await ev("render()");await p.wait_for_timeout(200)
    ok('expanded state survives a re-render',await ev("!document.querySelector('%s .gb-bd-wrap').hidden"%ar))
    kr=".gb-loose .gb-p[data-p=Kiran]"
    await p.click(kr+' .gb-pb');await p.wait_for_timeout(150)
    kt=(await T(kr+' .gb-bd-wrap')).replace('\n',' ')
    ok('split entry shows the person share (1,001 split, Kiran 500.50) and a Settled line',"+₹500.50" in kt and "Settled" in kt and "−₹200" in kt and "Total +₹300.50" in kt,kt)
    rt=await ev("(()=>{document.querySelector('.gb-loose .gb-p[data-p=Ravi] .gb-pb').click();return document.querySelector('.gb-loose .gb-p[data-p=Ravi] .gb-bd-wrap').innerText.replace(/\\s+/g,' ')})()")
    ok('Ravi share is 500.50',"+₹500.50" in rt,rt)
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'gamb-breakdown-390.png'))
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close()
    # ---- Won/Lost has no default, and the monthly poker cap
    c,p=await fresh_at(b,'2026-12-08T10:00:00+05:30');ev=p.evaluate
    await ev("state.view='money';state.mm='poker';render()");await p.wait_for_timeout(250)
    ok('cap: unset shows only a quiet Set a monthly cap button, no amount',await ev("(()=>{const c=document.querySelector('.mm-cap');return !!c&&!!c.querySelector('[data-act=pkcapset]')&&!c.querySelector('.bar')&&!/\\d/.test(c.textContent.replace('monthly',''))})()"))
    ok('MONEY_POKER.cap() is null when unset',await ev("MONEY_POKER.cap()===null&&MONEY_POKER.month().cap===null&&MONEY_POKER.month().pct===null"))
    await p.click('[data-act=gblog]');await p.wait_for_timeout(250)
    ok('log form: neither Won nor Lost is selected',await ev("[...document.querySelectorAll('form[data-form=glog] input[name=wl]')].every(x=>!x.checked)"))
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'money-poker-form-390.png'))
    await p.fill('form[data-form=glog] input[name=amount]','700')
    await p.click('form[data-form=glog] button[type=submit]');await p.wait_for_timeout(250)
    ok('saving without choosing shows Pick Won or Lost and saves nothing',await ev("document.getElementById('toast').textContent.includes('Pick Won or Lost')&&!state.entries.some(e=>e.type==='bet')&&!!document.querySelector('form[data-form=glog]')"))
    await p.check('form[data-form=glog] input[name=wl][value=lost]')
    await p.click('form[data-form=glog] button[type=submit]');await p.wait_for_timeout(300)
    ok('after choosing Lost it saves a poker loss',await ev("state.entries.some(e=>e.type==='bet'&&e.game==='poker'&&e.stake===700&&e.ret===0)"))
    ok('cap still unset after logging poker',await ev("MONEY_POKER.cap()===null&&MONEY_POKER.month().net===700"))
    await p.click('[data-act=pkcapset]');await p.wait_for_timeout(250)
    await p.fill('form[data-form=pkcap] input[name=cap]','5000');await p.click('form[data-form=pkcap] button[type=submit]');await p.wait_for_timeout(300)
    ok('cap saved to cfg.pokerCap',await ev("C().pokerCap===5000&&MONEY_POKER.cap()===5000"))
    t=await ev("document.querySelector('.mm-cap').textContent")
    ok('card says Poker this month ₹700 of ₹5,000',"Poker this month ₹700 of ₹5,000" in t,t)
    ok('under 80 percent: plain bar',await ev("!document.querySelector('.mm-cap .bar').classList.contains('warn')&&!document.querySelector('.mm-cap .bar').classList.contains('bad')&&MONEY_POKER.month().pct===14"))
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'money-poker-cap-390.png'))
    await ev("addEntry({type:'bet',game:'poker',date:todayStr(),stake:3300,ret:0,note:''});render()");await p.wait_for_timeout(200)
    ok('exactly 80 percent turns amber',await ev("document.querySelector('.mm-cap .bar').classList.contains('warn')&&MONEY_POKER.month().pct===80"))
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'money-poker-cap-amber-390.png'))
    await ev("addEntry({type:'bet',game:'poker',date:todayStr(),stake:1100,ret:0,note:''});render()");await p.wait_for_timeout(200)
    ok('over the cap turns red and says by how much',await ev("document.querySelector('.mm-cap .bar').classList.contains('bad')")and 'Over your cap by ₹100' in await p.inner_text('.mm-cap'))
    await ev("addEntry({type:'bet',game:'poker',date:todayStr(),stake:0,ret:20000,note:''});render()");await p.wait_for_timeout(200)
    ok('a big win floors the month at zero, not negative',await ev("MONEY_POKER.month().net===0&&MONEY_POKER.month().pct===0"))
    await ev("addEntry({type:'bet',game:'poker',date:'2026-11-20',stake:9000,ret:0,note:''});render()");await p.wait_for_timeout(100)
    ok('other months do not count',await ev("MONEY_POKER.month().net===0"))
    await p.click('[data-act=pkcapset]');await p.wait_for_timeout(250)
    await p.click('[data-act=pkcapclear]');await p.wait_for_timeout(300)
    ok('Remove cap goes back to unset, with Undo',await ev("MONEY_POKER.cap()===null")and await ev("!!document.querySelector('#toast [data-act=toastundo]')"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('Undo restores the cap',await ev("MONEY_POKER.cap()===5000"))
    ok('390px: no horizontal scroll on Gambling',await ev("document.documentElement.scrollWidth")<=390)
    ok('no page errors (cap)',not p.errs,p.errs[:3])
    await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
