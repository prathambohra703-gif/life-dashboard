"""Ask a doubt: links to his Claude doubts chats, kept in private config by course name; a row on every Study tab, a bar on every note."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *

LINK='https://claude.ai/code/session_TEST1'
LINK2='https://claude.ai/code/session_TEST2'
LINK3='https://claude.ai/code/session_TEST3'
NOTE='Needs my Mac on with Claude open.'
NONE='No doubts chat for this course yet'
WANT=lambda u:['A',u,'_blank','noopener noreferrer','Ask a doubt']
BAD=['http://claude.ai/code/session_TEST1','https://example.com/code/session_TEST1','https://claude.ai.evil.com/code/session_TEST1','javascript:alert(1)','https://user:pass@claude.ai/code/session_TEST1','https://evil.com\\@claude.ai.evil.com/x','   ']
CFA='CFA|NOTES/BOOK 1/BOOK 1 - Reading 2.md'
L2='LL II|Lectures/2027-02-03 Sample strikes lecture.md'
L1='Labour Law I|Modules/1 Sample unions module.md'
UNS='Moot Society|Modules/1 Sample mooting module.md'
SEED="""(()=>{saveCfg({sem:{name:'Sample Sem',courses:[{id:'ll2',name:'Labour Law II',short:'LL II'},{id:'sb',name:'Sample Course B',short:'SCB'}],items:[],miles:[]}});applySemester();
const w=(course,p,kind)=>LD.write('notes',course+'|'+p,{course,path:p,title:p.split('/').pop().slice(0,-3),kind,md:'Sample text.',updatedAt:1});
w('CFA','NOTES/BOOK 1/BOOK 1 - Reading 2.md','cfa');
w('LL II','Lectures/2027-02-03 Sample strikes lecture.md','lecture');
w('Labour Law I','Modules/1 Sample unions module.md','module');
w('Moot Society','Modules/1 Sample mooting module.md','module');render()})()"""

async def ready(p):
    await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'&&typeof doubtChatsSheet==='function'");await p.wait_for_timeout(800)
async def fresh_at(b,w,h,seed=True,ua=None,touch=None):
    c=await b.new_context(user_agent=ua,viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=(w<500),permissions=['clipboard-read','clipboard-write'])
    await c.route('https://claude.ai/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<p>chat</p>'))
    if touch is not None: await c.add_init_script("Object.defineProperty(Navigator.prototype,'maxTouchPoints',{get:()=>%d})"%touch)
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time='2027-02-10T10:00:00+05:30')
    await p.goto(BASE);await ready(p)
    if seed: await p.evaluate(SEED);await p.wait_for_timeout(400)
    return c,p
async def reload(p):
    await p.wait_for_timeout(1200);await p.reload();await ready(p)

async def study(p,v='plan'):
    await p.evaluate("v=>{closeSheet();state.view='study';state.studyView=v;state.nOpen=null;render()}",v);await p.wait_for_timeout(250)
async def note(p,key):
    await p.evaluate("k=>{closeSheet();state.view='study';state.studyView='notes';state.nOpen=k;render();window.scrollTo(0,0)}",key);await p.wait_for_timeout(300)
heading=lambda p:p.evaluate("((document.querySelector('#layer h2')||{}).firstChild||{}).textContent||''")
chats=lambda p:p.evaluate("C().doubtChats===undefined?null:C().doubtChats")
toasted=lambda p:p.evaluate("document.getElementById('toast').textContent")
ASK="(()=>{const a=[...document.querySelectorAll('#app [data-doubt] [data-doubt-ask]')];if(a.length!==1)return ['count',a.length];const e=a[0];return [e.tagName,e.getAttribute('href'),e.getAttribute('target'),e.getAttribute('rel'),e.textContent]})()"
PICKS="[...document.querySelectorAll('#layer [data-dbt-pick] a.dbt-pick')].map(a=>[a.querySelector('b').textContent,a.querySelector('span').textContent,a.getAttribute('href'),a.getAttribute('target'),a.getAttribute('rel')])"
USES="[...document.querySelectorAll('#layer [data-act=dbtuse]')].map(b=>b.textContent)"
CHOICES="[...document.querySelectorAll('#layer input[name=course]')].map(i=>i.value)"
TICKED="[...document.querySelectorAll('#layer input[name=course]:checked')].map(i=>i.value)"
ITEMS="[...document.querySelectorAll('#layer .dbt-item')].map(e=>[e.querySelector('b').textContent,e.querySelector('span').textContent])"
# every control of the feature is at least 44 px and neither the page nor the sheet scrolls sideways
FIT="""s=>{const c=document.querySelector('#layer .card');return {over:document.documentElement.scrollWidth>window.innerWidth||(!!c&&c.scrollWidth>c.clientWidth+1),
n:document.querySelectorAll(s).length,small:[...document.querySelectorAll(s)].map(e=>[e.textContent||e.name,e.offsetWidth,e.offsetHeight]).filter(x=>x[1]<44||x[2]<44)}}"""
BAR='#app [data-doubt] .btn'
SHEET='#layer .btn,#layer input[type=text],#layer input[type=url],#layer .dbt-ck'
async def fit(p,label,sel=BAR):
    r=await p.evaluate(FIT,sel)
    ok('fit: '+label,r['n'] and not r['over'] and not r['small'],r)
async def submit(p,name=None,url=None,tick=()):
    if name is not None: await p.fill('#layer input[name=name]',name)
    if url is not None: await p.fill('#layer input[name=url]',url)
    for c in tick: await p.check('#layer input[name=course][value="%s"]'%c)
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
async def settings_list(p):
    await p.evaluate("closeSheet();settingsSheet()");await p.wait_for_timeout(200)
    await p.click('#layer button:has-text("Doubts chats")');await p.wait_for_timeout(250)
async def opens(p,sel,url):
    async with p.expect_popup() as pop:
        await p.click(sel)
    tab=await pop.value;await tab.wait_for_load_state()
    good=tab.url==url and p.url.startswith(BASE);await tab.close();await p.wait_for_timeout(200)
    return good

async def run(b,w,h):
    c,p=await fresh_at(b,w,h);ev=p.evaluate;t=str(w)+' '
    # no chats at all
    await study(p)
    a=await ev(ASK)
    ok(t+'no chat: a button, not an anchor',a[0]=='BUTTON' and a[4]=='Ask a doubt',a)
    ok(t+'the line under it is exact',await ev("document.querySelector('#app [data-doubt] .dbt-note').textContent")==NOTE)
    for v in ['plan','exams','cfa','tasks','revise','notes']:
        await study(p,v)
        ok(t+'one slim row right under the sub-nav: '+v,await ev("(()=>{const d=document.querySelectorAll('#app [data-doubt]');return d.length===1&&!!d[0].previousElementSibling.querySelector('[data-act=studyview]')&&!d[0].closest('.card')&&!d[0].querySelector('[data-act=dbtcopy]')&&d[0].offsetHeight<=80})()"),await ev("(document.querySelector('#app [data-doubt]')||{}).offsetHeight"))
        await fit(p,t+'Study row '+v)
    await study(p)
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    ok(t+'Study, no chat: opens the editor',await heading(p)=='Add a chat')
    await fit(p,t+'editor',SHEET)
    names=await ev(CHOICES)
    ok(t+'editor lists CFA, current courses and unsorted note courses, no duplicates',names[0]=='CFA' and all(x in names for x in ['Labour Law II','Sample Course B','Moot Society']) and len(names)==len(set(names)),names)
    ok(t+'editor says courses can come later',await ev("/You can add courses later\\./.test(document.querySelector('#layer form').textContent)"))
    await submit(p,'  ',LINK)
    ok(t+'name is required',bool(await ev("document.querySelector('#dbt-err').textContent")) and await chats(p) is None)
    for bad in BAD:
        await submit(p,'CFA doubts',bad)
        ok(t+'rejected, nothing saved: '+bad,bool(await ev("document.querySelector('#dbt-err').textContent")) and await chats(p) is None and await heading(p)=='Add a chat')
    await submit(p,'  CFA doubts ','  claude.ai/code/session_TEST1  ',['CFA'])
    d=await chats(p);one=list(d.values())[0]
    ok(t+'good link: trimmed, https added, saved with courses and order',len(d)==1 and one=={'name':'CFA doubts','url':LINK,'courses':['CFA'],'n':1},d)
    ok(t+'saved: sheet closed, toast',await heading(p)=='' and await toasted(p)=='Chat saved')
    ok(t+'Study, one chat: direct anchor',await ev(ASK)==WANT(LINK),await ev(ASK))
    ok(t+'tapping opens the link in a new tab',await opens(p,'#app [data-doubt-ask]',LINK))
    await reload(p)
    ok(t+'the chat survives a reload',await chats(p)==d,await chats(p))
    cid=list(d)[0]
    flat=await ev("""new Promise(res=>{const r=indexedDB.open('life-dashboard');r.onsuccess=()=>{const g=r.result.transaction('recs').objectStore('recs').get('config\\tmain');g.onsuccess=()=>res(Object.fromEntries(Object.entries(g.result.flat).filter(([k])=>/doubt/i.test(k))))}})""")
    ok(t+'stored flat, one key per chat',list(flat)==['doubtChats\t'+cid],flat)
    if w==390: print('FLAT RECORD: '+json.dumps(flat))

    # second chat with no courses, added from Settings
    await settings_list(p)
    ok(t+'Settings opens the list',await heading(p)=='Doubts chats' and await ev(ITEMS)==[['CFA doubts','CFA']],await ev(ITEMS))
    await p.click('#layer button:has-text("Add a chat")');await p.wait_for_timeout(250)
    await submit(p,'Law doubts',LINK2)
    ok(t+'back to the list, fresh after the save',await heading(p)=='Doubts chats' and await ev(ITEMS)==[['CFA doubts','CFA'],['Law doubts','No courses yet']],await ev(ITEMS))
    await fit(p,t+'list','#layer .btn')
    await ev("closeSheet()");await study(p)
    ok(t+'Study, two chats: a button',(await ev(ASK))[0]=='BUTTON')
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    picks=await ev(PICKS)
    ok(t+'picker: both, with courses, safe anchors',await heading(p)=='Which doubts chat?' and picks==[['CFA doubts','CFA',LINK,'_blank','noopener noreferrer'],['Law doubts','No courses yet',LINK2,'_blank','noopener noreferrer']],picks)
    await fit(p,t+'picker','#layer .btn')
    ok(t+'picker: a pick opens that chat',await opens(p,'#layer [data-dbt-pick] a:has-text("Law doubts")',LINK2))
    ok(t+'picker closes after the pick',await ev("!document.querySelector('#layer .card')"))

    # notes
    await note(p,CFA)
    ok(t+'CFA note: only the covering chat, direct',await ev(ASK)==WANT(LINK),await ev(ASK))
    ok(t+'note: bar directly under the title, no second Study row',await ev("(()=>{const d=document.querySelectorAll('#app [data-doubt]');return d.length===1&&d[0].previousElementSibling.tagName==='H2'&&d[0].nextElementSibling.classList.contains('nt-obs')})()"))
    ok(t+'note: exact line and Copy note name',await ev("[document.querySelector('.dbt-note').textContent,document.querySelector('[data-act=dbtcopy]').textContent]")==[NOTE,'Copy note name'])
    await fit(p,t+'CFA note')
    await p.click('[data-act=dbtcopy]');await p.wait_for_timeout(300)
    want='CFA: BOOK 1 - Reading 2'
    ok(t+'copy: course and file name, without .md',await ev("navigator.clipboard.readText()")==want,await ev("navigator.clipboard.readText()"))
    ok(t+'copy: toast names it',await toasted(p)=='Copied: '+want)
    ok(t+'copy toast stays on screen',await ev("(()=>{const r=document.getElementById('toast').getBoundingClientRect();return r.left>=0&&r.right<=window.innerWidth})()"))
    for key,full,copy in [(L2,'Labour Law II','LL II: 2027-02-03 Sample strikes lecture'),(L1,'Labour Law I','Labour Law I: 1 Sample unions module'),(UNS,'Moot Society','Moot Society: 1 Sample mooting module')]:
        await note(p,key)
        ok(t+full+' note: bar under the title, Finder line and legend below',await ev("(()=>{const d=document.querySelector('#nt-reader [data-doubt]');return d.previousElementSibling.tagName==='H2'&&d.nextElementSibling.classList.contains('nt-path')&&!!document.querySelector('.nt-leg')})()"))
        await p.click('[data-act=dbtcopy]');await p.wait_for_timeout(250)
        ok(t+full+' note: copy text',await ev("navigator.clipboard.readText()")==copy,await ev("navigator.clipboard.readText()"))
        await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
        ok(t+full+' note: no chat, says so and offers the other chats',await ev("(document.querySelector('#layer [data-dbt-none] p')||{}).textContent")==NONE and await ev(USES)==['Use CFA doubts for this course','Use Law doubts for this course'],await ev(USES))
        await fit(p,t+full+' none sheet','#layer .btn')
        await p.click('#layer button:has-text("Add a link")');await p.wait_for_timeout(250)
        ok(t+full+' note: Add a link ticks exactly that course',await ev(TICKED)==[full],await ev(TICKED))
        await ev("closeSheet()")
    # use an existing chat for a course, then undo
    await note(p,L2);await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(200)
    await p.click('#layer button:has-text("Use Law doubts for this course")');await p.wait_for_timeout(300)
    law=[x for x in (await chats(p)).values() if x['name']=='Law doubts'][0]
    ok(t+'Use X: course added, sheet closed, note now direct',law['courses']==['Labour Law II'] and await heading(p)=='' and await ev(ASK)==WANT(LINK2),[law,await ev(ASK)])
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    law=[x for x in (await chats(p)).values() if x['name']=='Law doubts'][0]
    ok(t+'Use X: undo',law['courses']==[] and (await ev(ASK))[0]=='BUTTON',law)
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(200)
    await p.click('#layer button:has-text("Use Law doubts for this course")');await p.wait_for_timeout(300)
    await note(p,L1)
    ok(t+'Labour Law II chat does not cover Labour Law I',(await ev(ASK))[0]=='BUTTON',await ev(ASK))
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(200)
    ok(t+'Labour Law I still says none',await ev("!!document.querySelector('#layer [data-dbt-none]')"))
    await ev("closeSheet()")

    # edit: two chats now cover Labour Law II
    await settings_list(p)
    await p.click('#layer button[aria-label="Edit CFA doubts"]');await p.wait_for_timeout(250)
    ok(t+'edit: prefilled',await p.input_value('#layer input[name=name]')=='CFA doubts' and await p.input_value('#layer input[name=url]')==LINK and await ev(TICKED)==['CFA'])
    await submit(p,url='https://example.com/x')
    ok(t+'bad edit keeps the old link',(await chats(p))[cid]['url']==LINK)
    await submit(p,url=LINK3,tick=['Labour Law II'])
    ok(t+'edit saved, same order',(await chats(p))[cid]=={'name':'CFA doubts','url':LINK3,'courses':['CFA','Labour Law II'],'n':1},(await chats(p))[cid])
    await p.click('#layer button[aria-label="Edit CFA doubts"]');await p.wait_for_timeout(250)
    ok(t+'edit sheet shows nothing stale',await p.input_value('#layer input[name=url]')==LINK3 and await ev(TICKED)==['CFA','Labour Law II'])
    await p.click('#layer button:has-text("Back")');await p.wait_for_timeout(200)
    ok(t+'Back returns to the list',await heading(p)=='Doubts chats')
    await note(p,L2);await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    ok(t+'note, several: picker with only the covering chats',[x[0] for x in await ev(PICKS)]==['CFA doubts','Law doubts'])
    await ev("closeSheet()");await note(p,CFA)
    ok(t+'note: the edited link is used',await ev(ASK)==WANT(LINK3))

    # remove, undo, reload
    await settings_list(p);await p.click('#layer button[aria-label="Remove Law doubts"]');await p.wait_for_timeout(300)
    ok(t+'remove: gone from config and list',len(await chats(p))==1 and await ev(ITEMS)==[['CFA doubts','CFA, Labour Law II']],await ev(ITEMS))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok(t+'undo restores it, list refreshed',len(await chats(p))==2 and len(await ev(ITEMS))==2)
    await reload(p)
    ok(t+'undo survives a reload',len(await chats(p))==2,await chats(p))
    await settings_list(p)
    for n in ['CFA doubts','Law doubts']:
        await p.click('#layer button[aria-label="Remove %s"]'%n);await p.wait_for_timeout(300)
    ok(t+'last chat removed: empty list',await chats(p)=={} and await ev("/No doubts chats yet/.test(document.querySelector('#layer').textContent)"),await chats(p))
    await reload(p)
    ok(t+'no chats after a reload',await chats(p) in ({},None),await chats(p))
    await settings_list(p);await p.click('#layer button:has-text("Add a chat")');await p.wait_for_timeout(200)
    await submit(p,'Law doubts',LINK2)
    await reload(p)
    ok(t+'removed all, added one, reload: exactly that one',[x['name'] for x in (await chats(p)).values()]==['Law doubts'],await chats(p))

    # a course added in Semester setup appears by itself; a new semester keeps the saved courses
    await ev("semSheet()");await p.wait_for_timeout(200)
    await p.fill('[data-xform=semcadd] input[name=name]','Brand New Course');await p.click('[data-xform=semcadd] button');await p.wait_for_timeout(300)
    await settings_list(p);await p.click('#layer button[aria-label="Edit Law doubts"]');await p.wait_for_timeout(250)
    ok(t+'new course appears in the editor with no code change','Brand New Course' in await ev(CHOICES),await ev(CHOICES))
    await submit(p,tick=['Brand New Course','Labour Law II'])
    await ev("closeSheet();semSheet()");await p.wait_for_timeout(200)
    await p.fill('[data-xform=semask] input[name=name]','Next Sem');await p.click('[data-xform=semask] button');await p.wait_for_timeout(300)
    await p.click('#layer form[data-xform=semnew] button[type=submit]');await p.wait_for_timeout(500)
    ok(t+'new semester started',await ev("semNow().name")=='Next Sem')
    await settings_list(p);await p.click('#layer button[aria-label="Edit Law doubts"]');await p.wait_for_timeout(250)
    kept=sorted(['Labour Law II','Brand New Course'])
    names=await ev(CHOICES)
    ok(t+'after Start new semester the chat keeps its courses, still ticked',sorted(await ev(TICKED))==kept and len(names)==len(set(names)),[await ev(TICKED),names])
    await submit(p)
    ok(t+'saving again loses none',sorted(list((await chats(p)).values())[0]['courses'])==kept)
    await ev("closeSheet();LD.write('notes','full',{course:'Labour Law II',path:'Modules/2 Sample full name.md',title:'Sample full name',kind:'module',md:'Text.',updatedAt:1})");await p.wait_for_timeout(300)
    await note(p,'Labour Law II|Modules/2 Sample full name.md')
    ok(t+'an old note with the full course name still finds its chat',await ev(ASK)==WANT(LINK2),await ev(ASK))

    # a bad value that reached config some other way is never rendered as a link
    await ev("saveCfg({doubtChats:{x:{name:'<img src=x>',url:'javascript:alert(1)',courses:['CFA'],n:1}}});render()");await p.wait_for_timeout(250)
    await note(p,CFA)
    ok(t+'bad stored value: checked again at render',(await ev(ASK))[0]=='BUTTON' and await ev("!document.querySelector('a[href^=\"javascript:\"]')"))
    await study(p)
    ok(t+'bad stored value: Study row too',(await ev(ASK))[0]=='BUTTON')
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    ok(t+'bad stored value: opens its editor, name escaped',await heading(p)=='Edit chat' and await p.input_value('#layer input[name=name]')=='<img src=x>' and await ev("!document.querySelector('#layer img')"))
    await ev("closeSheet()")
    await p.keyboard.press('/');await p.wait_for_timeout(300);await p.keyboard.type('doubts chats');await p.wait_for_timeout(400)
    await p.click('.srch-row:has-text("Doubts chats")');await p.wait_for_timeout(300)
    ok(t+'search opens the list',await heading(p)=='Doubts chats')
    await ev("navigator.clipboard.writeText=()=>Promise.reject(1);document.execCommand=()=>false")
    await note(p,CFA);await p.click('[data-act=dbtcopy]');await p.wait_for_timeout(300)
    ok(t+'copy blocked: says so',await toasted(p)=='Copy was blocked by the browser')
    ok(t+'no page errors',not p.errs,p.errs)
    await c.close()

async def fallback(b):
    c,p=await fresh_at(b,390,844);ev=p.evaluate
    await ev("saveCfg({cfaDoubtUrl:'%s'});render()"%LINK);await p.wait_for_timeout(200)
    await study(p)
    ok('fallback: the old link is used on Study, nothing written yet',await ev(ASK)==WANT(LINK) and await chats(p) is None,await ev(ASK))
    await note(p,CFA)
    ok('fallback: covers CFA notes',await ev(ASK)==WANT(LINK))
    await note(p,L2)
    ok('fallback: covers no law note',(await ev(ASK))[0]=='BUTTON')
    await settings_list(p)
    ok('fallback: listed as CFA doubts',await ev(ITEMS)==[['CFA doubts','CFA']],await ev(ITEMS))
    await p.click('#layer button:has-text("Add a chat")');await p.wait_for_timeout(200)
    await submit(p,'Law doubts',LINK2)
    await reload(p)
    d=await chats(p)
    ok('fallback: the first save writes it into doubtChats',d.get('cfa')=={'name':'CFA doubts','url':LINK,'courses':['CFA'],'n':1} and len(d)==2,d)
    await ev("saveCfg({doubtChats:{},cfaDoubtUrl:'%s'});render()"%LINK);await reload(p);await study(p)
    ok('an empty list means no chats: no fallback',(await ev(ASK))[0]=='BUTTON' and await chats(p)=={},[await ev(ASK),await chats(p)])
    await ev("saveCfg({doubtChats:undefined,cfaDoubtUrl:'javascript:alert(1)'});render()")
    ok('fallback: a bad old link makes no chat',(await ev(ASK))[0]=='BUTTON')
    # removing the stand-in chat does not bring it back
    c2,p2=await fresh_at(b,390,844)
    await p2.evaluate("saveCfg({cfaDoubtUrl:'%s'});render()"%LINK)
    await settings_list(p2);await p2.click('#layer button[aria-label="Remove CFA doubts"]');await p2.wait_for_timeout(300)
    await reload(p2);await study(p2)
    ok('fallback: removed stays removed after a reload',(await p2.evaluate(ASK))[0]=='BUTTON',await p2.evaluate(ASK))
    ok('fallback: no page errors',not p.errs and not p2.errs,p.errs+p2.errs)
    await c.close();await c2.close()

UAS={'iPhone':('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',5,True),
 'iPad':('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',5,True),
 'Android':('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',5,True),
 'Mac':('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',0,False)}
APP='claude://code/session_TEST1'
LINKS="s=>[...document.querySelectorAll(s)].map(a=>[a.getAttribute('href'),a.getAttribute('target'),a.getAttribute('rel')])"
TAB=['_blank','noopener noreferrer']
async def device(b,name,w,h):
    ua,touch,mobile=UAS[name];t=name+' '+str(w)+' '
    c,p=await fresh_at(b,w,h,ua=ua,touch=touch);ev=p.evaluate
    ask=[APP,None,None] if mobile else [LINK]+TAB
    web=[[LINK]+TAB] if mobile else []
    async def both(where,root):
        got=[await ev(LINKS,root+' a[data-doubt-ask]'),await ev(LINKS,root+' a.dbt-web')]
        ok(t+where+': hrefs and targets',got==[[ask],web],got)
    one="saveCfg({doubtChats:{a:{name:'CFA doubts',url:'%s',courses:['CFA'],n:1}}});render()"%LINK
    await ev(one);await study(p);await both('Study','#app [data-doubt]')
    ok(t+'the line is still exact',await ev("document.querySelector('#app .dbt-note').textContent")==NOTE)
    await fit(p,t+'Study row','#app [data-doubt] .btn,#app .dbt-web'if mobile else BAR)
    ok(t+'Study row stays slim',await ev("document.querySelector('#app [data-doubt]').offsetHeight<=80"),await ev("document.querySelector('#app [data-doubt]').offsetHeight"))
    await note(p,CFA);await both('note','#nt-reader [data-doubt]')
    await fit(p,t+'note bar','#app [data-doubt] .btn,#app .dbt-web'if mobile else BAR)
    ok(t+'stored data stays https',list((await chats(p)).values())[0]['url']==LINK)
    # a claude.ai link that is not a Code session stays https
    other='https://claude.ai/chat/abc123'
    await ev("saveCfg({doubtChats:{a:{name:'CFA doubts',url:'%s',courses:['CFA'],n:1}}});render()"%other);await note(p,CFA)
    got=[await ev(LINKS,'#nt-reader a[data-doubt-ask]'),await ev(LINKS,'#app a.dbt-web')]
    ok(t+'non-session link stays https, no second link',got==[[[other]+TAB],[]],got)
    await ev("saveCfg({doubtChats:{a:{name:'CFA doubts',url:'%s',courses:['CFA'],n:1},b:{name:'Law doubts',url:'%s',courses:['CFA'],n:2}}});render()"%(LINK,LINK2));await study(p)
    ok(t+'two chats: no browser link on the row',await ev("!document.querySelector('#app .dbt-web')"))
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    got=[await ev(LINKS,'#layer a.dbt-pick'),await ev(LINKS,'#layer a.dbt-web')]
    want=[[APP,None,None],['claude://code/session_TEST2',None,None]] if mobile else [[LINK]+TAB,[LINK2]+TAB]
    ok(t+'picker: hrefs and targets',got==[want,[[LINK]+TAB,[LINK2]+TAB] if mobile else []],got)
    ok(t+'picker: links are not nested',await ev("!document.querySelector('#layer a a')"))
    await fit(p,t+'picker','#layer .btn,#layer .dbt-web')
    if mobile:
        ok(t+'browser link in the picker opens https',await opens(p,'#layer a.dbt-web >> nth=0',LINK))
        ok(t+'picker closes after it',await ev("!document.querySelector('#layer .card')"))
        await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
        await p.click('#layer a.dbt-pick >> nth=0');await p.wait_for_timeout(300)
        ok(t+'app pick: picker closes, dashboard stays',await ev("!document.querySelector('#layer .card')") and p.url.startswith(BASE),p.url)
    ok(t+'no page errors',not p.errs,p.errs)
    await c.close()

async def main():
    b=await launch()
    for w,h in [(390,844),(800,1000),(1366,850)]: await run(b,w,h)
    await fallback(b)
    for name in UAS:
        for wd,ht in [(390,844),(1366,850)]: await device(b,name,wd,ht)
    await close();finish()
asyncio.run(main())
