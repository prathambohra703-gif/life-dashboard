"""Money > Trading: the read-only summary of meta/trading. All records here are made up."""
import sys,os,json,asyncio,copy
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h

WARN='Pretend money only. All three strategies lost money in the 2020-2024 test. A good month would not prove that they work.'
EMPTY='No trading results yet. They appear after the trading app sends its first update.'
NOW='2029-03-14T11:00:00+05:30'   # a Wednesday, 7 weekdays finished out of 20
def ms(iso):
    import datetime
    return int(datetime.datetime.fromisoformat(iso).timestamp()*1000)
def rec(**kw):
    r={'v':1,'at':ms('2029-03-14T10:50:00+05:30'),'pricesTo':'2029-03-14T10:49','lateMinutes':0,'error':None,
       'practice':{'start':'2029-03-05','end':'2029-03-30',
         'total':{'trades':7,'wins':3,'beforeCosts':2468,'costs':1111,'profit':1357,'worstDrop':999},
         'strategies':[{'name':'Sample breakout','status':'Waiting for a signal','open':False,'trades':3,'wins':2,'profit':2222},
                       {'name':'Sample pullback','status':'In a pretend trade','open':True,'trades':4,'wins':1,'profit':-865},
                       {'name':'Sample reversal','status':'Done for today','open':False,'trades':0,'wins':0,'profit':0}],
         'days':[{'date':'2029-03-05','trades':2,'profit':1800},{'date':'2029-03-07','trades':1,'profit':-650},{'date':'2029-03-14','trades':1,'profit':207}]},
       'paper':{'value':3333,'cash':3333,'units':0,'nextMorning':'buy','lastDate':'2029-03-13'},
       'equity':{'dates':['2029-02-20','2029-05-20','2029-08-20','2029-11-20'],'amount':777,'stopPercent':30},
       'growwPlanRenews':'2029-04-02'}
    r.update(kw);return r

async def at(b,now=NOW,tz='Asia/Kolkata',w=390,seeded=False,fixed=True):
    c=await b.new_context(viewport={'width':w,'height':844},timezone_id=tz)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    if fixed: await p.clock.set_fixed_time(now)
    else: await p.clock.install(time=now)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'&&typeof tradingView==='function'");await p.wait_for_timeout(600)
    if seeded: await p.evaluate("s=>LD.importPayload(s)",seed);await p.wait_for_timeout(500)
    return c,p
async def put(p,r):
    await p.evaluate("r=>{LD.remove('meta','trading');if(r)LD.write('meta','trading',r)}",r)
async def show(p,r='keep'):
    if r!='keep': await put(p,r)
    await p.evaluate("()=>{state.view='money';state.mm='trading';render()}");await p.wait_for_timeout(120)
    return await p.evaluate("""()=>{const q=s=>document.querySelector('#app '+s),t=s=>{const e=q(s);return e?e.textContent.trim():null};
      const days={};document.querySelectorAll('#app .tr-day').forEach(d=>days[d.dataset.date]={v:d.querySelector('.tr-v').textContent,d:d.querySelector('.tr-d').textContent,out:d.classList.contains('out'),today:d.classList.contains('today'),cls:d.querySelector('.tr-v').className});
      const notes={};document.querySelectorAll('#app [data-tr].tr-note').forEach(n=>notes[n.dataset.tr]=n.textContent);
      const cards={};document.querySelectorAll('#app section.card').forEach(c=>cards[c.dataset.tr]=c.innerText.replace(/\\s+/g,' '));
      return {num:t('.sec-hero__num'),title:t('.sec-hero__title'),sub:t('.sec-hero__sub'),chips:[...document.querySelectorAll('#app .sec-hero__chips .pill')].map(x=>x.textContent),
        warn:t('.tr-warn'),up:t('.tr-up'),days,notes,cards,order:[...document.querySelectorAll('#app section.card')].map(c=>c.dataset.tr),
        text:document.querySelector('#app').innerText,sw:document.documentElement.scrollWidth}}""")
CLEAN=lambda s:not any(x in s for x in ('NaN','undefined','Infinity','[object','null'))

