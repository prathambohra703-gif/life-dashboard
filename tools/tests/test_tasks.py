"""Tasks with due dates, push reminders, repeats: the task sheet, list display, published reminders, completion of repeating tasks, Needs you."""
import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h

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
    ok('clock pinned to Tue 1 Dec 2026',await ev("todayStr()")=='2026-12-01')
    # ---------- the sheet
    await ev("taskSheet()");await p.wait_for_timeout(200)
    ok('sheet: Remind me and Repeat are hidden until a date is set',await ev("document.querySelector('.tk-when').hidden===true"))
    await p.fill('.tk-form [name=title]','Email the JSA HR')
    await p.click('.tk-quick [data-v="1"]')
    ok('sheet: Tomorrow chip sets the date, Remind appears and defaults to At the time',await ev("(()=>{const f=document.querySelector('.tk-form');return f.elements.due.value==='2026-12-02'&&!document.querySelector('.tk-when').hidden&&f.elements.remind.value==='at'})()"))
    ok('sheet: default with no time is the day at 9:00 AM',(await ev("document.querySelector('.tk-hint').textContent"))=='Reminds you Tomorrow at 9 AM.',await ev("document.querySelector('.tk-hint').textContent"))
    await p.fill('.tk-form [name=time]','17:00')
    await p.select_option('.tk-form [name=remind]','1h')
    await p.select_option('.tk-form [name=repeat]','weekly')
    hint=await ev("document.querySelector('.tk-hint').textContent")
    ok('sheet: hint says when it rings',hint=='Reminds you Tomorrow at 4 PM, then every week.',hint)
    ok('sheet: the options are None / At the time / 15 min before / 1 hour before / 1 day before / Custom',await ev("[...document.querySelectorAll('.tk-form [name=remind] option')].map(o=>o.textContent).join('|')")=='None|At the time|15 min before|1 hour before|1 day before|Custom')
    ok('sheet: repeat options',await ev("[...document.querySelectorAll('.tk-form [name=repeat] option')].map(o=>o.textContent).join('|')")=='Never|Daily|Weekdays|Weekly|Monthly')
    await p.click('.tk-form button[type=submit]');await p.wait_for_timeout(300)
    t=await ev("state.todos.find(x=>x.title==='Email the JSA HR')")
    ok('form: stores due, time, remind, repeat',t and t['due']=='2026-12-02' and t['time']=='17:00' and t['remind']=='1h' and t['repeat']=='weekly' and t['remindAt']=='',t)
    ok('form: sheet closed',await ev("!document.querySelector('#layer .card')"))
    # custom
    await ev("taskSheet()");await p.fill('.tk-form [name=title]','Renew passport')
    await p.fill('.tk-form [name=due]','2026-12-10')
    await p.select_option('.tk-form [name=remind]','custom')
    ok('sheet: custom shows date and time fields',await ev("!document.querySelector('.tk-cust').hidden"))
    await p.fill('.tk-form [name=rdate]','2026-12-08');await p.fill('.tk-form [name=rtime]','18:30')
    await p.click('.tk-form button[type=submit]');await p.wait_for_timeout(300)
    t=await ev("state.todos.find(x=>x.title==='Renew passport')")
    ok('form: custom stores remindAt',t and t['remind']=='custom' and t['remindAt']=='2026-12-08T18:30' and t['time']=='',t)
    # no date: nothing stored
    await ev("taskSheet()");await p.fill('.tk-form [name=title]','Buy a gift');await p.click('.tk-form button[type=submit]');await p.wait_for_timeout(300)
    t=await ev("state.todos.find(x=>x.title==='Buy a gift')")
    ok('form: a task without a date has no reminder or repeat',t and t['due']=='' and t['remind']=='none' and t['repeat']=='none',t)
    # edit
    await ev("state.view='study';state.studyView='tasks';render()");await p.wait_for_timeout(400)
    await p.click('.tk-row:has-text("Buy a gift") .tk-m');await p.wait_for_timeout(200)
    ok('edit: sheet opens with the title',await ev("document.querySelector('.tk-form [name=title]').value")=='Buy a gift')
    await p.click('.tk-quick [data-v="0"]');await p.select_option('.tk-form [name=repeat]','daily')
    ok('edit: an existing task does not get a reminder by itself',await ev("document.querySelector('.tk-form [name=remind]').value")=='none')
    await p.select_option('.tk-form [name=remind]','15m');await p.fill('.tk-form [name=time]','08:00')
    await p.click('.tk-form button[type=submit]');await p.wait_for_timeout(300)
    t=await ev("state.todos.find(x=>x.title==='Buy a gift')")
    ok('edit: saved',t and t['due']=='2026-12-01' and t['time']=='08:00' and t['remind']=='15m' and t['repeat']=='daily',t)
    ok('edit: no duplicate task',await ev("state.todos.filter(x=>x.title==='Buy a gift').length")==1)
    ok('Study Tasks: the inline add row offers the sheet',await ev("!!document.querySelector('[data-x=tknew]')"))
    await p.click('[data-x=tknew]');await p.wait_for_timeout(200)
    ok('Study Tasks: the sheet opens from there',await ev("!!document.querySelector('.tk-form')"))
    await p.click('#layer [data-act=sheetclose]')
    await ev("qTaskSheet()");ok('Log sheet quick add uses the same form',await ev("!!document.querySelector('.tk-form [name=remind]')"))
    await p.click('#layer [data-act=sheetclose]')
    # ---------- list display
    await ev("[['Overdue one','2026-11-28','','none'],['Due later','2026-12-04','','none'],['Due tonight','2026-12-01','17:00','at']].forEach(([title,due,time,remind],i)=>setTodo({id:'l'+i,title,q:'q2',pri:'med',done:false,due,time,remind,remindAt:'',repeat:'none'}))")
    await ev("render()");await p.wait_for_timeout(300)
    rows=await ev("[...document.querySelectorAll('.st-todo .tk-row')].map(r=>[r.querySelector('b').textContent,(r.querySelector('.tk-due')||{}).textContent||'',!!(r.querySelector('.tk-due')||{classList:{contains:()=>false}}).classList.contains('over'),!!r.querySelector('.tk-bell')])")
    names=[r[0] for r in rows]
    ok('list: sorted by due, undated last',names.index('Overdue one')<names.index('Due tonight')<names.index('Email the JSA HR')<names.index('Due later')<names.index('Renew passport')<names.index('Buy a gift') or names.index('Buy a gift')<names.index('Due tonight'),names)
    d={r[0]:r for r in rows}
    ok('list: Tomorrow 5 PM with a bell',d['Email the JSA HR'][1]=='Tomorrow 5 PM' and d['Email the JSA HR'][3],d['Email the JSA HR'])
    ok('list: Today 5 PM, not overdue yet, with a bell',d['Due tonight'][1]=='Today 5 PM' and not d['Due tonight'][2] and d['Due tonight'][3],d['Due tonight'])
    ok('list: Fri 4 Dec, no bell when no reminder',d['Due later'][1]=='Fri 4 Dec' and not d['Due later'][3],d['Due later'])
    ok('list: overdue is red and shows the date',d['Overdue one'][1]=='Sat 28 Nov' and d['Overdue one'][2],d['Overdue one'])
    col=await ev("getComputedStyle(document.querySelector('.tk-row .tk-due.over')).color")
    ok('list: overdue colour is the red token',col!=await ev("getComputedStyle(document.querySelector('.tk-row .tk-due:not(.over)')).color"),col)
    ok('list: the repeat mark shows',await ev("!!document.querySelector('.tk-row .tk-rep')"))
    # ---------- published reminders
    await ev("state.todos.slice().forEach(x=>delTodo(x.id))")
    cases=[('at','17:00','2026-12-05T17:00'),('15m','17:00','2026-12-05T16:45'),('1h','17:00','2026-12-05T16:00'),('1d','17:00','2026-12-04T17:00'),
           ('at','','2026-12-05T09:00'),('1d','','2026-12-04T09:00'),('1h','00:30','2026-12-04T23:30'),('15m','','2026-12-05T08:45')]
    for i,(r,tm,_) in enumerate(cases):
        await ev("([i,r,tm])=>setTodo({id:'p'+i,title:'T'+i,q:'q2',pri:'med',done:false,due:'2026-12-05',time:tm,remind:r,remindAt:'',repeat:'none'})",[i,r,tm])
    await ev("setTodo({id:'pc',title:'Custom',q:'q2',pri:'med',done:false,due:'2026-12-05',time:'',remind:'custom',remindAt:'2026-12-03T07:15',repeat:'none'})")
    await ev("setTodo({id:'pn',title:'No reminder',q:'q2',pri:'med',done:false,due:'2026-12-05',time:'',remind:'none',remindAt:'',repeat:'none'})")
    await ev("setTodo({id:'pd',title:'Finished',q:'q2',pri:'med',done:true,due:'2026-12-05',time:'',remind:'at',remindAt:'',repeat:'none'})")
    await ev("setTodo({id:'pu',title:'Undated',q:'q2',pri:'med',done:false,due:'',remind:'at'})")
    tasks=await ev("remSchedule().tasks.filter(x=>!/^sunrev-/.test(x.id))")
    byid={x['id']:x for x in tasks}
    for i,(r,tm,fire) in enumerate(cases):
        ok(f'publish: remind {r} time {tm or "none"} fires {fire}',byid.get(f'p{i}',{}).get('fire')==fire,byid.get(f'p{i}'))
    ok('publish: custom fires at remindAt',byid.get('pc',{}).get('fire')=='2026-12-03T07:15',byid.get('pc'))
    ok('publish: only open tasks with a reminder and a date',sorted(byid)==sorted([f'p{i}' for i in range(len(cases))]+['pc']),sorted(byid))
    ok('publish: item shape {id,t,fire,repeat}',all({'id','t','fire','repeat'}<=set(x) for x in tasks) and byid['p0']['t']=='T0' and byid['p0']['repeat']=='none',byid['p0'])
    await ev("remLast='';remPublish()");await p.wait_for_timeout(300)
    doc=await ev("LD.get('meta','reminders')")
    ok('publish: the reminders document carries the tasks',doc and len([x for x in doc['s']['tasks'] if not x['id'].startswith('sunrev-')])==len(cases)+1 and any(x['fire']=='2026-12-04T09:00' for x in doc['s']['tasks']),doc and doc['s'].get('tasks'))
    # RemCore through the real schedule: fires once at the time
    n=await ev("RemCore.due(remSchedule(),{ymd:'2026-12-05',min:17*60,win:2},remDay).filter(x=>/^task:p0:/.test(x.key)).map(x=>x.key+'|'+x.title)")
    ok('publish: RemCore fires the app schedule',n==['task:p0:2026-12-05T17:00|Reminder: T0'],n)
    # a repeating open task past its time publishes the next occurrence
    await ev("state.todos.slice().forEach(x=>delTodo(x.id));setTodo({id:'rd',title:'Daily',q:'q2',pri:'med',done:false,due:'2026-11-28',time:'09:00',remind:'at',remindAt:'',repeat:'daily'})")
    rd=await ev("remSchedule().tasks.filter(x=>!/^sunrev-/.test(x.id))")
    ok('publish: an open repeating task rolls to the next occurrence',len(rd)==1 and rd[0]['fire']=='2026-12-02T09:00' and rd[0]['repeat']=='daily',rd)
    # ---------- repeat completion
    await ev("state.todos.slice().forEach(x=>delTodo(x.id))")
    reps=[('daily','2026-12-05','2026-12-06'),('weekdays','2026-12-04','2026-12-07'),('weekdays','2026-12-02','2026-12-03'),('weekly','2026-12-05','2026-12-12'),
          ('monthly','2027-01-31','2027-02-28'),('monthly','2026-12-15','2027-01-15'),('daily','2026-11-20','2026-12-01')]
    for i,(r,d0,d1) in enumerate(reps):
        await ev("([i,r,d])=>setTodo({id:'c'+i,title:'R'+i,q:'q2',pri:'med',done:false,due:d,time:'17:00',remind:'1h',remindAt:'',repeat:r,dom:+d.slice(8)})",[i,r,d0])
        await ev("i=>setTodo({...state.todos.find(x=>x.id==='c'+i),done:true})",i)
        res=await ev("i=>({done:state.todos.filter(x=>x.title==='R'+i&&x.done).length,open:state.todos.filter(x=>x.title==='R'+i&&!x.done).map(x=>[x.due,x.time,x.remind,x.repeat])})",i)
        ok(f'repeat {r} {d0} -> {d1}; done one kept as history',res['done']==1 and res['open']==[[d1,'17:00','1h',r]],res)
    # custom remindAt shifts with the occurrence
    await ev("setTodo({id:'cc',title:'Cust',q:'q2',pri:'med',done:false,due:'2026-12-05',time:'',remind:'custom',remindAt:'2026-12-03T07:15',repeat:'weekly'})");await p.wait_for_timeout(300)
    await ev("setTodo({...state.todos.find(x=>x.id==='cc'),done:true})");await p.wait_for_timeout(300)
    nx=await ev("state.todos.find(x=>x.title==='Cust'&&!x.done)")
    ok('repeat: a custom reminder moves with the due date',nx and nx['due']=='2026-12-12' and nx['remindAt']=='2026-12-10T07:15',nx)
    # undo the completion removes the new occurrence, no duplicates on toggle
    await ev("setTodo({...state.todos.find(x=>x.id==='cc'),done:false})");await p.wait_for_timeout(300)
    ok('repeat: un-completing removes the generated occurrence',await ev("state.todos.filter(x=>x.title==='Cust').length")==1,await ev("JSON.stringify(state.todos.filter(x=>x.title==='Cust'))"))
    # non-repeating task: no new one
    await ev("setTodo({id:'nr',title:'Once',q:'q2',pri:'med',done:false,due:'2026-12-05',repeat:'none'})");await p.wait_for_timeout(300)
    await ev("setTodo({...state.todos.find(x=>x.id==='nr'),done:true})")
    ok('no repeat: completing makes no new task',await ev("state.todos.filter(x=>x.title==='Once').length")==1)
    # via the UI button
    await ev("setTodo({id:'ui',title:'Via button',q:'q2',pri:'med',done:false,due:'2026-12-01',repeat:'daily'});state.view='study';state.studyView='tasks';render()");await p.wait_for_timeout(300)
    await p.click('.tk-row:has-text("Via button") [data-act=tododone]');await p.wait_for_timeout(300)
    ok('repeat: the done button advances to tomorrow',await ev("state.todos.filter(x=>x.title==='Via button'&&!x.done).map(x=>x.due)")==['2026-12-02'])
    # ---------- Needs you
    await ev("state.todos.slice().forEach(x=>delTodo(x.id));state.view='today';state.date=todayStr()")
    await ev("[['n1','Today task','2026-12-01','15:00'],['n2','Late A','2026-11-29',''],['n3','Late B','2026-11-27',''],['n4','Late C','2026-11-26',''],['n5','Tomorrow task','2026-12-02','']].forEach(([id,title,due,time])=>setTodo({id,title,q:'q2',pri:'med',done:false,due,time,remind:'at',remindAt:'',repeat:'none'}))")
    await ev("render()");await p.wait_for_timeout(400)
    ids=await ev("[...document.querySelectorAll('#needs [data-task]')].map(e=>e.dataset.task)")
    ok('Needs you: at most 3 tasks, no duplicates, overdue first',len(ids)==3 and len(set(ids))==3 and ids[0]=='n4' and 'n5' not in ids,ids)
    await ev("state.todos.slice().forEach(x=>{if(x.id!=='n1')delTodo(x.id)});render()");await p.wait_for_timeout(300)
    txt=await ev("(document.querySelector('#needs [data-task=n1]')||{}).textContent||''")
    ok('Needs you: a due-today task shows with its time',await ev("!!document.querySelector('#needs [data-task=n1]')") and 'due today 3 PM' in txt,txt)
    await ev("document.querySelector('#needs [data-task=n1] [data-act=tododone]').click()");await p.wait_for_timeout(300)
    ok('Needs you: Done removes it',await ev("!document.querySelector('#needs [data-task=n1]')"))
    # ---------- Wispr logger
    r=await ev("wlApplyOne({src:'w#1',kind:'todo',title:'Wispr task',due:'2026-12-03',time:'17:00',remind:'1h',repeat:'weekly'},'wa','2026-12-01')")
    t=await ev("state.todos.find(x=>x.title==='Wispr task')")
    ok('wispr: todo accepts time, remind and repeat',r.get('ok') and t and t['due']=='2026-12-03' and t['time']=='17:00' and t['remind']=='1h' and t['repeat']=='weekly',(r,t))
    r2=await ev("wlApplyOne({src:'w#2',kind:'todo',title:'Wispr plain',time:'17:00',remind:'at',repeat:'daily'},'wb','2026-12-01')")
    t=await ev("state.todos.find(x=>x.title==='Wispr plain')")
    ok('wispr: time, remind and repeat are ignored without a due date',t and not t.get('due') and t.get('remind') in (None,'none') and t.get('repeat') in (None,'none'),t)
    await ev("wlApplyOne({src:'w#3',kind:'todo',title:'Wispr bad',due:'2026-12-03',time:'25:99',remind:'whenever',repeat:'hourly'},'wc','2026-12-01')")
    t=await ev("state.todos.find(x=>x.title==='Wispr bad')")
    ok('wispr: invalid values are dropped',t and t['due']=='2026-12-03' and t['time']=='' and t['remind']=='none' and t['repeat']=='none',t)
    ok('no page errors',not p.errs,p.errs)
    await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
