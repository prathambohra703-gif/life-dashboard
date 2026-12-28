import sys,os,json,asyncio,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS','')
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
    rep=await p.evaluate("s=>LD.importPayload(s)",seed);await p.wait_for_timeout(500)
    ok('seed imported',rep['ok'])
    await p.evaluate("state.view='money';state.mm='spend';render()");await p.wait_for_timeout(200)
    async def go(v):
        await p.click(f'.subnav [data-v="{v}"]');await p.wait_for_timeout(150)
    # ---- hero
    hero=await p.inner_text('.mm-ring__n');want=await p.evaluate("inr(safeSpend().leftToday)")
    ok('hero number equals inr(safeSpend().leftToday)',hero.strip()==want,(hero,want))
    ok('hero title and unit',await p.evaluate("document.querySelector('.sec-hero__title').textContent")=='Safe to spend' and 'today' in await p.inner_text('.mm-ring__s'))
    ring=await p.evaluate("(()=>{const r=document.querySelector('.sec-hero .mm-ring');if(!r)return null;const fg=r.querySelector('.fg');const c=2*Math.PI*62;return {role:r.getAttribute('role'),al:r.getAttribute('aria-label'),fill:1-parseFloat(fg.getAttribute('stroke-dashoffset'))/c,n:document.querySelectorAll('.sec-hero .mm-ring').length,dup:document.querySelectorAll('.sec-hero__num').length}})()")
    ok('hero: safe-to-spend ring (role=img, aria-label with amount and wording, one ring, no duplicate number)',ring and ring['role']=='img' and 'safe today' in ring['al'] and ring['n']==1 and ring['dup']==0,ring)
    exp=await p.evaluate("Math.max(0,Math.min(1,1-monthSpend(todayStr().slice(0,7)).total/+C().limit))")
    ok('hero: ring fill = 1 - spent/limit',ring and abs(ring['fill']-exp)<0.01,(ring,exp))
    sub=await p.inner_text('.sec-hero__sub')
    ok('hero sub: spent of limit, days left, pace',re.search(r'of ₹20,000 spent · \d+ days? left',sub) is not None,sub)
    ok('sub-nav has 6 tabs incl. Gambling and Trading',await p.evaluate("[...document.querySelectorAll('.subnav button')].map(b=>b.textContent).join('|')")=='Overview|Spending|People|Gambling|Trading|Manage')
    ok('overview: no stat tiles repeating the hero (Spent, Left, Per day); add-expense card present',await p.evaluate("![...document.querySelectorAll('.statrow .stat-t .lbl')].some(l=>/^(Spent|Left|Over|Per day)$/.test(l.textContent))") and 'My share' in await p.inner_text('.sec-hero__sub') and await p.evaluate("!!document.querySelector('[data-act=expnew]')"))
    # ---- add current-month data: expenses on three days
    await p.evaluate("""()=>{const t=todayStr(),y=t.slice(0,7);
      addEntry({type:'txn',kind:'expense',amount:300,category:'Food',account:'cash',note:'Lunch '.repeat(30),date:y+'-01'});
      addEntry({type:'txn',kind:'expense',amount:150,category:'Food',account:'cash',note:'Chai',date:y+'-01'});
      addEntry({type:'txn',kind:'expense',amount:500,category:'Transport',account:'cash',note:'Cab',date:y+'-05'});
      addEntry({type:'txn',kind:'expense',amount:80,category:'Food',account:'cash',note:'Snack',date:t});render()}""");await p.wait_for_timeout(200)
    hero2=await p.inner_text('.mm-ring__n');want2=await p.evaluate("inr(safeSpend().leftToday)")
    ok('hero tracks new spend',hero2.strip()==want2,(hero2,want2))
    # ---- spending
    await go('list')
    days=await p.evaluate("[...document.querySelectorAll('.mm-day')].map(d=>({day:d.dataset.day,tot:+d.dataset.total,txt:d.textContent}))")
    ok('spending: grouped by day, newest first',len(days)>=3 and [d['day'] for d in days]==sorted([d['day'] for d in days],reverse=True),days[:4])
    ym=await p.evaluate("todayStr().slice(0,7)");mt=await p.evaluate("monthSpend(todayStr().slice(0,7)).total")
    s=sum(d['tot'] for d in days if d['day'].startswith(ym))
    ok('spending: day totals add up to the month total',abs(s-mt)<0.01 and mt>0,(s,mt))
    ok('spending: day heading shows a label and total',all(re.search(r'\d',d['txt']) for d in days if d['tot']>0))
    ok('spending: long notes wrap instead of truncating',await p.evaluate("(()=>{const b=[...document.querySelectorAll('.mm-list .m b')].find(x=>x.textContent.startsWith('Lunch'));return b&&getComputedStyle(b).textOverflow!=='ellipsis'&&b.scrollWidth<=b.clientWidth+1})()"))
    # show more: add 50 entries
    await p.evaluate("()=>{for(let i=0;i<50;i++)addEntry({type:'txn',kind:'expense',amount:10,category:'Food',account:'cash',note:'bulk'+i,date:todayStr()});render()}");await p.wait_for_timeout(200)
    n1=await p.evaluate("document.querySelectorAll('.mm-list .li').length")
    ok('spending: loads 40 first',n1==40,n1)
    await p.click('[data-act=mmore]');await p.wait_for_timeout(150)
    n2=await p.evaluate("document.querySelectorAll('.mm-list .li').length")
    ok('spending: Show more loads more',n2>n1,(n1,n2))
    ok('spending: row edit and delete buttons',await p.evaluate("!!document.querySelector('.mm-list [data-act=entedit]')&&!!document.querySelector('.mm-list [data-act=entdel]')"))
    # ---- people
    await go('people')
    txt=await p.inner_text('#app')
    net=await p.evaluate("inr2(owedList(true).find(o=>o.p==='Wrik').v)")
    row=await p.evaluate("(()=>{const r=[...document.querySelectorAll('.li')].find(l=>l.querySelector('[data-act=pperson]')&&/Wrik/.test(l.textContent));return r?r.textContent:''})()")
    ok('people: Wrik listed with net from owedList()',net in row,(net,row))
    stale=await p.evaluate("staleFriends().map(o=>({p:o.p,age:o.age}))")
    ok('people: stale nudge for everyone over 14 days',len(stale)>0 and all(f"No payment from {o['p']} in {o['age']} days" in txt for o in stale),stale)
    ok('people: owed to you / you owe, IOU form, settle buttons',await p.evaluate("!!document.querySelector('form[data-form=iou]')&&!!document.querySelector('[data-act=settle]')")and 'owed to you' in txt.lower() and 'you owe' in txt.lower())
    # ---- poker
    await go('poker')
    await p.click('[data-act=gplan]');await p.wait_for_timeout(250)
    ok('poker: empty drawdown card before sessions','Log a session to see how far' in await p.inner_text('#layer'))
    await p.click('#layer .gb-plan [data-act=sheetclose]');await p.wait_for_timeout(100)
    for cash in (1000,100):   # +500 then -800 (buy in 500 -> 1000, buy in 900 -> 100)
        bi=500 if cash==1000 else 900
        await p.evaluate("([bi,co])=>addEntry({type:'poker',buyin:bi,cashout:co,date:todayStr(),hours:2,note:'test'})",[bi,cash])
    await p.evaluate("render()");await p.wait_for_timeout(200)
    await p.click('[data-act=gplan]');await p.wait_for_timeout(250)
    ok('poker: drawdown svg present',await p.evaluate("!!document.querySelector('svg[aria-label^=\"Drawdown\"] path')"))
    lab=await p.evaluate("document.querySelector('.dd-max').textContent");v=await p.evaluate("+document.querySelector('.dd-max').dataset.v")
    ok('poker: biggest drawdown labelled 800',v==800 and '800' in lab,(v,lab))
    ok('poker: matches existing analytics',await p.evaluate("[...document.querySelectorAll('.card')].some(c=>/Biggest drawdown/.test(c.textContent)&&c.textContent.includes(inr(800))&&c.querySelector('.lbl'))"))
    await p.click('#layer .gb-plan [data-act=sheetclose]');await p.wait_for_timeout(100)
    ok('gambling: log button, games, recent present; planner in a sheet',await p.evaluate("!!document.querySelector('[data-act=gblog]')&&['Games','Recent results'].every(h=>[...document.querySelectorAll('.card h2')].some(x=>x.textContent.startsWith(h)))"))
    # ---- manage
    await go('manage')
    ok('manage: 4 accounts',await p.evaluate("document.querySelectorAll('.mtile').length")==4)
    hs=await p.evaluate("[...document.querySelectorAll('.card h2')].map(x=>x.textContent)")
    ok('manage: budgets, recurring, renewals, net worth',all(any(h.startswith(k) for h in hs) for k in ['Category budgets','Recurring','Annual renewals','Net worth']),hs)
    ok('manage: allowance button present',await p.evaluate("!!document.querySelector('[data-act=recallow]')"))
    await p.click('[data-act=lnew][data-l=renew]');await p.wait_for_timeout(200)
    await p.fill('form[data-form=lrec] input[name=name]','Domain');await p.fill('form[data-form=lrec] input[name=date]','2027-03-01');await p.fill('form[data-form=lrec] input[name=amount]','900')
    await p.click('form[data-form=lrec] button[type=submit]');await p.wait_for_timeout(300)
    ok('manage: renewal add flow works from here','Domain' in await p.inner_text('#app') and await p.evaluate("state.mm")=='manage')
    await p.click('[data-act=lnew][data-l=nw]');await p.wait_for_timeout(200)
    await p.fill('form[data-form=lrec] input[name=assets]','100000');await p.fill('form[data-form=lrec] input[name=debts]','5000')
    await p.click('form[data-form=lrec] button[type=submit]');await p.wait_for_timeout(300)
    ok('manage: net worth snapshot flow works from here',await p.evaluate("inr(95000)") in await p.inner_text('#app'))
    # ---- allowance recurring income row
    await p.click('[data-act=recallow]');await p.wait_for_timeout(300)
    ok('manage: allowance shows as recurring income row','Allowance · income' in await p.inner_text('#app'))
    # ---- hide amounts
    await go('spend')
    await p.click('[data-act=mhidet]');await p.wait_for_timeout(150)
    ok('hide amounts masks the hero',(await p.inner_text('.mm-ring__n')).startswith('₹ ••••') and '₹ ••••' in await p.inner_text('.sec-hero__sub'))
    ok('hide amounts masks stat row',not re.search(r'₹\d',(await p.inner_text('.statrow')) if await p.locator('.statrow').count() else ''))
    await p.click('[data-act=mhidet]');await p.wait_for_timeout(150)
    ok('show amounts again',not (await p.inner_text('.mm-ring__n')).startswith('₹ ••'))
    # ---- over the limit
    await p.evaluate("addEntry({type:'txn',kind:'expense',amount:30000,category:'Other',account:'cash',note:'big',date:todayStr()});render()");await p.wait_for_timeout(200)
    ok('over the limit: title and overspend number',await p.evaluate("document.querySelector('.sec-hero__title').textContent")=='Over the limit' and await p.evaluate("document.querySelector('.sec-hero__chips .pill.bad')!==null"))
    # ---- old values still work
    await p.evaluate("state.mm='poker';render()");await p.wait_for_timeout(150)
    ok('state.mm=poker still opens Gambling',await p.evaluate("document.querySelector('.subnav [aria-selected=true]').textContent")=='Gambling')
    # ---- widths
    for v in ('spend','list','people','poker','manage'):
        await p.evaluate("v=>{state.mm=v;render()}",v);await p.wait_for_timeout(150)
        sw=await p.evaluate("document.documentElement.scrollWidth")
        ok(f'390px: no horizontal scroll on {v}',sw<=390,sw)
    # ---- exam mode
    await p.evaluate("state.mm='spend';saveCfg({examMode:'on'});render()");await p.wait_for_timeout(300)
    ok('exam mode: Gambling tab hidden, notice shown',await p.evaluate("![...document.querySelectorAll('.subnav button')].some(b=>b.textContent==='Gambling')") and 'Exam mode is on' in await p.inner_text('#app'))
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close()
    # ---- saved dinner groups in the split sheet
    c,p=await fresh_at(b,'2026-11-12T10:00:00+05:30');ev=p.evaluate
    await ev("state.view='money';state.mm='spend';render()");await p.wait_for_timeout(250)
    await p.click('[data-act=expnew]');await p.wait_for_timeout(300)
    ok('split sheet: no groups and no names, so no group row at all',await ev("document.getElementById('spgroups').hidden"))
    await p.fill('#exp2 input[name=amount]','900')
    await p.check('#exp2 input[name=mode][value=equal]');await p.wait_for_timeout(100)
    ok('with no saved groups there is no chip and no Save button before names',await ev("document.getElementById('spgroups').hidden&&!document.querySelector('.mm-gchip')"))
    await p.fill('#exp2 [name=pn]','Aman, Ria');await p.wait_for_timeout(150)
    ok('typing names offers Save these people as a group',await ev("!!document.querySelector('#spgroups [data-act=sgsave]')"))
    await p.click('#spgroups [data-act=sgsave]');await p.wait_for_timeout(150)
    await p.fill('#spgroups [name=sgname]','Hostel crew');await p.keyboard.press('Enter');await p.wait_for_timeout(100)
    ok('Enter in the group name saves the group, not the expense',await ev("!!document.getElementById('exp2')&&!state.entries.some(e=>e.type==='txn')"))
    await p.wait_for_timeout(300)
    ok('group saved in cfg.splitGroups with names',await ev("(()=>{const g=C().splitGroups;return g.length===1&&g[0].name==='Hostel crew'&&g[0].people.join()==='Aman,Ria'})()"))
    ok('saved group shows as a chip; Save button gone for the same people',await ev("document.querySelectorAll('.mm-gchip').length===1&&!document.querySelector('#spgroups [data-act=sgsave]')"))
    await p.click('[data-act=sheetclose]');await p.wait_for_timeout(200)
    await p.click('[data-act=expnew]');await p.wait_for_timeout(300)
    ok('chips hidden while Do not split is chosen',await ev("document.getElementById('spgroups').hidden"))
    await p.fill('#exp2 input[name=amount]','900');await p.check('#exp2 input[name=mode][value=equal]');await p.wait_for_timeout(100)
    ok('chip visible when splitting',await ev("!document.getElementById('spgroups').hidden&&!!document.querySelector('.mm-gchip')"))
    if SHOTS:
        await p.screenshot(path=os.path.join(SHOTS,'money-split-groups-390.png'))
    await p.click('.mm-gchip');await p.wait_for_timeout(200)
    ok('one tap fills the names and an equal split with me',await ev("(()=>{const v=[...document.querySelectorAll('#exp2 [name=pn]')].map(i=>i.value);return v.join()==='Aman,Ria'&&document.querySelector('#exp2 input[name=mode]:checked').value==='equal'&&document.querySelector('#exp2 [name=incl]').checked})()"))
    ok('summary says 300 each, 3 people (amount/(people+1))','₹300.00 each · 3 people' in await p.inner_text('#spsum'),await p.inner_text('#spsum'))
    await p.click('#exp2 button[type=submit]');await p.wait_for_timeout(300)
    ok('saved expense: my share 300, 300 owed by Aman and Ria each',await ev("(()=>{const t=state.entries.find(e=>e.type==='txn'&&e.amount===900);const o=state.entries.filter(e=>e.type==='owe');return !!t&&t.mine===300&&o.length===2&&o.every(x=>x.amount===300)})()"))
    # manage: rename and delete with undo
    await ev("state.mm='manage';render()");await p.wait_for_timeout(250)
    ok('Manage lists the group with names',await ev("(()=>{const r=document.querySelector('#mm-groups [data-group]');return !!r&&/Hostel crew/.test(r.textContent)&&/Aman, Ria/.test(r.textContent)})()"))
    await p.click('#mm-groups [data-act=sgren]');await p.wait_for_timeout(250)
    await p.fill('form[data-form=sgren] input[name=name]','Dinner gang');await p.click('form[data-form=sgren] button[type=submit]');await p.wait_for_timeout(300)
    ok('rename works and offers Undo',await ev("C().splitGroups[0].name==='Dinner gang'&&!!document.querySelector('#toast [data-act=toastundo]')"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('Undo brings the old name back',await ev("C().splitGroups[0].name==='Hostel crew'"))
    await p.click('#mm-groups [data-act=sgdel]');await p.wait_for_timeout(300)
    ok('delete removes the group and shows the empty note',await ev("C().splitGroups.length===0")and 'No groups yet' in await p.inner_text('#mm-groups'))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('Undo brings the deleted group back',await ev("C().splitGroups.length===1&&C().splitGroups[0].people.length===2"))
    ok('390px: no horizontal scroll on Manage',await ev("document.documentElement.scrollWidth")<=390)
    ok('no page errors (groups)',not p.errs,p.errs[:3])
    await c.close()
    # ---- month-end card
    async def me_page(iso):
        c,p=await fresh_at(b,iso)
        await p.evaluate("state.view='money';state.mm='spend';render()");await p.wait_for_timeout(250)
        return c,p
    c,p=await me_page('2026-11-12T10:00:00+05:30')
    ok('mid-month: no month-end card',await p.evaluate("!document.getElementById('mm-monthend')"))
    await c.close()
    c,p=await me_page('2026-11-27T10:00:00+05:30');ev=p.evaluate
    ok('27 Nov is not yet in the window (last 3 days start on the 28th)',await ev("!document.getElementById('mm-monthend')"))
    await c.close()
    c,p=await me_page('2026-11-28T10:00:00+05:30');ev=p.evaluate
    ok('28 Nov with no data: no card at all',await ev("!document.getElementById('mm-monthend')"))
    await ev("""()=>{
      addEntry({type:'txn',kind:'income',amount:50000,category:'Income',account:'cash',note:'Allowance',date:'2026-11-02'});
      [['Rent',6000],['Food',3000],['Transport',1000],['Other',500]].forEach(([c,a])=>addEntry({type:'txn',kind:'expense',amount:a,category:c,account:'cash',note:c,date:'2026-11-05'}));
      addEntry({type:'txn',kind:'expense',amount:8000,category:'Food',account:'cash',note:'Oct',date:'2026-10-10'});
      addEntry({type:'bet',game:'poker',date:'2026-11-09',stake:1000,ret:400,note:''});
      addEntry({type:'owe',person:'Aman',amount:300,note:'dinner',date:'2026-11-05'});
      render()}""");await p.wait_for_timeout(250)
    ok('28 Nov: card titled November in one look',await ev("(()=>{const c=document.getElementById('mm-monthend');return !!c&&c.querySelector('h2').firstChild.textContent==='November in one look'})()"))
    K=lambda k:ev("k=>{const r=document.querySelector('#mm-monthend [data-k=\\''+k+'\\']');return r?r.textContent.replace(/\\s+/g,' '):null}",k)
    ok('income row is 50,000','₹50,000' in (await K('income') or ''),await K('income'))
    ok('spend row is 10,500 (my share)','₹10,500' in (await K('spend') or ''),await K('spend'))
    cats=await K('cats') or ''
    ok('top 3 categories in order, Other left out',cats.index('Rent')<cats.index('Food')<cats.index('Transport') and 'Other' not in cats.replace('Top categories',''),cats)
    ok('owed to you row shows 300 and no you-owe row','₹300' in (await K('owedto') or '') and await K('owedby') is None)
    ok('poker net is −600','−₹600' in (await K('poker') or ''),await K('poker'))
    ok('change vs previous month: 2,500 more than October','₹2,500 more' in (await K('change') or '') and 'October' in (await K('change') or ''),await K('change'))
    ok('card sits at the top of Overview, above the limit card',await ev("(()=>{const c=[...document.querySelectorAll('#app .card')];return c[0].id==='mm-monthend'})()"))
    if SHOTS:
        await ev("document.getElementById('mm-monthend').scrollIntoView({block:'center'})");await p.wait_for_timeout(200)
        await p.screenshot(path=os.path.join(SHOTS,'money-monthend-390.png'))
    ok('390px: no horizontal scroll with the card',await ev("document.documentElement.scrollWidth")<=390)
    await c.close()
    c,p=await me_page('2026-12-03T10:00:00+05:30');ev=p.evaluate
    ok('3 Dec: no data in Nov in this fresh page, card hidden rather than showing zeros',await ev("!document.getElementById('mm-monthend')"))
    await ev("""()=>{addEntry({type:'txn',kind:'expense',amount:400,category:'Food',account:'cash',note:'x',date:'2026-11-20'});render()}""");await p.wait_for_timeout(200)
    t=await ev("document.getElementById('mm-monthend')&&document.getElementById('mm-monthend').textContent")
    ok('3 Dec shows November, only rows with data (spend and categories)',bool(t) and 'November in one look' in t and 'Spent' in t and 'Income' not in t and 'Poker' not in t and 'Compared' not in t and 'owed' not in t.lower(),t)
    await c.close()
    c,p=await me_page('2026-12-06T10:00:00+05:30');ev=p.evaluate
    await ev("""()=>{addEntry({type:'txn',kind:'expense',amount:400,category:'Food',account:'cash',note:'x',date:'2026-11-20'});render()}""");await p.wait_for_timeout(200)
    ok('6 Dec is outside the window',await ev("!document.getElementById('mm-monthend')"))
    await c.close()
    c,p=await me_page('2026-12-30T10:00:00+05:30');ev=p.evaluate
    await ev("""()=>{addEntry({type:'txn',kind:'expense',amount:400,category:'Food',account:'cash',note:'x',date:'2026-12-20'});render()}""");await p.wait_for_timeout(200)
    ok('30 Dec shows December so far',await ev("document.getElementById('mm-monthend').textContent.startsWith('December in one look')"))
    ok('no page errors (month-end)',not p.errs,p.errs[:3])
    await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