async def main():
    b=await _h.launch()
    c,p=await at(b,seeded=True)
    # ---------- tabs
    await p.evaluate("()=>{state.view='money';state.mm='spend';render()}");await p.wait_for_timeout(100)
    ok('sub-nav: Trading sits between Gambling and Manage',await p.evaluate("[...document.querySelectorAll('.subnav button')].map(b=>b.textContent).join('|')")=='Overview|Spending|People|Gambling|Trading|Manage')
    ok('main menu has no new item',await p.evaluate("!/Trading/.test(document.querySelector('#tabs').textContent)"))
    await p.click('.subnav [data-v=trading]');await p.wait_for_timeout(200)
    ok('sub-nav: the selected Trading pill is on screen at 390',await p.evaluate("(()=>{const r=document.querySelector('.subnav [data-v=trading]').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()"))

    # ---------- no record
    s=await show(p,None)
    ok('no record: exact text',EMPTY in s['text'],s['text'][:300])
    ok('no record: warning, no number, no cards, no amounts, no updated line',s['warn']==WARN and s['num'] is None and not s['order'] and '₹' not in s['text'] and s['up'] is None,s)
    ok('no record: hero title and Pretend money chip; not safe to spend',s['title']=='Practice result after costs' and s['chips']==['Pretend money'] and 'Safe to spend' not in s['text'],(s['title'],s['chips']))

    # ---------- normal
    s=await show(p,rec())
    ok('normal: hero number, trades, weekdays',s['num']=='₹1,357' and s['sub']=='7 finished trades · 7 of 20 weekdays',(s['num'],s['sub']))
    ok('normal: warning always shown, no notices',s['warn']==WARN and s['notes']=={},s['notes'])
    ok('normal: screen order',s['order']==['calendar','strategies','costs','equity','paper'],s['order'])
    d=s['days']
    ok('calendar: 20 weekdays, whole Mon-Fri weeks',len(d)==20 and list(d)[0]=='2029-03-05' and list(d)[-1]=='2029-03-30',list(d))
    ok('calendar: results, today outlined',d['2029-03-05']['v']=='₹1,800' and d['2029-03-07']['v']=='−₹650' and 'tr-bad' in d['2029-03-07']['cls'] and d['2029-03-14']['today'] and d['2029-03-14']['v']=='₹207' and sum(x['today'] for x in d.values())==1,d['2029-03-14'])
    ok('calendar: a closed day the record covers says No trades; the future is blank',d['2029-03-06']['v']=='No trades' and d['2029-03-13']['v']=='No trades' and d['2029-03-15']['v']=='',(d['2029-03-13'],d['2029-03-15']))
    k=s['cards']
    ok('strategies: name, status, trades, result',all(x in k['strategies'] for x in ['Sample breakout','Waiting for a signal','3 trades','₹2,222','−₹865','4 trades','0 trades','₹0']),k['strategies'])
    ok('costs: before, costs, after',all(x in k['costs'] for x in ['₹2,468','₹1,111','₹1,357']),k['costs'])
    ok('equity: four steps, next highlighted, past not called bought',await p.evaluate("(()=>{const li=[...document.querySelectorAll('.tr-steps li')];return li.length===4&&li[0].className==='past'&&li[1].className==='next'&&li[2].className===''})()") and all(x in k['equity'] for x in ['20 May','Date passed','Next','₹777 each','30% stop']) and 'ought' not in k['equity'],k['equity'])
    ok('paper: value and next morning',all(x in k['paper'] for x in ['₹3,333','Pretend buy planned']),k['paper'])
    ok('updated line: time only for today',s['up']=='Updated 10:50 am',s['up'])
    ok('no market prices, order buttons or links',await p.evaluate("(()=>{const a=[...document.querySelectorAll('#app section.card button,#app section.card a,#app .sec-hero button,#app .sec-hero a')];return a.length===0})()") and '2029-03-14T10:49' not in s['text'])
    ok('no sideways scroll at 390',s['sw']<=390,s['sw'])
    for m,t in (('sell','Pretend sell planned'),('none','Nothing planned')):
        r=rec();r['paper']['nextMorning']=m;s=await show(p,r);ok('paper: next morning '+m,t in s['cards']['paper'])

    # ---------- the record changes: the open tab redraws by itself
    r=rec();r['practice']['total']['profit']=4321
    await p.evaluate("r=>LD.write('meta','trading',r)",r);await p.wait_for_timeout(400)
    ok('a new record redraws the open tab',(await p.inner_text('#app .sec-hero__num')).strip()=='₹4,321')

    # ---------- old record
    s=await show(p,rec(at=ms('2029-03-14T10:29:00+05:30')))
    ok('old record: notice with the time',s['notes']=={'old':'Last update 10:29 am. The Mac may be asleep.'},s['notes'])
    s=await show(p,rec(at=ms('2029-03-14T10:31:00+05:30')));ok('29 minutes old is not old',s['notes']=={},s['notes'])
    s=await show(p,rec(at=ms('2029-03-09T15:40:00+05:30')))
    ok('old record from another day: day shown; uncovered closed days say No update',s['notes']['old']=='Last update 9 Mar, 3:40 pm. The Mac may be asleep.' and s['up']=='Updated 9 Mar, 3:40 pm' and s['days']['2029-03-09']['v']=='No trades' and s['days']['2029-03-12']['v']=='No update' and s['days']['2029-03-13']['v']=='No update',(s['notes'],s['days']['2029-03-12']))
    for label,now in (('a weekend','2029-03-17T11:00:00+05:30'),('after 15:30','2029-03-14T15:31:00+05:30'),('before 9:15','2029-03-14T09:14:00+05:30')):
        c2,q=await at(b,now);s=await show(q,rec(at=ms('2029-03-13T15:40:00+05:30')));ok('old record: no notice on '+label,'old' not in s['notes'],s['notes']);await c2.close()
    c2,q=await at(b,'2029-03-14T10:00:00+05:30',fixed=False);s=await show(q,rec(at=ms('2029-03-14T09:45:00+05:30')))
    before=s['notes'];await q.clock.fast_forward('20:00');await q.clock.run_for(31000);await q.wait_for_timeout(200)
    ok('old record: the notice appears on an open screen as time passes',before=={} and await q.evaluate("!!document.querySelector('[data-tr=old].tr-note')"),before);await c2.close()

    # ---------- late prices
    s=await show(p,rec(lateMinutes=4));ok('late prices',s['notes']=={'late':'Prices are 4 minutes behind.'},s['notes'])
    s=await show(p,rec(lateMinutes=1));ok('late prices: one minute',s['notes']=={'late':'Prices are 1 minute behind.'},s['notes'])

    # ---------- error, with and without numbers (partial send keeps the last good numbers: real server SQL + sync)
    s=await show(p,rec(error='The price feed did not answer'))
    ok('error with numbers: plain words and numbers kept',s['notes']=={'error':'The trading app reported a problem: The price feed did not answer'} and s['num']=='₹1,357',s['notes'])
    s=await show(p,{'v':1,'at':ms(NOW),'lateMinutes':0,'error':'Could not start'})
    ok('error with no numbers: notice and empty text','Could not start' in s['notes']['error'] and EMPTY in s['text'] and not s['order'] and s['num'] is None and CLEAN(s['text']),s['text'][:400])
    c3,q=await at(b,fixed=False)
    st=await q.evaluate("u=>LD.signIn(u,'pk','test@example.com','pw')",MOCK)
    mock('/__put',{'email':'test@example.com','col':'meta','id':'trading','data':rec()});await q.evaluate("LD.sync()");await q.wait_for_timeout(500)
    await q.evaluate("()=>{state.view='money';state.mm='trading';render()}");await q.wait_for_timeout(200)
    ok('server put then sync brings the record to the app',(await q.inner_text('#app .sec-hero__num')).strip()=='₹1,357',st)
    mock('/__put',{'email':'test@example.com','col':'meta','id':'trading','data':{'v':1,'at':ms(NOW),'lateMinutes':0,'error':'Feed down'}});await q.evaluate("LD.sync()");await q.wait_for_timeout(600)
    s=await show(q)
    ok('partial error send keeps the last good numbers',s['num']=='₹1,357' and 'Feed down' in s['notes'].get('error','') and len(s['order'])==5,(s['num'],s['notes']))
    mock('/__put',{'email':'test@example.com','col':'meta','id':'trading','data':rec()});await q.evaluate("LD.sync()");await q.wait_for_timeout(600)
    s=await show(q);ok('a good send with error null clears the error',s['notes']=={},s['notes'])
    ok('the app never writes the record back',await q.evaluate("LD.status().pending")==0)
    await c3.close()

    # ---------- losing month
    r=rec();r['practice']['total']={'trades':9,'wins':1,'beforeCosts':-3000,'costs':1400,'profit':-4400,'worstDrop':4400}
    s=await show(p,r)
    ok('losing month: minus sign and red costs tiles',s['num']=='−₹4,400' and '−₹3,000' in s['cards']['costs'] and await p.evaluate("document.querySelectorAll('[data-tr=costs] .stat-t.bad').length")==2,(s['num'],s['cards']['costs']))

    # ---------- practice over / not started
    c4,q=await at(b,'2029-03-30T15:30:00+05:30');s=await show(q,rec())
    ok('practice finished after the last close','Practice finished' in s['chips'] and s['num']=='₹1,357' and '20 of 20 weekdays' in s['sub'] and len(s['days'])==20,(s['chips'],s['sub']));await c4.close()
    c4,q=await at(b,'2029-04-10T11:00:00+05:30');s=await show(q,rec());ok('practice finished weeks later, results kept','Practice finished' in s['chips'] and s['num']=='₹1,357',s['chips']);await c4.close()
    c4,q=await at(b,'2029-03-01T11:00:00+05:30');s=await show(q,rec(at=ms('2029-03-01T10:55:00+05:30')))
    ok('before the start: Starts chip, 0 of 20','Starts 5 Mar' in s['chips'] and '0 of 20 weekdays' in s['sub'],(s['chips'],s['sub']));await c4.close()

    # ---------- device in another time zone: India dates and times
    c5,q=await at(b,'2029-03-13T23:30:00+00:00','America/Los_Angeles')   # 14 Mar 05:00 in India
    s=await show(q,rec(at=ms('2029-03-13T15:40:00+05:30')))
    ok('other time zone: today is the India date, times are India times',s['days']['2029-03-14']['today'] and s['up']=='Updated 13 Mar, 3:40 pm' and '7 of 20 weekdays' in s['sub'],(s['up'],s['sub']));await c5.close()

    # ---------- missing, null and wrong-type fields: Money never breaks
    await p.evaluate("()=>{window.__errs=[]}")
    base=rec();bad=[{}, {'v':1}, {'at':'soon','lateMinutes':'x','error':{'a':1},'practice':'no','paper':[1],'equity':7},
        {'at':ms(NOW),'practice':{}}, {'practice':None,'paper':None,'equity':None,'at':None,'error':None},
        {'at':1e30,'practice':{'start':'2029-13-40','end':5,'total':[],'strategies':{},'days':'x'},'paper':{},'equity':{}},
        {'at':ms(NOW),'practice':{'start':'2029-03-05','end':'2999-01-01','total':{'trades':'7','profit':'12'},'strategies':[None,5,{}],'days':[None,{'date':9},{'date':'2029-03-05'}]},'paper':{'value':'x','nextMorning':'toString'},'equity':{'dates':[1,None,'x'],'amount':None,'stopPercent':'9'}},
        {'at':ms(NOW),'practice':{'start':'2029-03-05','end':'2029-03-30'}}]
    for key in list(base):
        r=rec();del r[key];bad.append(r);bad.append(rec(**{key:None}));bad.append(rec(**{key:'x'}))
    for key in list(base['practice']):
        r=rec();del r['practice'][key];bad.append(r)
    fails=[]
    for i,r in enumerate(bad):
        s=await show(p,r)
        if not (CLEAN(s['text']) and s['warn']==WARN and s['title'] and 'could not be shown' not in s['text']):fails.append((i,r,s['text'][:200]))
    ok(f'{len(bad)} broken records: no NaN/undefined/null, warning kept, no crash',not fails and not p.errs,(fails[:2],p.errs[:2]))
    s=await show(p,{'at':ms(NOW),'practice':{'total':{}}})
    ok('a missing number is a dash, never zero',s['num']=='—' and '₹0' not in s['text'],(s['num'],s['text'][:300]))
    s=await show(p,bad[6])
    ok('wrong-type amounts are dashes',s['num']=='—' and '— each' in s['cards']['equity'] and '₹' not in s['text'],s['text'][:500])
    r=rec();del r['equity'];s=await show(p,r);ok('a missing section is left out','equity' not in s['order'] and 'paper' in s['order'],s['order'])
    for tab in ('spend','list','people','poker','manage'):
        await p.evaluate("t=>{state.mm=t;render()}",tab);await p.wait_for_timeout(80)
    ok('other Money tabs still render with a broken record',not p.errs and await p.evaluate("!!document.querySelector('.subnav')"),p.errs[:2])

    # ---------- hostile strings
    evil='<img src=x onerror="window.__pwn=1">'
    r=rec(error=evil+'e'*600);r['practice']['strategies']=[{'name':evil,'status':'<script>window.__pwn=1</script>'+'s'*500,'trades':1,'profit':1}]
    r['equity']['dates']=[evil];r['paper']['nextMorning']=evil;s=await show(p,r)
    ok('hostile strings are shown as text, never run',await p.evaluate("!window.__pwn&&!document.querySelector('#app img[src=x],#app script')") and '<img' in s['text'],s['notes'])
    ok('status and error are capped; no sideways scroll',len(s['notes']['error'])<260 and 's'*90 not in s['text'] and s['sw']<=390,(len(s['notes']['error']),s['sw']))

    # ---------- hide amounts
    await put(p,rec())
    await show(p)
    await p.click('#app [data-act=mhidet]');await p.wait_for_timeout(200)
    s=await show(p)
    money=await p.evaluate("[s=>0,...document.querySelectorAll('#app .sec-hero__num,#app .tr-v,#app .stat-t__v,#app .tr-st b.mono,#app .tr-facts span')].length")
    ok('hide amounts: no rupee figure anywhere',s['num']=='₹ ••••' and not __import__('re').search(r'₹\s?\d',s['text']) and '−' not in s['text'],s['text'][:600])
    ok('hide amounts: no red or green tone',await p.evaluate("document.querySelectorAll('#app .tr-good,#app .tr-bad,#app .stat-t.good,#app .stat-t.bad').length")==0)
    ok('hide amounts: days without results and the stop stay readable',s['days']['2029-03-06']['v']=='No trades' and '30% stop' in s['cards']['equity'])
    await p.click('#app [data-act=mhidet]');await p.wait_for_timeout(150)

    # ---------- search
    await p.evaluate("()=>{state.view='today';render();ldSearch.open()}");await p.wait_for_timeout(300)
    await p.fill('#srch-q','trading');await p.wait_for_timeout(400)
    await p.get_by_text('Money › Trading').click();await p.wait_for_timeout(300)
    ok('search: Money › Trading opens the tab',await p.evaluate("state.view==='money'&&state.mm==='trading'&&!!document.querySelector('.tr-warn')"))
    ok('no page errors',not p.errs,p.errs)
    await c.close()

    # ---------- isolation: pretend results never change a real-money figure
    c,p=await at(b,'2029-04-02T11:00:00+05:30',seeded=True)
    await p.evaluate("""()=>{saveCfg({calToken:'x'.repeat(24)});const d=(n)=>'2029-03-'+n;
      addEntry({type:'txn',kind:'expense',amount:640,category:'Food',account:'cash',note:'Sample lunch',date:d('10')});
      addEntry({type:'txn',kind:'income',amount:9000,category:'Income',account:'cash',note:'Sample income',date:d('11')});
      addEntry({type:'txn',kind:'expense',amount:120,category:'Food',account:'cash',note:'Sample chai',date:'2029-04-01'});render()}""");await p.wait_for_timeout(600)
    SNAP="""()=>{const keep=state.mm,o={};
      o.safe=safeSpend();o.spend=['2029-03','2029-04'].map(monthSpend).map(m=>[m.total,m.by]);o.nw=lifeNw();o.owed=owedList(true);
      o.bal=C().accounts.map(a=>[a.id,accountBal(a)]);o.report=monthMd('2029-03');
      for(const t of ['spend','list','people','poker','manage']){state.mm=t;o['html_'+t]=vMoney()}
      state.mm=keep;const strip=d=>{const x=d&&JSON.parse(JSON.stringify(d));if(x)delete x.at;return x};
      o.rem=strip(remSchedule());o.cal=calItems();o.metaRem=strip(LD.get('meta','reminders'));o.metaCal=strip(LD.get('meta','calendar'));
      o.entries=state.entries.length;o.todos=state.todos.length;o.cfg=C();return JSON.stringify(o)}"""
    await put(p,None);await p.wait_for_timeout(500)
    a=await p.evaluate(SNAP)
    seen=[]
    for v in (987654321,-987654321):
        r=rec(at=ms('2029-04-02T10:55:00+05:30'));r['practice']['total']={'trades':99,'wins':99,'beforeCosts':v,'costs':987654321,'profit':v,'worstDrop':987654321}
        r['practice']['days']=[{'date':'2029-03-07','trades':1,'profit':v}];r['paper']['value']=987654321;r['equity']['amount']=987654321
        s=await show(p,r);seen.append(s['num'])
        await p.evaluate("()=>{state.mm='spend';render()}");await p.wait_for_timeout(600)
        z=await p.evaluate(SNAP)
        ok('isolation: month-end card present for the comparison','mm-monthend' in z)
        diff=[k for k in json.loads(a) if json.loads(a)[k]!=json.loads(z).get(k)]
        ok('isolation: safe to spend, spending, net worth, owed, balances, month-end, report, Money tabs, reminders, calendar unchanged ('+('profit' if v>0 else 'loss')+')',a==z,diff)
    ok('isolation: the big figures really were on the Trading tab',seen==['₹98,76,54,321','−₹98,76,54,321'],seen)
    ok('no page errors (isolation)',not p.errs,p.errs)
    await close();finish()
asyncio.run(main())
