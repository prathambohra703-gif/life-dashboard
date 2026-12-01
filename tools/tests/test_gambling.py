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
    return c,p

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("state.view='money';state.mm='poker';render()");await p.wait_for_timeout(300)
    # ---- tab and default games
    ok('sub-tab is labelled Gambling',await ev("document.querySelector('.subnav [data-v=poker]').textContent")=='Gambling')
    ok('default games are Poker and FIFA',await ev("gbGames().map(g=>g.name).join('|')")=='Poker|FIFA')
    ok('one card per game',await ev("[...document.querySelectorAll('.gb-game h2')].map(h=>h.firstChild.textContent).join('|')")=='Poker|FIFA')
    ok('overall card has this month, all time, balance',(lambda t:all(x in t for x in ['this month','all time','balance']))((await p.inner_text('.gb-all')).lower()))
    # ---- add game
    await p.click('[data-act=gbnew]');await p.wait_for_timeout(200)
    await p.fill('#layer input[name=name]','Cricket bets');await p.fill('#layer input[name=opening]','500')
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('add game: saved in config with opening and date',await ev("(()=>{const g=C().games.find(x=>x.name==='Cricket bets');return !!g&&g.id==='cricket-bets'&&g.opening===500&&g.since==='2026-12-01'})()"))
    ok('add game: card appears',await ev("!!document.querySelector('.gb-game[data-game=cricket-bets]')"))
    ok('add game: defaults kept alongside',await ev("C().games.map(g=>g.id).join()")=='poker,fifa,cricket-bets')
    # ---- log bets through the form
    async def log(game,stake,ret,note='',acc=''):
        await p.select_option('form[data-form=bet] select[name=game]',game)
        await p.fill('form[data-form=bet] input[name=stake]',str(stake));await p.fill('form[data-form=bet] input[name=ret]',str(ret))
        await p.fill('form[data-form=bet] input[name=note]',note)
        if acc: await p.select_option('form[data-form=bet] select[name=account]',acc)
        await p.click('form[data-form=bet] button[type=submit]');await p.wait_for_timeout(300)
    await log('poker',1000,1800,'home game')
    ok('bet entry stored with game, stake, ret, date',await ev("(()=>{const e=state.entries.find(x=>x.type==='bet');return !!e&&e.game==='poker'&&e.stake===1000&&e.ret===1800&&e.date==='2026-12-01'&&e.note==='home game'&&!('account' in e)})()"))
    ok('poker card: net this month +800, 1 session, 100% win rate, last results',await ev("(()=>{const c=document.querySelector('.gb-game[data-game=poker]').innerText.toLowerCase();return c.includes('+₹800')&&/sessions\\s*1/.test(c)&&c.includes('100%')&&!!document.querySelector('.gb-game[data-game=poker] .gb-res[data-v=\"800\"]')&&!!document.querySelector('.gb-game[data-game=poker] svg.gb-cum polyline')})()"))
    await log('cricket-bets',200,0,'lost',acc='km')
    ok('bet with account stores the account',await ev("state.entries.find(x=>x.type==='bet'&&x.game==='cricket-bets').account==='km'"))
    o=await ev("(()=>{const o=gbOverall();return {m:o.month,a:o.all,b:o.balance,n:o.n}})()")
    ok('overall: month +600, all time +600, balance = openings + net (500+800-200)',o=={'m':600,'a':600,'b':1100,'n':2},o)
    ok('overall card shows the numbers',await ev("(()=>{const t=document.querySelector('.gb-all').innerText;return t.includes('+₹600')&&t.includes('₹1,100')})()"))
    ok('cricket card: balance 300, net -200',await ev("(()=>{const r=gbOverall().rows.find(x=>x.g.id==='cricket-bets');return r.balance===300&&r.month===-200})()"))
    ok('per-game balance does not mix games',await ev("gbOverall().rows.find(x=>x.g.id==='fifa').balance===0"))
    ok('bet with account changes that account by the net',await ev("accountBal(C().accounts.find(a=>a.id==='km')).b-(C().accounts.find(a=>a.id==='km').opening||0)")==-200)
    ok('recent list shows both with edit and delete',await ev("document.querySelectorAll('.li[data-bet] [data-act=entedit]').length===2&&document.querySelectorAll('.li[data-bet] [data-act=entdel]').length===2"))
    # edit
    await p.click('.li[data-bet] [data-act=entedit] >> nth=0');await p.wait_for_timeout(250)
    await p.fill('#layer input[name=ret]','300');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('edit a result updates the entry',await ev("state.entries.filter(x=>x.type==='bet'&&x.game==='cricket-bets')[0].ret")==300)
    # delete with undo
    await p.click('.li[data-bet] [data-act=entdel] >> nth=0');await p.wait_for_timeout(250)
    ok('delete removes the entry and shows an undo toast',await ev("state.entries.filter(x=>x.type==='bet').length")==1 and await ev("!!document.querySelector('#toast [data-act=undo]')"))
    await p.click('#toast [data-act=undo]');await p.wait_for_timeout(250)
    ok('undo brings it back',await ev("state.entries.filter(x=>x.type==='bet').length")==2)
    # ---- legacy poker entry
    await ev("addEntry({type:'poker',buyin:500,cashout:300,date:todayStr(),hours:2,note:'old'});render()");await p.wait_for_timeout(250)
    ok('legacy poker entry counts as game poker (stake=buyin, ret=cashout)',await ev("(()=>{const r=gbOverall().rows.find(x=>x.g.id==='poker');return r.n===2&&r.month===600&&r.all===600})()"))
    ok('legacy entry appears in the recent list',await ev("document.querySelectorAll('.li[data-bet]').length")==3)
    ok('month report includes bets and legacy sessions',await ev("(()=>{const m=monthMd(todayStr().slice(0,7));return /## Gambling/.test(m)&&/3 bets, net \\+₹/.test(m)})()"),await ev("monthMd(todayStr().slice(0,7)).split('## Gambling')[1].slice(0,120)"))
    ok('export carries bet entries',await ev("exportPayload().entries.filter(e=>e.type==='bet').length")==2)
    # ---- remove hides, keeps entries, restore
    await p.click('[data-act=gbremove][data-id=cricket-bets]');await p.wait_for_timeout(300)
    ok('remove hides the game card',await ev("!document.querySelector('.gb-game[data-game=cricket-bets]')&&!gbGames().some(g=>g.id==='cricket-bets')"))
    ok('remove keeps its entries',await ev("state.entries.filter(e=>e.type==='bet'&&e.game==='cricket-bets').length")==1)
    ok('removed game leaves the overall totals and the picker',await ev("gbOverall().balance")==600 and await ev("![...document.querySelectorAll('form[data-form=bet] option')].some(o=>o.value==='cricket-bets')"))
    ok('hidden game can be brought back',await ev("!!document.querySelector('[data-act=gbrestore][data-id=cricket-bets]')"))
    await p.click('[data-act=gbrestore][data-id=cricket-bets]');await p.wait_for_timeout(300)
    ok('restore shows the game with its entries again',await ev("!!document.querySelector('.gb-game[data-game=cricket-bets]')") and await ev("gbOverall().n")==3)
    # rename
    await p.click('[data-act=gbedit][data-id=cricket-bets]');await p.wait_for_timeout(200)
    await p.fill('#layer input[name=name]','Cricket');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('rename keeps the id and the entries',await ev("(()=>{const g=C().games.find(x=>x.id==='cricket-bets');return g.name==='Cricket'&&gbOverall().rows.find(r=>r.g.id==='cricket-bets').n===1})()"))
    # overview line
    await p.click('.subnav [data-v=spend]');await p.wait_for_timeout(200)
    ok('Money Overview shows a Gambling line',await ev("/Gambling this month/.test(document.querySelector('#app').innerText)"))
    ok('private amounts are masked on Gambling',await ev("(()=>{state.moneyHide=true;state.mm='poker';render();const t=document.querySelector('.gb-all').innerText;state.moneyHide=false;render();return !/₹\\d/.test(t)})()"))
    # ---- exam mode
    await ev("state.mm='poker';render()");await p.wait_for_timeout(150)
    if SHOTS:
        await ev("window.scrollTo(0,0)");await p.screenshot(path=os.path.join(SHOTS,'gamb-top-390.png'))
        await p.screenshot(path=os.path.join(SHOTS,'gamb-full-390.png'),full_page=True)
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
    q=await p.inner_text('#wispr-q')
    ok('both wait in To confirm with Approve',all(x in q for x in ['To confirm','Poker · stake ₹500, back ₹900','Poker · in ₹1,000, out ₹1,800','Approve']),q)
    ok('unknown game becomes a question with games and Add as new game',await ev("(()=>{const x=wlQuestions().find(q=>q.ask&&/Blackjack/.test(q.ask.question));return !!x&&['Poker','FIFA','Add as new game','Skip'].every(l=>x.ask.options.some(o=>o.label===l))})()"))
    await p.click('#wispr-q .wi-q:has-text("stake ₹500") [data-x=wapprove]');await p.wait_for_timeout(500)
    ok('approve applies the bet once',await ev("state.entries.filter(e=>e.type==='bet'&&e.game==='poker'&&e.stake===500&&e.ret===900&&e.note==='night game').length")==1)
    await ev("(()=>{wlRun()})()");await ev("it=>LD.write('proposals','2026-12-01-1401',{at:Date.now(),date:'2026-12-01',auto:true,run:'14:01',items:it})",items);await p.wait_for_timeout(1200)
    ok('same item again does not apply twice',await ev("state.entries.filter(e=>e.type==='bet'&&e.stake===500&&e.ret===900).length")==1)
    await p.click('#wispr-q .wi-q:has-text("Poker · in") [data-x=wapprove]');await p.wait_for_timeout(500)
    ok('legacy poker kind is saved as a bet on game Poker',await ev("state.entries.filter(e=>e.type==='bet'&&e.game==='poker'&&e.stake===1000&&e.ret===1800&&e.hours===3).length")==1)
    await p.click('#wispr-q .wi-q:has-text("Blackjack") [data-x=wopt]:has-text("Add as new game")');await p.wait_for_timeout(500)
    ok('Add as new game creates the game and saves the bet',await ev("(()=>{const g=C().games.find(x=>x.name==='Blackjack');return !!g&&state.entries.filter(e=>e.type==='bet'&&e.game===g.id&&e.stake===100&&e.ret===0).length===1})()"))
    ok('approved items leave To confirm',await ev("!document.querySelector('#wispr-q')||!/Blackjack|stake ₹500/.test(document.querySelector('#wispr-q').innerText)"))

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
    ok('poker balance uses the new opening',await ev("gbOverall().rows.find(r=>r.g.id==='poker').balance")>=700)
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
