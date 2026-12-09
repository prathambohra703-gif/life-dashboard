"""Step 2: suggestion inbox (edit, approve all, dismiss all, topic and case kinds), agent status panel, continue-the-cut card."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h

async def fresh_at(b,iso='2026-11-30T10:00:00+05:30',w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    await p.evaluate("()=>{state.det.needs=true;state.det.wispr=true;render()}")
    return c,p

SEED="""(()=>{const c=Object.keys(COURSES)[0];
LD.write('proposals','p1',{at:Date.now()-3600e3,items:[
 {kind:'todo',title:'Email Prof. Rao',pri:'high',q:'q1',why:'asked in class'},
 {kind:'deadline',title:'Moot memo draft',date:'2026-12-10',k:'Submission',course:COURSES[c],why:'on the calendar'},
 {kind:'log',cmd:'spent 120 on lunch',why:'receipt'},
 {kind:'note',text:'Call the library about the reserve copy',why:'said aloud'},
 {kind:'topic',course:COURSES[c],t:'Winding up grounds',why:'lecture 4'},
 {kind:'case',course:COURSES[c],name:'Salomon v Salomon',point:'Separate legal personality',topic:'Winding up grounds',why:'lecture 4'}]});return c})()"""
OPEN="(()=>{const o=[];LD.list('proposals').forEach(p=>(p.items||[]).forEach(i=>{if(!i.status)o.push(i.kind)}));return o})()"
STAT="LD.list('proposals').flatMap(p=>p.items.map(i=>i.status||'open'))"

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    cid=await ev(SEED);await p.wait_for_timeout(500)
    ok('card shows 6 suggestions with labels',await ev("document.querySelectorAll('#needs [data-x=propok]').length===6&&+document.querySelector('[data-td=needs-n]').textContent===document.querySelectorAll('#needs .nd-list > .nd-row').length") and 'Add a topic' in await ev("document.querySelector('#needs').textContent") and 'Add a case' in await ev("document.querySelector('#needs').textContent"))
    ok('Approve all and Dismiss all are on the card',await ev("!!document.querySelector('[data-x=propall]')&&!!document.querySelector('[data-x=propnoall]')"))
    # edit a todo
    await p.click('#needs [data-x=propedit][data-i="0"]');await p.wait_for_timeout(200)
    ok('edit sheet prefilled',await ev("document.querySelector('#layer input[name=title]').value")=='Email Prof. Rao')
    await p.fill('#layer input[name=title]','Email Prof. Rao about the viva');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('edited todo saved with edited title',await ev("state.todos.some(t=>t.title==='Email Prof. Rao about the viva')"))
    ok('proposal keeps approved + edited:true',await ev("(()=>{const i=LD.get('proposals','p1').items[0];return i.status==='approved'&&i.edited===true&&i.title==='Email Prof. Rao about the viva'})()"))
    # approve all
    ntodo0=await ev("state.todos.length")
    await p.click('[data-x=propall]');await p.wait_for_timeout(500)
    r=await ev("({todos:state.todos.length,acad:Object.values(state.acad).filter(a=>a.t==='Moot memo draft').length,note:(day(state.date).note||'').includes('reserve copy'),topics:(C().revise||{})['"+cid+"']&&C().revise['"+cid+"'].topics.map(t=>t.t),cases:((C().revise||{})['"+cid+"']||{}).cases,pend:state.chat.pending.length,logsaved:state.entries.some(e=>/lunch/i.test(e.name||e.note||''))})")
    ok('approve all: deadline and note',r['acad']==1 and r['note'],r)
    ok('approve all: topic and linked case',r['topics']==['Winding up grounds'] and len(r['cases'])==1 and r['cases'][0]['name']=='Salomon v Salomon' and bool(r['cases'][0].get('topicId')),r)
    ok('approve all: log is a pending card, not saved',r['pend']==1 and not r['logsaved'],r)
    ok('all items approved',await ev(STAT)==['approved']*6,await ev(STAT))
    ok('card gone after approval',await ev("!document.querySelector('#needs [data-x=propok]')"))
    # undo
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(500)
    r=await ev("({acad:Object.values(state.acad).filter(a=>a.t==='Moot memo draft').length,note:(day(state.date).note||'').includes('reserve copy'),rv:((C().revise||{})['"+cid+"']||{}),pend:state.chat.pending.length,viva:state.todos.some(t=>t.title==='Email Prof. Rao about the viva')})")
    ok('undo removes deadline, note, topic, case, pending log',r['acad']==0 and not r['note'] and not (r['rv'].get('topics') or []) and not (r['rv'].get('cases') or []) and r['pend']==0,r)
    ok('undo: items open again (the edited one stays approved)',await ev(STAT)==['approved']+['open']*5,await ev(STAT))
    # dismiss all
    await p.wait_for_timeout(300)
    await p.click('[data-x=propnoall]');await p.wait_for_timeout(400)
    ok('dismiss all marks the rest dismissed',await ev(STAT)==['approved']+['dismissed']*5,await ev(STAT))
    # unmatched course opens edit
    await ev("LD.write('proposals','p2',{at:Date.now(),items:[{kind:'topic',course:'Astro-physics',t:'Black holes'}]})");await p.wait_for_timeout(400)
    await p.click('#needs [data-x=propok]');await p.wait_for_timeout(300)
    ok('unmatched course opens the Edit sheet',await ev("!!document.querySelector('#layer select[name=course]')&&/match that course/.test(document.querySelector('#layer').textContent)"))
    ok('nothing was added yet',await ev("!JSON.stringify(C().revise||{}).includes('Black holes')"))
    await ev("document.querySelector('#layer select[name=course]').value='"+cid+"'")
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('picked course then topic added',await ev("JSON.stringify(C().revise['"+cid+"'].topics).includes('Black holes')"))
    # validation
    await ev("LD.write('proposals','p3',{at:Date.now(),items:[{kind:'deadline',title:'Bad',date:'2026-13-45'},{kind:'todo',title:'  '},{kind:'zap',text:'x'}]})");await p.wait_for_timeout(400)
    msgs=[]
    for k in range(3):
        await p.click(f'#needs [data-x=propok][data-id=p3][data-i="{k}"]');await p.wait_for_timeout(150);msgs.append(await ev("document.querySelector('#toast').textContent"))
    ok('bad date, empty title, unknown kind refused',msgs[0].startswith('That deadline needs')and msgs[1].startswith('That suggestion has no title') and msgs[2].startswith('Unknown'),msgs)
    ok('refused items stay open',await ev("LD.get('proposals','p3').items.every(i=>!i.status)"))
    # edited log goes to dock pending
    await ev("LD.write('proposals','p4',{at:Date.now(),items:[{kind:'log',cmd:'spent 50 on tea'}]})");await p.wait_for_timeout(400)
    await p.click('#needs [data-x=propedit][data-id=p4]');await p.fill('#layer textarea[name=cmd]','spent 80 on tea');await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('edited log lands in the dock as pending, unsaved',await ev("state.chat.pending.length===1&&!state.entries.some(e=>/tea/i.test(JSON.stringify(e)))"))
    ok('no page errors, no overflow at 390',not p.errs and await ev("document.documentElement.scrollWidth")==390,p.errs)
    await c.close()

    # ---------- agent status
    c,p=await fresh_at(b);ev=p.evaluate
    now=await ev("Date.now()")
    await ev("settingsSheet()");await p.click('[data-x=agents]');await p.wait_for_timeout(300)
    row=lambda k:"(()=>{const r=document.querySelector('[data-agent="+k+"]');return r?r.textContent:''})()"
    order=await ev("[...document.querySelectorAll('.ag-li b')].map(x=>x.textContent)")
    ok('agents listed in order',order==['Wispr logger','Morning paper','Daily backup','Calendar feed','Health check','CFA coach','Semester Scribe','Law scout','Outlook check','Night shift','Fitbit sync'],order)
    ok('retired agents (Sunday prep, Month-end, Journal scout) are gone from the list',not any(x in order for x in ['Sunday review prep','Month-end report','Journal scout']))
    ok('health: Never run with no record',(await ev(row('health'))).endswith('Never run'))
    ok('no gear dot (problems show on the status dot now)',await ev("!document.querySelector('[data-act=settings]').classList.contains('agdot')"))
    await ev("LD.write('meta','agent-health',{at:Date.now(),ok:true,summary:'All good',detail:'Sync fine.'})");await p.wait_for_timeout(300)
    await ev("agentSheet()")
    t=await ev(row('health'));ok('health: Worked with summary',t.endswith('Worked') and 'All good' in t,t)
    await p.click('[data-agent=health] .ag-row');await p.wait_for_timeout(150)
    ok('tap shows detail',await ev("document.querySelector('[data-agent=health] .ag-detail').textContent")=='Sync fine.')
    ok('health feed fine when the check worked',await ev("HEALTH.feeds().find(f=>f.key==='health').st")=='ok')
    await ev("XS.agentOpen='';LD.write('meta','agent-health',{at:Date.now(),ok:false,summary:'Backup missing'})");await p.wait_for_timeout(400)
    await ev("agentSheet()")
    t=await ev(row('health'));ok('health ok:false is Problem',t.endswith('Problem'),t)
    ok('health ok:false: gear stays plain, the health feed is late with its summary',await ev("!document.querySelector('[data-act=settings]').classList.contains('agdot')") and await ev("(f=>f.st==='late'&&f.text==='Backup missing')(HEALTH.feeds().find(f=>f.key==='health'))"))
    await ev("LD.write('meta','agent-health',{at:Date.now(),ok:true,summary:'fine'});LD.write('meta','agent-outlook',{at:Date.now()-40*3600e3,ok:true,summary:'old'});LD.write('meta','agent-scribe',{at:Date.now()-40*3600e3,ok:false,summary:'Setup test'})");await p.wait_for_timeout(400)
    await ev("agentSheet()")
    ok('daily agent 40 h ago is Problem',(await ev(row('outlook'))).endswith('Problem'))
    ok('Semester Scribe before Feb 2027 is Not yet, not Problem',(await ev(row('scribe'))).endswith('Not yet'),await ev(row('scribe')))
    ok('stale agent: gear stays plain',await ev("!document.querySelector('[data-act=settings]').classList.contains('agdot')"))
    await ev("LD.write('meta','agent-scribe',{at:Date.now()-2*3600e3,ok:true,summary:'fine'});LD.write('meta','backup',{at:Date.now()-3*3600e3,file:'b.json',records:812})");await p.wait_for_timeout(400)
    await ev("agentSheet()")
    t=await ev(row('backup'));ok('backup shows file, records, 3 h ago, Worked',all(x in t for x in ['b.json','812','3 h ago','Worked']),t)
    ok('backup 3 h ago: backup feed fine',await ev("HEALTH.feeds().find(f=>f.key==='backup').st")=='ok')
    ok('agent sheet fits at 390',await ev("document.documentElement.scrollWidth")==390 and await ev("document.querySelector('#layer .card').scrollWidth<=document.querySelector('#layer .card').clientWidth+1"))
    ok('Settings has an Agents group',await ev("(settingsSheet(),/Agents/.test(document.querySelector('#layer').textContent))"))
    ok('no page errors',not p.errs,p.errs)
    await c.close()

    # ---------- honest health dot (top-bar #sync) and the Status sheet
    SHOTS=os.environ.get('SHOTS','/tmp/claude-0/-home-user-life-dashboard/8a912fcc-9986-53ff-ac39-7f02d28d5e9f/scratchpad/shots2')
    os.makedirs(SHOTS,exist_ok=True)
    SYNCED="LD.status=()=>({mode:'synced',pending:0,last:Date.now()-60e3,err:null,email:'t@example.com'});LD.failed=false"
    FRESH="""(()=>{const n=Date.now(),H=36e5;
      LD.write('meta','agent-fitbit',{at:n-2*H,ok:true,summary:'8,123 steps'});
      LD.write('meta','paper-2026-12-08',{date:'2026-12-08',at:n-2*H,news:[{h:'Story'}]});
      LD.write('proposals','2026-12-08-wispr',{at:n-H,auto:true,items:[]});
      LD.write('meta','backup',{at:n-3*H,file:'b.json',records:800});
      LD.write('meta','agent-health',{at:n-H,ok:true,summary:'All checks fine',items:[]})})()"""
    PILL="(()=>{const e=document.querySelector('#sync');return {cls:e.className,text:e.textContent,vis:e.querySelector('span')?e.querySelector('span').getBoundingClientRect().width:0,aria:e.getAttribute('aria-label'),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}})()"
    for W in (390,1366):
        c,p=await fresh_at(b,'2026-12-08T08:00:00+05:30',w=W);ev=p.evaluate
        await ev("state.det.needs=false;render()")
        await ev(SYNCED);await ev(FRESH);await p.wait_for_timeout(400);await ev("setSync()")
        pl=await ev(PILL)
        if W==390:
            ok('dot: all fresh -> green dot, no visible text',all(x in pl['cls'] for x in ['hdot','good']) and pl['vis']<=1,pl)
            ok('dot: aria-label says all is running',pl['aria']=='All synced and running. Open status',pl)
            ok('dot: 44 px hit area',pl['w']>=44 and pl['h']>=44,pl)
            ok('feeds: five feeds, all fine',await ev("HEALTH.feeds().map(f=>f.key+':'+f.st).join()")=='steps:ok,paper:ok,wispr:ok,backup:ok,health:ok',await ev("HEALTH.feeds().map(f=>f.key+':'+f.st+':'+f.text)"))
        await p.screenshot(path=f'{SHOTS}/cloud-dot-green-{W}.png')
        await ev("LD.write('meta','agent-fitbit',{at:Date.now()-40*36e5,ok:true})");await p.wait_for_timeout(300);await ev("setSync()")
        pl=await ev(PILL)
        if W==390:
            ok('dot: Fitbit 40 h -> amber "Steps last synced …"',pl['cls'].startswith('pill warn') and 'hdot' not in pl['cls'] and pl['text'].startswith('Steps last synced'),pl)
            ok('amber pill fits the top bar at 390',await ev("document.documentElement.scrollWidth")==390 and await ev("(e=>e.scrollWidth<=e.clientWidth+1)(document.querySelector('#sync span'))"),pl)
        await p.screenshot(path=f'{SHOTS}/cloud-dot-amber-{W}.png')
        await p.click('#sync');await p.wait_for_timeout(300)
        await p.screenshot(path=f'{SHOTS}/cloud-status-sheet-{W}.png')
        if W==390:
            rows=await ev("[...document.querySelectorAll('#layer .st-li')].map(r=>r.dataset.feed+'|'+r.querySelector('.ag-pill').textContent)")
            ok('tap opens Status with 6 rows',await ev("/^Status/.test(document.querySelector('#layer h2').textContent)") and [r.split('|')[0] for r in rows]==['sync','steps','paper','wispr','backup','health'],rows)
            ok('Status: Steps is Late with a plain fix, others Fine',rows[1]=='steps|Late' and all(r.endswith('|Fine') for r in rows[2:]) and await ev("/health shortcut/.test(document.querySelector('[data-feed=steps]').textContent)"),rows)
            ok('Status sheet fits at 390',await ev("document.documentElement.scrollWidth")==390 and await ev("document.querySelector('#layer .card').scrollWidth<=document.querySelector('#layer .card').clientWidth+1"))
            await p.click('#layer [data-x=agents]');await p.wait_for_timeout(300)
            ok('Status: "All agents" opens the agent list',await ev("/^Agent status/.test(document.querySelector('#layer h2').textContent)"))
            await ev("statusSheet()");await p.click('#layer [data-x=stcloud]');await p.wait_for_timeout(200)
            ok('Status: "Cloud settings" opens the cloud sheet',await ev("/^Cloud sync/.test(document.querySelector('#layer h2').textContent)"))
            await ev("closeSheet()")
            # paper rule
            f=lambda iso:"HEALTH.feeds(Date.parse('"+iso+"')).find(x=>x.key==='paper')"
            await ev("LD.write('meta','paper-2026-12-08',{date:'2026-12-08',at:Date.now()-2*36e5,news:[]})");await p.wait_for_timeout(200)
            ok('paper with news:[] at 08:00 -> "Paper came with no news"',await ev(f('2026-12-08T08:00:00+05:30')+".text")=='Paper came with no news')
            ok('paper at 06:00 -> fine',await ev(f('2026-12-08T06:00:00+05:30')+".st")=='ok')
            ok('no paper today at 08:00 -> "No morning paper today"',await ev(f('2026-12-09T08:00:00+05:30')+".text")=='No morning paper today')
            await ev("LD.write('meta','paper-2026-12-08',{news:[{h:'x'}]})");await ev("LD.write('meta','agent-fitbit',{at:Date.now()-36e5})")
            # health check watching itself
            await ev("LD.write('meta','agent-health',{at:Date.now()-27*36e5,ok:true,summary:'All checks fine'})");await p.wait_for_timeout(200);await ev("setSync()")
            ok('agent-health 27 h -> "Health check stopped …"',(await ev(PILL))['text'].startswith('Health check stopped'),await ev(PILL))
            await ev("LD.write('meta','agent-health',{at:Date.now()-36e5,ok:false,summary:'2 problem(s): backup, fitbit and some much longer words',items:[{key:'backup',title:'Daily backup has not run for 2 day(s)',why:'Open script.google.com'}]})");await p.wait_for_timeout(200);await ev("setSync()")
            t=(await ev(PILL))['text']
            ok('agent-health ok:false -> one plain problem line',t=='Daily backup is late',t)
            await ev("statusSheet()")
            ok('Status: Health check shows the stored problem items',await ev("/Daily backup: Open script.google.com/.test(document.querySelector('[data-feed=health]').textContent)"))
            await ev("LD.write('meta','agent-health',{at:Date.now()-36e5,ok:false,summary:'3 problem(s): cfa, lawfeed, outlook',items:[{key:'cfa',title:'Cfa reported a problem',why:'Behind by 71 min/day; Drive set not refreshed'},{key:'lawfeed',title:'Lawfeed reported a problem',why:'Bar & Bench not reachable: Claude in Chrome not connected'},{key:'outlook',title:'Outlook reported a problem',why:'Outlook not reachable: Claude in Chrome not connected'}]})");await p.wait_for_timeout(200);await ev("setSync()")
            t=(await ev(PILL))['text'];ok('Chrome problems count once: 2 things need a look',t=='2 things need a look',t)
            await ev("statusSheet()");tx=await ev("document.querySelector('[data-feed=health]').textContent")
            ok('Status: one Chrome line with the fix, CFA in plain words',tx.count('Claude in Chrome was not connected')==1 and 'Law scout and Outlook check' in tx and 'click the Claude icon' in tx and 'CFA coach:' in tx and 'reported a problem' not in tx,tx)
            await ev("XS.props.push({id:'health-2026-12-08',items:[{kind:'todo',title:'Cfa reported a problem',pri:'high',q:'q1',why:'x'}]})")
            ok('old health-* to-dos are not in Needs you',await ev("!propOpenList().some(x=>x.p.id==='health-2026-12-08')"))
            await ev("closeSheet()")
            await ev("LD.write('meta','agent-health',{at:Date.now()-36e5,ok:false,summary:'1 problem(s): backup',items:[{key:'backup',title:'Daily backup has not run for 2 day(s)',why:'Open script.google.com'}]})")
            await ev("LD.write('meta','backup',{at:Date.now()-31*36e5})");await p.wait_for_timeout(200);await ev("setSync()")
            ok('two problems -> "2 things need a look"',(await ev(PILL))['text']=='2 things need a look',await ev(PILL))
            # never-written feed stays quiet
            await ev("LD.write('meta','backup',{at:Date.now()-36e5});LD.write('meta','agent-health',{at:Date.now()-36e5,ok:true,summary:'fine',items:[]});LD.remove('meta','agent-fitbit')");await p.wait_for_timeout(200);await ev("setSync()")
            ok('never-written Fitbit is "Not set up" and the dot stays green',await ev("HEALTH.feeds().find(f=>f.key==='steps').st")=='off' and 'hdot' in (await ev(PILL))['cls'])
            # sync states win
            await ev("LD.status=()=>({mode:'error',pending:2,last:0,err:'x',email:'t'});LD.write('meta','backup',{at:Date.now()-40*36e5});setSync()")
            ok('sync failure wins: "Sync problem · tap", red',(await ev(PILL))['text']=='Sync problem · tap' and 'bad' in (await ev(PILL))['cls'],await ev(PILL))
            await ev("LD.status=()=>({mode:'pending',pending:3,last:0,err:null,email:'t'});setSync()")
            ok('pending keeps its words',(await ev(PILL))['text']=='3 waiting to sync')
            await ev("LD.status=()=>({mode:'local',pending:0,last:0,err:null,email:''});setSync()")
            ok('"On this device only" stays amber; tap opens cloud settings',(await ev(PILL))['text']=='On this device only' and 'warn' in (await ev(PILL))['cls'])
            await p.click('#sync');await p.wait_for_timeout(200)
            ok('local: tap opens the cloud sheet',await ev("/^Cloud sync/.test(document.querySelector('#layer h2').textContent)"))
            await ev("closeSheet()")
            ok('gear never carries the old agent dot',await ev("!document.querySelector('[data-act=settings]').classList.contains('agdot')"))
            # Needs you ordering helper: money first, cap 3
            ok('NEEDS.order puts money rows first, keeps the rest in order',await ev("""NEEDS.order(['<div class="li a">x1','<div class="li nd-row" data-money="1">m1','<div class="li b">x2','<div class="li c" data-money="1">m2']).map(h=>h.slice(-2)).join()""")=='m1,m2,x1,x2' and await ev("NEEDS.cap")==3)
            await ev("LD.write('proposals','pmoney',{at:Date.now(),items:[{kind:'todo',title:'Read ch 3'},{kind:'expense',amount:120,note:'lunch'}]})");await p.wait_for_timeout(300)
            ok('a money suggestion row is marked data-money, others are not',await ev("(r=>!NEEDS.isMoney(r[0])&&NEEDS.isMoney(r[1]))(propRows())"))
            ok('marked rows can still be hidden by Today\'s "Show all"',await ev("propRows()[1].replace('<div class=\"li ','<div hidden class=\"li ').includes('hidden')"))
            # Sunday review push, from the reminders schedule
            tk=await ev("remSchedule().tasks.filter(x=>/^sunrev-/.test(x.id)).map(x=>x.fire)")
            ok('Sunday review push: next 4 Sundays at 20:00',tk==['2026-12-13T20:00','2026-12-20T20:00','2026-12-27T20:00','2027-01-03T20:00'],tk)
            await ev("dbSetDay('2026-12-20',{focus:'Sleep by 11'})")
            tk=await ev("remSchedule().tasks.filter(x=>/^sunrev-/.test(x.id)).map(x=>x.fire)")
            ok('Sunday review push: skipped once that Sunday\'s focus is set',tk==['2026-12-13T20:00','2026-12-27T20:00','2027-01-03T20:00'],tk)
            d=await ev("RemCore.due(remSchedule(),{ymd:'2026-12-13',min:1201,win:2},remDay)")
            ok('8 PM preview: one push "Your week in review is ready" opening #go=sunday',[(x['title'],x.get('url')) for x in d]==[('Your week in review is ready','./#go=sunday')],d)
            pr=await ev("remSchedule().protein")
            ok('protein reminder carries wake and bed for the pace text',bool(pr.get('wake')) and bool(pr.get('bed')),pr)
            ok('no page errors (health dot)',not p.errs,p.errs)
        await c.close()
    # deep link from the push: Sunday 20:05, app was on Money
    c,p=await fresh_at(b,'2026-12-13T20:05:00+05:30');ev=p.evaluate
    await ev("state.view='money';state.date=addDays(todayStr(),-3);render()")
    await ev("location.hash='go=sunday'");await p.wait_for_timeout(400)
    ok('#go=sunday opens Today on today (Sunday review)',await ev("state.view==='today'&&state.date===todayStr()&&!/go=/.test(location.hash)"),await ev("[state.view,state.date,location.hash]"))
    ok('Sunday mode shows on Today',await ev("/Sunday review/.test(document.querySelector('#app').textContent)"))
    ok('no page errors (deep link)',not p.errs,p.errs)
    await c.close()

    # ---------- continue the cut
    tg=lambda: "document.querySelector('#cutcard')"
    c,p=await fresh_at(b,'2027-01-31T10:00:00+05:30');ev=p.evaluate
    ok('cut card hidden on 2027-01-31',await ev("!"+tg()))
    await c.close()
    for btn,want,kc in [('cutcont','cut',2050),('cutmaint','maint',2500)]:
        c,p=await fresh_at(b,'2027-02-01T10:00:00+05:30');ev=p.evaluate
        ok('cut card shows on 2027-02-01',await ev("!!"+tg()) and 'Continue at 2,050 kcal' in await ev(tg()+".textContent") and 'Stay at maintenance' in await ev(tg()+".textContent"))
        ok('until chosen: 2,050',await ev("C().targets.kcal")==2050,await ev("C().targets.kcal"))
        await p.click(f'#cutcard [data-x={btn}]');await p.wait_for_timeout(500)
        ok(f'{btn} saves cfg.program.after',await ev("C().program.after")==want)
        ok(f'{btn}: kcal target {kc}, protein 150',await ev("[C().targets.kcal,C().targets.protein]")==[kc,150],await ev("C().targets"))
        ok(f'{btn}: card gone',await ev("!"+tg()))
        ok('no page errors',not p.errs,p.errs)
        await c.close()
    await b.close();await _h.close();finish()
asyncio.run(main())
