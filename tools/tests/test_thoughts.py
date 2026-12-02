"""Thoughts notebook: tab, capture with kind guess and tags, draft, book paging, list filters, keep/pin, tasks, delete + Undo,
On this day, Revisit, voice clauses, Wispr notes, Hide, Sunday ideas box. Screenshots use test data only."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOT=os.path.join(os.path.dirname(_h.TOOLS),'screenshots')
ISO='2026-12-02T10:00:00+05:30'   # a Wednesday
async def fresh_at(b,w=390,h=844,touch=False,speech=True):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=touch)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    if not speech: await p.add_init_script("delete window.SpeechRecognition;delete window.webkitSpeechRecognition")
    if speech: await p.add_init_script("window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=()=>{this.onresult&&this.onresult({results:[[{transcript:'dictated words'}]]});this.onend&&this.onend()};this.stop=()=>{}}")
    await p.clock.install(time=ISO)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    return c,p
MK="""(a)=>{const id=uid()+Math.random().toString(36).slice(2,5);const x=parse(a.d);x.setHours(a.h||9,a.m||0,0,0);
 state.entries.push({id,type:'thought',date:a.d,text:a.text,kind:a.kind||'thought',tags:thTags(a.text),keep:!!a.keep,pin:!!a.pin,ts:x.getTime()});wSet('entries',id);return id}"""
async def mk(p,d,text,kind='thought',**kw):
    return await p.evaluate(MK,{'d':d,'text':text,'kind':kind,**kw})
async def go(p):
    await p.evaluate("state.view='thoughts';render()");await p.wait_for_timeout(350)
THS="state.entries.filter(e=>e.type==='thought')"
async def main():
    b=await _h.launch()
    # ---------- tab at both sizes ----------
    for w,h in((390,844),(1366,800)):
        c,p=await fresh_at(b,w,h);ev=p.evaluate
        r=await ev("""()=>{const bs=[...document.querySelectorAll('#tabs [role=tab]')];return {n:bs.length,labels:bs.map(x=>x.textContent.trim()).join('|'),
          small:bs.filter(x=>{const r=x.getBoundingClientRect();return r.width<44||r.height<44}).length,out:bs.filter(x=>{const r=x.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).length,svg:bs.every(x=>!!x.querySelector('svg'))}}""")
        ok(f'{w}: six tabs, Thoughts last with an icon, all 44 px or more and on screen',r['n']==6 and r['labels'].endswith('Career|Thoughts') and r['small']==0 and r['out']==0 and r['svg'],r)
        await p.click('#tabs [data-v=thoughts]');await p.wait_for_timeout(400)
        ok(f'{w}: Thoughts opens, title and capture shown',await ev("document.querySelector('#ttl').textContent")=='Thoughts' and await ev("document.querySelector('.th label.th-ask').textContent")=='What’s on your mind?')
        foc=await ev("document.activeElement&&document.activeElement.id")
        ok(f'{w}: textarea autofocus on laptop only',(foc=='th-text')==(w>=860),foc)
        ok(f'{w}: no sideways scroll',await ev("document.documentElement.scrollWidth<=innerWidth"))
        ok(f'{w}: every control is 44 px',await ev("[...document.querySelectorAll('#app button,#app input,#app a')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.height&&(r.height<43.5||r.width<43.5)}).length")==0,
           await ev("[...document.querySelectorAll('#app button,#app input,#app a')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.height&&(r.height<43.5||r.width<43.5)}).map(x=>x.outerHTML.slice(0,80))"))
        ok(f'{w}: no page errors',not p.errs,p.errs[:3])
        await c.close()
    # ---------- capture, guess, tags, draft ----------
    c,p=await fresh_at(b);ev=p.evaluate
    await go(p)
    await p.fill('#th-text','What if I started a podcast on legal news? #media #ideas')
    ok('kind guess: "what if" selects Idea',await ev("document.querySelector('[data-th=kind][aria-pressed=true]').dataset.v")=='idea')
    await p.fill('#th-text','Should I take the moot slot?')
    ok('kind guess: "?" selects Question',await ev("document.querySelector('[data-th=kind][aria-pressed=true]').dataset.v")=='question')
    for txt,k in(('Grateful the viva went well','win'),('I am worried about the exam','worry'),('I will finish the outline tonight','plan'),('Just a quiet evening','thought')):
        await p.fill('#th-text',txt)
        ok(f'kind guess: {k}',await ev("document.querySelector('[data-th=kind][aria-pressed=true]').dataset.v")==k)
    await p.fill('#th-text','Unfinished draft about moots')
    await p.reload();await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    await go(p)
    ok('draft survives a reload',await ev("document.getElementById('th-text').value")=='Unfinished draft about moots')
    await p.fill('#th-text','What if I started a podcast on legal news? #Media #ideas')
    await p.click('[data-th=save]');await p.wait_for_timeout(400)
    e=await ev("("+THS+")[0]")
    ok('save: entry stored with guessed kind, tags, date, ts, keep/pin false',e and e['kind']=='idea' and e['tags']==['media','ideas'] and e['date']=='2026-12-02' and e['ts']>0 and e['keep']is False and e['pin']is False and e['type']=='thought',e)
    ok('save: draft cleared, entry on today\'s page, toast',await ev("document.getElementById('th-text').value")=='' and await ev("document.querySelector('.th-page.cur').textContent.includes('podcast on legal news')") and 'Undo' in await ev("document.querySelector('#toast').innerText"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok('save: Undo removes it',await ev("("+THS+").length")==0)
    # manual kind wins, Cmd/Ctrl+Enter saves, mic fills
    await p.fill('#th-text','Quiet thought about the week');await p.click('[data-th=kind][data-v=win]')
    await p.fill('#th-text','Now with a ? mark');await p.press('#th-text','Control+Enter');await p.wait_for_timeout(400)
    ok('Ctrl+Enter saves and a chosen kind is kept over the guess',await ev("("+THS+").map(e=>e.kind).join()")=='win')
    await p.click('[data-th=mic]');await p.wait_for_timeout(200)
    ok('mic dictation fills the box; hint mentions Wispr',await ev("document.getElementById('th-text').value")=='dictated words' and 'Mac: Wispr shortcut · iPhone: Wispr keyboard' in await ev("document.querySelector('.th-cap').innerText"))
    await c.close()
    c,p=await fresh_at(b,speech=False);await go(p)
    ok('mic hidden when speech is not supported',await p.evaluate("!document.querySelector('[data-th=mic]')"))
    ok('empty book: "Nothing written today yet."',await p.evaluate("document.querySelector('.th-page.cur').textContent.includes('Nothing written today yet.')"))
    await c.close()
    # ---------- book paging, list, keep, pin ----------
    c,p=await fresh_at(b,390,844,touch=True);ev=p.evaluate
    T='2026-12-02'
    await mk(p,T,'Today idea about flashcards #study','idea');await mk(p,'2026-12-01','Yesterday worry about the interview','worry');await mk(p,'2026-11-30','Monday thought on the moot','thought',keep=True)
    await go(p)
    pg=lambda:ev("document.querySelector('.th-page.cur h3').textContent")
    ok('book: today page has a long date heading',await pg()=='Wednesday, 2 December')
    ok('book: next is disabled on today',await ev("document.querySelector('[data-th=next]').disabled"))
    await p.click('[data-th=prev]');await p.wait_for_timeout(250)
    ok('book: ‹ shows yesterday with its entry, kind emoji, time and tags',await pg()=='Tuesday, 1 December' and await ev("document.querySelector('.th-page.cur').textContent.includes('Yesterday worry')") and await ev("!!document.querySelector('.th-page.cur .th-e .k')"))
    await p.keyboard.press('ArrowLeft');await p.wait_for_timeout(250)
    ok('book: ← key goes back a day',await pg()=='Monday, 30 November')
    await p.keyboard.press('ArrowRight');await p.wait_for_timeout(250)
    ok('book: → key goes forward a day',await pg()=='Tuesday, 1 December')
    await ev("""()=>{const el=document.querySelector('.th-spread'),mk=(x,y)=>new Touch({identifier:1,target:el,clientX:x,clientY:y});
      el.dispatchEvent(new TouchEvent('touchstart',{touches:[mk(100,400)],bubbles:true}));el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[mk(300,405)],bubbles:true}))}""")
    await p.wait_for_timeout(250)
    ok('book: swipe right turns back a day',await pg()=='Monday, 30 November')
    await ev("""()=>{const el=document.querySelector('.th-spread'),mk=(x,y)=>new Touch({identifier:1,target:el,clientX:x,clientY:y});
      el.dispatchEvent(new TouchEvent('touchstart',{touches:[mk(300,400)],bubbles:true}));el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[mk(100,405)],bubbles:true}))}""")
    await p.wait_for_timeout(250)
    ok('book: swipe left turns forward a day',await pg()=='Tuesday, 1 December')
    await p.fill('[data-th=jump]','2026-11-30');await p.dispatch_event('[data-th=jump]','change');await p.wait_for_timeout(250)
    ok('book: date jump',await pg()=='Monday, 30 November')
    await p.click('[data-th=today]');await p.wait_for_timeout(250)
    ok('book: Today button returns',await pg()=='Wednesday, 2 December')
    await p.fill('[data-th=jump]','2026-11-20');await p.dispatch_event('[data-th=jump]','change');await p.wait_for_timeout(250)
    ok('book: an empty past page says so',await ev("document.querySelector('.th-page.cur').textContent.includes('Nothing written on this day.')"))
    await p.click('[data-th=today]');await p.wait_for_timeout(250)
    # keep and pin
    await p.click('.th-page.cur [data-th=keep]');await p.wait_for_timeout(300)
    await p.click('.th-page.cur [data-th=pin]');await p.wait_for_timeout(300)
    e=await ev("("+THS+").find(x=>x.text.startsWith('Today idea'))")
    ok('keep and pin toggle on the entry',e['keep'] is True and e['pin'] is True,e)
    ok('Pinned card shows it',await ev("document.querySelector('[data-th=pinned]').textContent.includes('Today idea')"))
    for i in range(3): await mk(p,'2026-11-2%d'%(i+1),'extra pin %d'%i,'thought',pin=True)
    await ev("render()");await p.wait_for_timeout(300)
    ok('Pinned shows at most 3',await ev("document.querySelectorAll('[data-th=pinned] .th-slip').length")==3)
    await ev("state.entries.filter(e=>e.type==='thought'&&e.text.startsWith('extra pin')).forEach(e=>{state.entries=state.entries.filter(x=>x!==e)});render()")
    # list view, filters, search
    await p.click('[data-act=thview][data-v=list]');await p.wait_for_timeout(300)
    ok('list: all entries newest first',await ev("[...document.querySelectorAll('.th-list .th-tx')].map(x=>x.textContent.slice(0,5)).join('|')")=='Today|Yeste|Monda')
    await p.click('[data-th=fkind][data-v=worry]');await p.wait_for_timeout(250)
    ok('list: kind filter',await ev("document.querySelectorAll('.th-list .th-e').length")==1 and await ev("document.querySelector('.th-list').textContent.includes('Yesterday worry')"))
    await p.click('[data-th=fkeep]');await p.wait_for_timeout(250)
    ok('list: kind + Kept narrows to nothing',await ev("document.querySelectorAll('.th-list .th-e').length")==0)
    await p.click('[data-th=fkind][data-v=""]');await p.click('[data-th=fkeep]');await p.wait_for_timeout(250)
    ok('list: ⭐ Kept filter',await ev("[...document.querySelectorAll('.th-list .th-e')].length")==2)
    await p.click('[data-th=fkind][data-v=""]');await p.click('[data-th=fpin]');await p.wait_for_timeout(250)
    ok('list: 📌 Pinned filter',await ev("document.querySelectorAll('.th-list .th-e').length")==1)
    await p.click('[data-th=fkind][data-v=""]');await p.click('[data-th=ftag][data-v=study]');await p.wait_for_timeout(250)
    ok('list: tag filter',await ev("document.querySelectorAll('.th-list .th-e').length")==1 and await ev("document.querySelector('.th-list').textContent.includes('flashcards')"))
    await p.click('[data-th=fkind][data-v=""]');await p.fill('[data-th=q]','interview');await p.wait_for_timeout(300)
    ok('list: search finds text',await ev("document.querySelectorAll('.th-list .th-e').length")==1)
    await p.fill('[data-th=q]','#study');await p.wait_for_timeout(300)
    ok('list: search finds tags',await ev("document.querySelectorAll('.th-list .th-e').length")==1)
    await p.fill('[data-th=q]','zzzz');await p.wait_for_timeout(300)
    ok('list: no match message',await ev("document.querySelector('.th-list').textContent.includes('Nothing matches.')"))
    await p.fill('[data-th=q]','');await p.wait_for_timeout(300)
    await p.click('[data-act=thview][data-v=book]');await p.wait_for_timeout(300)
    # more menu: change kind, edit, task, delete
    await p.click('.th-page.cur [data-th=more]');await p.wait_for_timeout(250)
    ok('⋯ menu has Edit, Make it a task, Change kind, Delete',await ev("['Edit','Make it a task','Change kind','Delete'].every(t=>document.querySelector('#layer').innerText.includes(t))"))
    await p.click('#layer [data-th=kinds]');await p.click('#layer [data-th=setkind][data-v=plan]');await p.wait_for_timeout(300)
    ok('change kind',await ev("("+THS+").find(x=>x.text.startsWith('Today idea')).kind")=='plan')
    await p.click('.th-page.cur [data-th=more]');await p.click('#layer [data-th=edit]');await p.fill('#th-edit','Today idea about flashcards and decks #study #cards');await p.click('#layer [data-th=editsave]');await p.wait_for_timeout(300)
    e=await ev("("+THS+").find(x=>x.text.startsWith('Today idea'))")
    ok('edit updates text and tags',e['text'].endswith('#cards') and e['tags']==['study','cards'],e)
    await p.click('.th-page.cur [data-th=more]');await p.click('#layer [data-th=task]');await p.wait_for_timeout(300)
    ok('Make it a task opens the task sheet prefilled',await ev("document.querySelector('form.tk-form input[name=title]').value")=='Today idea about flashcards and decks')
    await p.click('form.tk-form button[type=submit]');await p.wait_for_timeout(400)
    tid=await ev("(state.todos.find(t=>t.title.startsWith('Today idea about flashcards'))||{}).id")
    e=await ev("("+THS+").find(x=>x.text.startsWith('Today idea'))")
    ok('task created with the text and linked by taskId',bool(tid) and e.get('taskId')==tid,(tid,e))
    ok('entry shows "Made into a task"',await ev("document.querySelector('.th-page.cur').textContent.includes('Made into a task')"))
    # cancel must not link a later task
    await p.click('.th-page.cur [data-th=more]');await p.click('#layer [data-th=task]');await p.wait_for_timeout(200);await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(200)
    await ev("setTodo({id:'zz1',title:'Unrelated',pri:'med',q:'q2',done:false})")
    ok('cancelled task sheet links nothing',await ev("("+THS+").every(x=>x.taskId!=='zz1')"))
    # delete + undo
    n=await ev("("+THS+").length")
    await p.click('.th-page.cur [data-th=more]');await p.click('#layer [data-th=del]');await p.wait_for_timeout(300)
    ok('delete removes it and offers Undo',await ev("("+THS+").length")==n-1 and 'Undo' in await ev("document.querySelector('#toast').innerText"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(400)
    ok('Undo brings it back with its fields',await ev("("+THS+").length")==n and await ev("("+THS+").some(x=>x.text.startsWith('Today idea')&&x.keep===true&&x.taskId)"))
    ok('no page errors',not p.errs,p.errs[:3])
    await c.close()
    # ---------- On this day, Revisit, Today line ----------
    c,p=await fresh_at(b);ev=p.evaluate
    await mk(p,'2026-11-25','A week ago idea: tiny flashcard app','idea');await mk(p,'2026-11-03','Nothing special that day','thought');await mk(p,'2026-11-10','Old idea: legal news podcast','idea')
    await mk(p,'2025-12-02','A year ago I wanted a notebook','thought');await mk(p,'2026-11-04','Not a match date')
    await go(p)
    otd=await ev("document.querySelector('[data-th=otd]')&&document.querySelector('[data-th=otd]').textContent")
    ok('On this day: 7 days and 1 year ago shown, other dates not',otd and 'A week ago idea' in otd and 'A year ago I wanted' in otd and 'Nothing special' not in otd,otd)
    ok('Revisit card: an older idea with both buttons',await ev("!!document.querySelector('[data-th=revisit]')") and await ev("['Make it a task','Done with it'].every(t=>document.querySelector('[data-th=revisit]').innerText.includes(t))"))
    rid=await ev("document.querySelector('[data-th=revisit]').dataset.id")
    await ev("state.view='today';render()");await p.wait_for_timeout(300)
    line=await ev("(document.querySelector('[data-td=revisit]')||{}).textContent||''")
    ok('Today: one quiet "💡 Revisit:" line inside More',line.startswith('💡 Revisit:') and await ev("!!document.querySelector('.td-more [data-td=revisit]')") and await ev("document.querySelectorAll('[data-td=revisit]').length")==1,line)
    await go(p)
    await p.click('[data-th=rvdone]');await p.wait_for_timeout(300)
    ok('Done with it marks reviewed and hides the card for the day',await ev("("+THS+").find(x=>x.id==='"+rid+"').reviewed")is True and await ev("!document.querySelector('[data-th=revisit]')"))
    await ev("state.view='today';render()");await p.wait_for_timeout(300)
    ok('Today line gone once handled',await ev("!document.querySelector('[data-td=revisit]')"))
    await c.close()
    c,p=await fresh_at(b);ev=p.evaluate
    await go(p)
    ok('nothing to remember: no remember block',await ev("!document.querySelector('.th-rem')"))
    await mk(p,'2026-11-25','Idea to revisit','idea');await go(p)
    await p.click('[data-th=rvtask]');await p.wait_for_timeout(300)
    await p.click('form.tk-form button[type=submit]');await p.wait_for_timeout(400)
    ok('Revisit → Make it a task links the idea and retires the card',await ev("("+THS+")[0].taskId")and await ev("!document.querySelector('[data-th=revisit]')"))
    await c.close()
    # ---------- voice box ----------
    c,p=await fresh_at(b);ev=p.evaluate
    await p.click('#vmic');await p.fill('#vx-text','idea: start a podcast, and talk about SEBI. then more');await p.click('[data-x=vsend]');await p.wait_for_timeout(1500)
    e=await ev("("+THS+")")
    ok('voice: "idea: ..." saves one Idea thought (the whole clause)',len(e)==1 and e[0]['kind']=='idea' and e[0]['text'].startswith('Start a podcast, and talk about SEBI') ,e)
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(500)
    ok('voice: Undo all removes the thought',await ev("("+THS+").length")==0)
    for say,k in(('plan: finish the outline','plan'),('question: should I join the moot team?','question'),('worry: the viva','worry'),('thought: quiet day','thought'),('note to self buy a diary','thought'),('grateful for good sleep','win')):
        n0=await ev(THS+".length")
        await p.click('#vmic');await p.fill('#vx-text',say);await p.click('[data-x=vsend]');await p.wait_for_timeout(1300)
        e=await ev("("+THS+").sort((a,b)=>b.ts-a.ts)")
        ok(f'voice: "{say}" → {k}',len(e)==n0+1 and e[0]['kind']==k,e[:1])
    await p.click('#vmic');await p.fill('#vx-text','water 250. idea: a. b. c');await p.click('[data-x=vsend]');await p.wait_for_timeout(1300)
    ok('voice: a thought keeps its following sentences; other clauses still log',await ev("("+THS+").sort((a,b)=>b.ts-a.ts)[0].text")=='A. b. c' and await ev("totals(todayStr()).water")>=250)
    await c.close()
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("()=>{state.det.needs=true;state.det.wispr=true;render()}")
    await p.click('#vmic');await p.fill('#vx-text','blorp the zang');await p.click('[data-x=vsend]');await p.wait_for_timeout(1200)
    ok('Didn’t catch: offers Save as thought',await ev("document.body.innerText.includes('Save as thought')"))
    await p.click('button[data-x=wopt]:has-text("Save as thought")');await p.wait_for_timeout(600)
    e=await ev("("+THS+")")
    ok('Save as thought stores it',len(e)==1 and e[0]['text']=='Blorp the zang' and e[0]['kind']=='thought',e)
    await c.close()
    # ---------- Wispr note → thought exactly once ----------
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("""(()=>{const T=todayStr();LD.write('proposals',T+'-1400',{date:T,auto:true,run:'14:00',at:Date.now(),items:[{src:'n77#0',kind:'note',text:'Felt strong in the gym #body',date:T,auto:true},{src:'n77#1',kind:'thought',text:'What if I wrote a book',tkind:'idea',date:T,auto:true}]})})()""")
    await p.wait_for_timeout(2500)
    r=await ev("({th:"+THS+".map(e=>e.kind+':'+e.text).sort(),note:day(todayStr()).note})")
    ok('Wispr note: day note kept AND saved as one thought',r['note']=='Felt strong in the gym #body' and 'thought:Felt strong in the gym #body' in r['th'],r)
    ok('Wispr thought item saved with its kind',any(x.startswith('idea:What if I wrote a book') for x in r['th']) and len(r['th'])==2,r)
    await ev("wlRun();render()");await p.wait_for_timeout(1500)
    ok('Wispr: not duplicated on a later run',await ev(THS+".length")==2 and await ev("day(todayStr()).note")=='Felt strong in the gym #body')
    await ev("wlUndo(Object.keys(wlReg()))");await p.wait_for_timeout(400)
    ok('Wispr: Undo removes the thoughts too',await ev(THS+".length")==0)
    await c.close()
    # ---------- Hide ----------
    c,p=await fresh_at(b);ev=p.evaluate
    await mk(p,'2026-12-02','Secret idea','idea');await go(p)
    ok('text is clear by default',await ev("getComputedStyle(document.querySelector('.th-tx')).filter")=='none')
    await p.click('[data-th=hide]');await p.wait_for_timeout(300)
    ok('Hide blurs entry text',(await ev("getComputedStyle(document.querySelector('.th-tx')).filter")).startswith('blur'))
    await p.reload();await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700);await go(p)
    ok('Hide is remembered on this device',(await ev("getComputedStyle(document.querySelector('.th-tx')).filter")).startswith('blur'))
    await p.click('[data-th=hide]');await p.wait_for_timeout(300)
    ok('tapping again shows the text',await ev("getComputedStyle(document.querySelector('.th-tx')).filter")=='none')
    await c.close()
    # ---------- Sunday edition ideas box ----------
    c,p=await fresh_at(b);ev=p.evaluate
    PAPER={'date':'2026-12-02','at':1795100000000,'lead':0,'quote':{'text':'q','by':'b'},'markets':[],'calendar':[],
      'news':[{'sec':'AI','head':'New model','gist':'g','src':'V','url':'https://example.com/d','when':'1 Dec'}],
      'weekly':{'range':'23–29 Nov','review':[{'sec':'AI','head':'Week head','why':'w','src':'M','url':'https://example.com/w','when':'25 Nov'}],'ahead':[],'markets':[]}}
    await ev("(s)=>LD.write('meta','paper-'+todayStr(),JSON.parse(s))",json.dumps(PAPER));await p.wait_for_timeout(300)
    await mk(p,'2026-12-01','Idea one for the week','idea');await mk(p,'2026-11-30','Plan two for Monday','plan');await mk(p,'2026-11-30','Just a thought, not listed','thought');await mk(p,'2026-11-10','Too old idea','idea')
    for i in range(5): await mk(p,'2026-12-0%d'%(1 if i<3 else 2),'Extra idea %d'%i,'idea',h=10+i)
    await ev("state.view='today';render()");await p.wait_for_timeout(300)
    await p.click('[data-pp=card] [data-pp=open]');await p.wait_for_timeout(300)
    box=await ev("(document.querySelector('#paper [data-pp=ideas]')||{}).innerText||''")
    ok('Sunday paper: "Your ideas this week" lists at most 5 Ideas/Plans from the last 7 days',box.startswith('Your ideas this week') and box.count('idea')+box.count('Plan')>=5 and 'Too old idea' not in box and 'not listed' not in box and len(await ev("[...document.querySelectorAll('#paper [data-pp=ideas] .pp-row')]"))==5,box)
    await p.keyboard.press('Escape')
    await ev("state.entries=state.entries.filter(e=>e.type!=='thought')");await ev("render()")
    await p.click('[data-pp=card] [data-pp=open]');await p.wait_for_timeout(300)
    ok('Sunday paper: no box when there are no ideas',await ev("!document.querySelector('#paper [data-pp=ideas]')"))
    await p.keyboard.press('Escape')
    await c.close()
    # ---------- screenshots (test data only) ----------
    SEED="""(()=>{const t=todayStr(),T=(d,h,m)=>{const x=parse(d);x.setHours(h,m,0,0);return x.getTime()};
      const mk=(d,txt,kind,ts,x)=>{const id=uid()+Math.random().toString(36).slice(2,5);state.entries.push({id,type:'thought',date:d,text:txt,kind,tags:thTags(txt),keep:false,pin:false,ts,...x});wSet('entries',id)};
      mk(t,'What if I wrote a short weekly note on one SEBI circular? Might help the CFA reading too. #writing #career','idea',T(t,8,12),{keep:true});
      mk(t,'Should I take the moot court slot or protect the CFA hours?','question',T(t,11,40));
      mk(t,'Lunch walk cleared my head. Grateful the viva went well.','win',T(t,14,5));
      mk(t,'I will finish the securities outline before Friday #study','plan',T(t,17,30),{pin:true});
      const y=addDays(t,-1);mk(y,'A little anxious about the interview. Prepare three stories.','worry',T(y,21,10));mk(y,'Reading Fali Nariman at night is calming.','thought',T(y,22,2));
      mk(addDays(t,-7),'A tiny app that turns my case notes into flashcards #idea','idea',T(addDays(t,-7),10,0));mk(addDays(t,-20),'Start a podcast on small-cap legal news','idea',T(addDays(t,-20),9,30))})()"""
    for w,h in((390,844),(1366,900)):
        for mode in('day','night'):
            c,p=await fresh_at(b,w,h);ev=p.evaluate
            await ev("m=>localStorage.setItem('pp-mode',m)",mode);await ev(SEED);await go(p)
            await p.screenshot(path=os.path.join(SHOT,f'thoughts-book-{w}-{mode}.png'),full_page=True)
            await ev("state.th.view='list';render()");await p.wait_for_timeout(300)
            await p.screenshot(path=os.path.join(SHOT,f'thoughts-list-{w}-{mode}.png'),full_page=True)
            ok(f'{w} {mode}: no sideways scroll in book and list',await ev("document.documentElement.scrollWidth<=innerWidth"))
            await c.close()
    await b.close();await _h.close()
asyncio.run(main())
finish()
