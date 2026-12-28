"""Ask a doubt: a link to the CFA doubts chat, saved in private config; Study > CFA and every CFA note; Copy note name."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS',os.path.join(os.path.dirname(_h.TOOLS),'screenshots'));os.makedirs(SHOTS,exist_ok=True)
LINK='https://claude.ai/code/session_TEST'
LINK2='https://claude.ai/code/session_TEST2'
NOTE='Needs my Mac on with Claude open.'
NAME='BOOK 1 - Reading 10 Duration and Convexity'
SEED="""(()=>{const w=(course,p,title,kind,md)=>LD.write('notes',course+'|'+p,{course,path:p,title,kind,md,updatedAt:1});
w('CFA','NOTES/BOOK 1/%s.md','Reading 10: Duration','cfa','# Duration\\n\\nModified duration measures price sensitivity to yield.\\n\\n## Convexity\\n\\nThe second-order effect.');
const s=cshort(Object.keys(COURSES)[0]);
w(s,'Lectures/2027-02-03 Sample law lecture.md','Sample law lecture','lecture','# Sample law lecture\\n\\nText.');
})()""" % NAME

async def fresh_at(b,w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata',has_touch=(w<500),permissions=['clipboard-read','clipboard-write'])
    await c.route('https://claude.ai/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<p>chat</p>'))
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time='2027-02-10T10:00:00+05:30')
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(700)
    await p.evaluate(SEED);await p.wait_for_timeout(400)
    return c,p

async def cfa_view(p):
    await p.evaluate("closeSheet();state.view='study';state.studyView='cfa';state.nOpen=null;render()");await p.wait_for_timeout(300)
async def note(p,cid='_cfa'):
    await p.evaluate("c=>{closeSheet();state.view='study';state.studyView='notes';state.nCourse=c;state.nQ='';state.nOpen=null;render()}",cid if cid=='_cfa' else await p.evaluate("Object.keys(COURSES)[0]"))
    await p.wait_for_timeout(300);await p.click('#nt-body .nt-row');await p.wait_for_timeout(400)
saved=lambda p:p.evaluate("C().cfaDoubtUrl||''")
heading=lambda p:p.evaluate("(document.querySelector('#layer h2')||{}).textContent||''")
ASK="(()=>{const a=document.querySelector('#app [data-doubt] [data-doubt-ask]');return a&&[a.tagName,a.getAttribute('href'),a.getAttribute('target'),a.getAttribute('rel'),a.textContent]})()"
# every control of the feature is at least 44 px and the page does not scroll sideways
FIT="""s=>({over:document.documentElement.scrollWidth>window.innerWidth,small:[...document.querySelectorAll(s)].map(e=>{return [e.textContent||e.name,e.offsetWidth,e.offsetHeight]}).filter(x=>x[1]<44||x[2]<44)})"""
async def fit(p,label,sel='#app [data-doubt] .btn'):
    r=await p.evaluate(FIT,sel)
    ok('fit: '+label,not r['over'] and not r['small'],r)
async def submit(p,v):
    await p.fill('#layer input[name=url]',v);await p.click('#layer button[type=submit]');await p.wait_for_timeout(250)

async def run(b,w,h):
    c,p=await fresh_at(b,w,h);ev=p.evaluate;t=str(w)+' '
    await cfa_view(p)
    a=await ev(ASK)
    ok(t+'no link: a button, not an anchor',a and a[0]=='BUTTON' and a[4]=='Ask a doubt',a)
    ok(t+'the line under it is exact',await ev("document.querySelector('#app [data-doubt] .dbt-note').textContent")==NOTE)
    ok(t+'Study > CFA: card after the stats, before the practice set and study system, no Copy button',await ev("(()=>{const d=document.querySelector('#app [data-doubt]');return document.querySelectorAll('#app [data-doubt]').length===1&&!d.querySelector('[data-act=dbtcopy]')&&d.closest('.card').previousElementSibling!==null})()"))
    await fit(p,t+'Study > CFA, no link')
    await p.click('#app [data-doubt-ask]');await p.wait_for_timeout(250)
    ok(t+'no link: the button opens the link sheet',await heading(p)=='CFA doubts link')
    ok(t+'sheet: no Remove before a link is saved',await ev("!document.querySelector('#layer [data-act=dbtremove]')"))
    await fit(p,t+'link sheet','#layer .btn,#layer input')
    for bad in ['http://claude.ai/code/session_TEST','https://example.com/code/session_TEST','https://claude.ai.evil.com/code/session_TEST','javascript:alert(1)','https://user:pass@claude.ai/code/session_TEST','https://evil.com\\@claude.ai.evil.com/x','   ']:
        await submit(p,bad)
        st=await ev("[document.querySelector('#dbt-err')&&document.querySelector('#dbt-err').textContent,C().cfaDoubtUrl||'']")
        ok(t+'rejected, nothing saved: '+bad,bool(st[0]) and st[1]=='' and await heading(p)=='CFA doubts link',st)
    await submit(p,'  claude.ai/code/session_TEST  ')
    ok(t+'good link: trimmed, https added, saved to config',await saved(p)==LINK,await saved(p))
    ok(t+'saved: sheet closed, toast',await heading(p)=='' and await ev("document.getElementById('toast').textContent")=='Link saved')
    want=['A',LINK,'_blank','noopener noreferrer','Ask a doubt']
    ok(t+'Study > CFA: anchor href, target, rel',await ev(ASK)==want,await ev(ASK))
    await p.wait_for_timeout(1200)
    await p.reload();await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(900)
    ok(t+'the link survives a reload',await saved(p)==LINK,await saved(p))
    await note(p)
    ok(t+'CFA note: anchor href, target, rel',await ev(ASK)==want,await ev(ASK))
    ok(t+'CFA note: under the title, above the Obsidian row',await ev("(()=>{const d=document.querySelector('#nt-reader [data-doubt]');return d.previousElementSibling.tagName==='H2'&&d.nextElementSibling.classList.contains('nt-obs')})()"))
    ok(t+'CFA note: exact line and Copy note name',await ev("[document.querySelector('.dbt-note').textContent,document.querySelector('[data-act=dbtcopy]').textContent]")==[NOTE,'Copy note name'])
    await fit(p,t+'CFA note')
    async with p.expect_popup() as pop:
        await p.click('#app [data-doubt-ask]')
    tab=await pop.value;await tab.wait_for_load_state()
    ok(t+'tapping opens the link in a new tab',tab.url==LINK and p.url.startswith(BASE),tab.url)
    await tab.close()
    await p.click('[data-act=dbtcopy]');await p.wait_for_timeout(300)
    got=await ev("navigator.clipboard.readText()")
    ok(t+'copy: the exact file name, without .md',got==NAME,got)
    ok(t+'copy: toast names it',await ev("document.getElementById('toast').textContent")=='Copied: '+NAME)
    ok(t+'copy toast stays on screen',await ev("(()=>{const r=document.getElementById('toast').getBoundingClientRect();return r.left>=0&&r.right<=window.innerWidth})()"))
    await ev("navigator.clipboard.writeText=()=>Promise.reject(1);document.execCommand=()=>false")
    await p.click('[data-act=dbtcopy]');await p.wait_for_timeout(300)
    ok(t+'copy blocked: says so',await ev("document.getElementById('toast').textContent")=='Copy was blocked by the browser')
    await note(p,'law')
    ok(t+'law note: none of it',await ev("!!document.getElementById('nt-reader')&&!document.querySelector('#app [data-doubt],#app [data-act^=dbt]')&&!/Ask a doubt|Needs my Mac/.test(document.getElementById('app').textContent)"))
    # edit from Settings
    await ev("closeSheet();settingsSheet()");await p.wait_for_timeout(250)
    await p.click('#layer button:has-text("CFA doubts link")');await p.wait_for_timeout(250)
    ok(t+'Settings opens the sheet, prefilled',await heading(p)=='CFA doubts link' and await p.input_value('#layer input[name=url]')==LINK)
    await fit(p,t+'link sheet with Remove','#layer .btn,#layer input')
    await submit(p,'https://example.com/x')
    ok(t+'bad edit keeps the old link',await saved(p)==LINK)
    await submit(p,LINK2);await note(p)
    ok(t+'edit: the note uses the new link',(await ev(ASK))[1]==LINK2)
    await ev("cfaDoubtSheet()");await p.click('#layer [data-act=dbtremove]');await p.wait_for_timeout(250)
    ok(t+'remove: cleared, button again',await saved(p)=='' and (await ev(ASK))[0]=='BUTTON')
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(300)
    ok(t+'undo restores the link',await saved(p)==LINK2 and (await ev(ASK))[1]==LINK2)
    # a bad value that reached config some other way is never rendered as a link
    await ev("saveCfg({cfaDoubtUrl:'javascript:alert(1)'});render()");await p.wait_for_timeout(250)
    ok(t+'bad stored value: checked again at render, shows the button',(await ev(ASK))[0]=='BUTTON' and await ev("!document.querySelector('a[href^=\"javascript:\"]')"))
    await ev("closeSheet()")
    await p.keyboard.press('/');await p.wait_for_timeout(300);await p.keyboard.type('cfa doubts');await p.wait_for_timeout(400)
    await p.click('.srch-row:has-text("CFA doubts link")');await p.wait_for_timeout(300)
    ok(t+'search opens the sheet',await heading(p)=='CFA doubts link')
    ok(t+'no page errors',not p.errs,p.errs)
    await c.close()

async def main():
    b=await launch()
    await run(b,390,844)
    await run(b,1366,850)
    await close();finish()
asyncio.run(main())
