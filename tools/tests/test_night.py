"""Night shift: Today card, report sheet, focus control, questions sheet, auto-open, agents list."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS_DIR','/tmp/ld-shots')+'/'
os.makedirs(SHOTS,exist_ok=True)
REPORT="# Night report\n## Done\n- Fixed **Today** spacing\n- See https://github.com/pb/ld/pull/7 for details\n- [Notes](https://example.com/a?x=1&y=2)\n### Risks\n<script>window.__x=1</script> and javascript:alert(1) and [bad](javascript:alert(1))\nPlain line"

async def fresh_at(b,iso='2026-11-30T10:00:00+05:30'):
    c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    return c,p
def nightdoc(**kw):
    d={'at':1,'status':'done','focus':'dashboard','plan':[{'task':'Tidy Today','model':'sonnet','why':'small'}],'summary':'Fixed 3 things on Today.','report':REPORT,'pr':'https://github.com/pb/ld/pull/7'};d.update(kw);return json.dumps(d)

async def main():
    b=await _h.launch()
    c,p=await fresh_at(b);ev=p.evaluate
    # no records
    ok('no card without records',await ev("!document.querySelector('#nightcard')"))
    ok('agents list has Night shift',await ev("agentRows().some(r=>r.key==='night'&&r.name==='Night shift')"))
    ok('missing night record: not bad, health dot not amber',await ev("(()=>{const r=agentRows().find(r=>r.key==='night');return r.st==='none'&&!agentProblem()})()"))
    # card
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc()+")");await p.wait_for_timeout(500)
    ok('card shows with summary',await ev("(document.querySelector('#nightcard [data-nt=sum]')||{}).textContent")=='Fixed 3 things on Today.')
    ok('card sits right after Needs you or hero',await ev("(()=>{const c=document.querySelector('#nightcard');const p=c.previousElementSibling;return !!p&&(p.id==='needs'||!document.querySelector('#needs'))})()"))
    ok('Read report and PR buttons',await ev("!!document.querySelector('#nightcard [data-nx=report]')&&!!document.querySelector('#nightcard [data-nx=pr]')"))
    ok('no questions button without interview',await ev("!document.querySelector('#nightcard [data-nx=questions]')"))
    for st,txt in [('running','Still working'),('planning','Still working'),('failed','Stopped early')]:
        await ev("LD.write('meta','night-2026-11-29',"+nightdoc(status=st)+")");await p.wait_for_timeout(400)
        ok('status '+st+' line',await ev("document.querySelector('#nightcard [data-nt=sum]').textContent")==txt)
    # stale record (2 days old) hidden
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc()+")");await p.wait_for_timeout(300)
    await p.screenshot(path=SHOTS+'night-card.png')
    # report sheet
    await p.click('#nightcard [data-nx=report]');await p.wait_for_timeout(300)
    r=await ev("(()=>{const e=document.querySelector('#layer [data-nt=report]');return {h:[...e.querySelectorAll('h3,h4,h5')].map(x=>x.tagName+':'+x.textContent),li:e.querySelectorAll('li').length,b:e.querySelector('li b')&&e.querySelector('li b').textContent,a:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href')+'|'+a.target+'|'+a.rel),scr:e.querySelectorAll('script').length,x:window.__x,txt:e.textContent}})()")
    ok('report headings',len(r['h'])==3 and r['h'][0]=='H3:Night report',r['h'])
    ok('report bullets and bold',r['li']==3 and r['b']=='Today',r)
    ok('report links open safely',len(r['a'])==2 and all(a.endswith('|_blank|noopener') for a in r['a']) and r['a'][0].startswith('https://github.com/pb/ld/pull/7|') and 'x=1&amp;y=2' in r['a'][1].replace('&','&amp;').replace('&amp;amp;','&amp;'),r['a'])
    ok('report escapes script and js links',r['scr']==0 and r['x'] is None and '<script>' in r['txt'] and not any('javascript' in a for a in r['a']),r)
    await p.screenshot(path=SHOTS+'night-report.png')
    await p.click('#layer [data-act=sheetclose]');await p.wait_for_timeout(200)
    # PR button only for github
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc(pr='https://evil.com/x')+")");await p.wait_for_timeout(400)
    ok('PR button hidden for non-github link',await ev("!document.querySelector('#nightcard [data-nx=pr]')"))
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc(pr='')+")");await p.wait_for_timeout(400)
    ok('PR button hidden when empty',await ev("!document.querySelector('#nightcard [data-nx=pr]')"))
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc()+")");await p.wait_for_timeout(400)
    # focus
    ok('focus defaults to Auto',await ev("document.querySelector('#nightcard [data-nx=focus][aria-pressed=true]').dataset.v")=='auto')
    await p.click('#nightcard [data-nx=focus][data-v=village]');await p.wait_for_timeout(400)
    ok('focus saved to cfg',await ev("C().nightFocus")=='village')
    ok('focus button pressed',await ev("document.querySelector('#nightcard [data-nx=focus][aria-pressed=true]').dataset.v")=='village')
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(400)
    ok('focus undo restores',await ev("(C().nightFocus||'auto')")=='auto')
    # interview: auto-open once
    await ev("LD.write('meta','interview-2026-11-29',{at:1,questions:[{id:'a',q:'What bugged you most about Today?'},{id:'b',q:'Which village idea next?'},{id:'c',q:'Any trading worry?'}],answers:{b:'Roads first'}})");await p.wait_for_timeout(900)
    ok('questions sheet auto-opens',await ev("/Questions for you/.test((document.querySelector('#layer')||{}).textContent||'')&&/Answer by voice with Wispr Flow or type. Skip any./.test(document.querySelector('#layer').textContent)"))
    ok('saved answer prefilled, 3 rows',await ev("(()=>{const t=[...document.querySelectorAll('#layer textarea')];return t.length===3&&t[1].value==='Roads first'&&t[0].value===''&&t.every(x=>x.rows===3&&x.getBoundingClientRect().height>=44)})()"))
    await p.screenshot(path=SHOTS+'night-questions.png')
    await p.click('#layer [data-nx=later]');await p.wait_for_timeout(300)
    ok('Later closes',await ev("!document.querySelector('#layer .sheet')"))
    await ev("render()");await p.wait_for_timeout(800)
    ok('does not auto-open twice for same id',await ev("!document.querySelector('#layer .sheet')"))
    ok('questions button shows count of 2',await ev("(document.querySelector('#nightcard [data-nx=questions]')||{}).textContent")=='Questions for you (2)')
    # save answers
    await p.click('#nightcard [data-nx=questions]');await p.wait_for_timeout(300)
    await p.fill('#layer textarea[data-qid=a]','The spacing');await p.fill('#layer textarea[data-qid=c]','   ')
    await p.click('#layer [data-nx=saveans]');await p.wait_for_timeout(400)
    r=await ev("(()=>{const d=LD.get('meta','interview-2026-11-29');return {a:d.answers,at:d.answeredAt,q:d.questions.length}})()")
    ok('answers merged, existing kept, empty skipped',r['a']=={'a':'The spacing','b':'Roads first'} and r['at'] and r['q']==3,r)
    ok('toast says Saved 1 answer',await ev("document.querySelector('#toast').textContent")and 'Saved 1 answer' in await ev("document.querySelector('#toast').textContent"))
    await p.click('#toast [data-act=toastundo]');await p.wait_for_timeout(400)
    r=await ev("LD.get('meta','interview-2026-11-29')")
    ok('undo restores previous answers',r['answers']=={'b':'Roads first'} and not r.get('answeredAt'),r)
    ok('questions button shows 2 again',await ev("(document.querySelector('#nightcard [data-nx=questions]')||{}).textContent")=='Questions for you (2)')
    ok('no page errors (morning)',not p.errs,p.errs)
    await c.close()
    # new interview id opens again; night mode never opens
    c,p=await fresh_at(b,'2026-11-30T23:30:00+05:30');ev=p.evaluate
    await ev("LD.write('meta','night-2026-11-30',"+nightdoc()+")");await ev("LD.write('meta','interview-2026-11-30',{at:1,questions:[{id:'a',q:'One?'}],answers:{}})");await p.wait_for_timeout(900)
    ok('night mode: no card and no auto-open',await ev("!document.querySelector('#nightcard')&&!document.querySelector('#layer .sheet')&&document.querySelector('#layer').innerHTML.trim()===''") and await ev("dayPeriod()")=='night')
    ok('no page errors (night)',not p.errs,p.errs)
    await c.close()
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc()+")");await ev("LD.write('meta','interview-2026-11-29',{at:1,questions:[{id:'a',q:'One?'}],answers:{}})");await p.wait_for_timeout(900)
    ok('auto-opens when interview arrives',await ev("!!document.querySelector('#layer [data-nt=qs]')"))
    await p.click('#layer [data-nx=later]');await p.wait_for_timeout(200)
    await ev("LD.write('meta','interview-2026-11-30',{at:2,questions:[{id:'z',q:'Two?'}],answers:{}})");await p.wait_for_timeout(900)
    ok('a new interview id auto-opens once more',await ev("(document.querySelector('#layer [data-nt=qs]')||{dataset:{}}).dataset.id")=='interview-2026-11-30')
    await p.click('#layer [data-nx=later]');await p.wait_for_timeout(200)
    # never when another sheet open
    await ev("LD.write('meta','interview-2026-11-30',{at:2,questions:[{id:'z',q:'Two?'},{id:'y',q:'Three?'}],answers:{}})")
    await ev("settingsSheet()");await p.wait_for_timeout(700)
    ok('not opened over another sheet',await ev("!document.querySelector('#layer [data-nt=qs]')"))
    # stale: old night record hidden
    await ev("closeSheet()")
    await ev("LD.write('meta','night-2026-11-29',null)")
    await c.close()
    c,p=await fresh_at(b,'2026-12-02T10:00:00+05:30');ev=p.evaluate
    await ev("LD.write('meta','night-2026-11-29',"+nightdoc()+")");await p.wait_for_timeout(500)
    ok('record older than yesterday: no card',await ev("!document.querySelector('#nightcard')"))
    ok('no page errors (stale)',not p.errs,p.errs)
    await c.close();await b.close();await _h.close();finish()
asyncio.run(main())
