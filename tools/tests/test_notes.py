"""Step 5: Study > Notes (cloud notes, safe Markdown reader), `course` suggestions, semester rollover wizard."""
import sys,os,json,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
SHOTS=os.environ.get('SHOTS',os.path.join(os.path.dirname(_h.TOOLS),'screenshots'));os.makedirs(SHOTS,exist_ok=True)

async def fresh_at(b,iso='2027-02-10T10:00:00+05:30',w=390,h=844):
    c=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Kolkata')
    p=await c.new_page();p.errs=[];p.dialogs=[]
    p.on('pageerror',lambda e:p.errs.append(str(e)))
    async def dlg(d):
        p.dialogs.append(d.message);await d.dismiss()
    p.on('dialog',dlg)
    await p.clock.install(time=iso)
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(600)
    return c,p

LEG='<span style="color:#3b82f6">blue</span>'
LEC="""# Sample takeover triggers

## 1 Trigger

Plain text with <span style="color:#22a35a">**green law text**</span> and *italic* and a [[1 Sample Takeover module]] link.

| Source | Colour |
|---|---|
| Recording | <span style="color:#3b82f6">blue words</span> |
| A very long cell that should scroll inside the table and never push the page sideways at all | 123456789012345678901234567890 |

| A | B | C | D | E | F |
|---|---|---|---|---|---|
| 1 | 2 | 3 | 4 | 5 | 6 |

- item one
- item two
  - nested

> quoted

`inline code` and a wikilink to [[Missing note]].

<script>window.__pwn=1</script>
<img src=x onerror="window.__pwn=2">
<span style="color:red;background:url(x)">bad span</span>

Needle-in-body-zebra is here.
"""
MOD="# Sample module\n\n## 1 Scope\n\nThe module text.\n"
SEED="""(()=>{const c=Object.keys(COURSES)[0],s=cshort(c);
LD.write('notes',s+'|Lectures/2027-02-03 Sample takeover triggers.md',{course:s,path:'Lectures/2027-02-03 Sample takeover triggers.md',title:'Sample takeover triggers',kind:'lecture',md:%s,updatedAt:1});
LD.write('notes',s+'|Lectures/2027-02-01 Sample intro.md',{course:s,path:'Lectures/2027-02-01 Sample intro.md',title:'Sample intro',kind:'lecture',md:'# Sample intro\\n\\nHello.',updatedAt:1});
LD.write('notes',s+'|Modules/1 Sample Takeover module.md',{course:s,path:'Modules/1 Sample Takeover module.md',title:'Sample Takeover module',kind:'module',md:%s,updatedAt:1});
return c})()""" % (json.dumps(LEC),json.dumps(MOD))

CFA_R10=r"""---
tags: [sample]
---
# BOOK 1 - Reading 10

Inline $x^2$ here, a display block:

$$\frac{a}{b}$$

$$
\sum_{i=1}^{n} w_i r_i
$$

It costs $5 and $10 today, or \$7 flat.

| Measure | Formula |
|---|---|
| Spread | $|x| + 1$ |

> [!question]- What is duration?
> Price sensitivity, $D$.
>
> | A | B |
> |---|---|
> | 1 | 2 |

> [!question]+ Already open
> yes

> [!question]- Still closed
> hidden answer

> [!note]
> A plain note callout.

> [!tip]- <img src=x onerror="window.__pwn=3">
> <script>window.__pwn=4</script>

$<script>window.__pwn=5</script>$ and [link](http://example.com/$y$)

See [[BOOK 1 - Reading 2]], [[NOTES/BOOK 2/BOOK 2 - Reading 1#Intro|book two]], ![[chart.png]] and [[Missing note]].
"""
CFA_SEED="""(()=>{const w=(p,md)=>LD.write('notes','CFA|'+p,{course:'CFA',path:p,title:p.split('/').pop().slice(0,-3),kind:'cfa',md:md,updatedAt:1});
w('NOTES/BOOK 2/BOOK 2 - Reading 1.md','Second book sample text.');
w('NOTES/BOOK 1/BOOK 1 - Reading 10.md',%s);
w('NOTES/BOOK 1/BOOK 1 - Reading 2.md','Reading two sample text, yield curves.');
})()""" % json.dumps(CFA_R10)

async def cfa(b):
    c,p=await fresh_at(b);ev=p.evaluate
    req=[];p.on('request',lambda r:req.append(r.url))
    await ev(SEED);await ev(CFA_SEED);await p.wait_for_timeout(300)
    await ev("state.view='study';state.studyView='notes';render()");await p.wait_for_timeout(400)
    chips=await ev("[...document.querySelectorAll('[data-act=ntcourse]')].map(b=>b.textContent)")
    law=await ev("Object.keys(COURSES).map(k=>cshort(k))")
    ok('cfa: chip after the unchanged course chips, nothing Unsorted',chips==law+['CFA'],chips)
    ok('cfa: KaTeX not loaded before a maths note is opened',not any('katex' in u for u in req))
    await p.click('[data-act=ntcourse][data-v=_cfa]');await p.wait_for_timeout(300)
    cards=await ev("[...document.querySelectorAll('#nt-body .card')].map(c=>[c.querySelector('h2').firstChild.textContent,[...c.querySelectorAll('.nt-row b')].map(x=>x.textContent)])")
    ok('cfa: grouped by book, Reading 2 before Reading 10',cards==[['Book 1',['BOOK 1 - Reading 2','BOOK 1 - Reading 10']],['Book 2',['BOOK 2 - Reading 1']]],cards)
    ok('cfa: header says notes in CFA',await ev("/3 notes in CFA, read-only\\./.test(document.getElementById('app').textContent)"))
    await ev("document.querySelector('.subnav').scrollIntoView()");await p.wait_for_timeout(200)
    await p.screenshot(path=SHOTS+'/notes-cfa-list-390.png')
    await p.fill('#nt-q','yield');await p.wait_for_timeout(200)
    ok('cfa: search finds body text',await ev("(()=>{const r=[...document.querySelectorAll('#nt-body .nt-row b')];return r.length===1&&r[0].textContent==='BOOK 1 - Reading 2'})()"))
    await p.fill('#nt-q','');await p.wait_for_timeout(200)
    await p.click('#nt-body .nt-row >> text=BOOK 1 - Reading 10')
    await p.wait_for_function("!!window.katex&&!document.querySelector('code.nt-tex')");await p.wait_for_timeout(500)
    ok('cfa: inline and display maths render',await ev("(()=>{const m=document.querySelector('.nt-md');const a=[...m.querySelectorAll('annotation')].map(x=>x.textContent);return a.includes('x^2')&&a.includes('\\\\frac{a}{b}')&&a.some(x=>/sum_/.test(x))&&m.querySelectorAll('.nt-math-d .katex-display').length===2})()"))
    ok('cfa: dollar amounts stay text',await ev("/It costs \\$5 and \\$10 today, or \\$7 flat\\./.test(document.querySelector('.nt-md').textContent)"))
    ok('cfa: table renders with maths containing a pipe',await ev("(()=>{const t=document.querySelector('.nt-md table');const r=t.querySelectorAll('tbody td');return r.length===2&&!!r[1].querySelector('.katex')})()"))
    ok('cfa: question- callout closed, with its table inside',await ev("(()=>{const d=document.querySelector('.nt-md details.nt-co-question');return !d.open&&d.querySelector('summary').textContent==='What is duration?'&&!!d.querySelector('table')&&!!d.querySelector('.katex')})()"))
    ok('cfa: + callout open, note callout not collapsible',await ev("(()=>{const m=document.querySelector('.nt-md'),n=m.querySelector('div.nt-co-note');return m.querySelectorAll('details.nt-co-question')[1].open&&!!n&&n.querySelector('.nt-co-t').textContent==='Note'&&!n.querySelector('summary')})()"))
    await p.click('.nt-md details.nt-co-question summary')
    ok('cfa: tap opens the callout',await ev("document.querySelector('.nt-md details.nt-co-question').open"))
    await ev("render()");await p.wait_for_timeout(200)
    ok('cfa: an opened callout stays open after a re-render',await ev("document.querySelector('.nt-md details.nt-co-question').open"))
    ok('cfa: script, img and maths source are inert',await ev("!document.querySelector('.nt-md script')&&!document.querySelector('.nt-md img')&&window.__pwn===undefined") and not p.dialogs)
    ok('cfa: link address containing dollars is left alone',await ev("document.querySelector('.nt-md a[target=_blank]').getAttribute('href')==='http://example.com/$y$'"))
    ok('cfa: wikilinks link when the note exists, else plain text',await ev("(()=>{const m=document.querySelector('.nt-md'),a=[...m.querySelectorAll('a.nt-wl')].map(x=>x.textContent);return a.join()==='BOOK 1 - Reading 2,book two'&&/chart\\.png/.test(m.textContent)&&!/!chart/.test(m.textContent)&&/Missing note/.test(m.textContent)})()"))
    ok('cfa: Open in Obsidian address',await ev("document.getElementById('nt-obsidian').getAttribute('href')")=='obsidian://open?vault=CFA&file=NOTES%2FBOOK%201%2FBOOK%201%20-%20Reading%2010')
    ok('cfa: no Finder line, no colour legend',await ev("!document.querySelector('.nt-leg')&&!/Find it in Finder/.test(document.getElementById('nt-reader').textContent)"))
    ok('cfa: no overflow at 390 px',await ev("document.documentElement.scrollWidth<=window.innerWidth"))
    await p.set_viewport_size({'width':390,'height':1500})
    await (await p.query_selector('#nt-reader')).screenshot(path=SHOTS+'/notes-cfa-reader-390.png')
    await p.set_viewport_size({'width':390,'height':844})
    await p.click('.nt-md a.nt-wl');await p.wait_for_timeout(300)
    ok('cfa: wikilink opens the note',await ev("document.querySelector('#nt-reader h2').textContent==='BOOK 1 - Reading 2'"))
    # search overlay opens the note itself
    await ev("state.nOpen=null;state.nCourse=Object.keys(COURSES)[0];state.view='today';render()");await p.wait_for_timeout(300)
    await p.click('#srch-btn');await p.keyboard.type('yield curves');await p.wait_for_timeout(500);await p.keyboard.press('Enter');await p.wait_for_timeout(500)
    ok('cfa: global search result opens the note',await ev("(document.querySelector('#nt-reader h2')||{}).textContent==='BOOK 1 - Reading 2'"))
    # law note unchanged
    await ev("state.nOpen=null;state.nCourse=Object.keys(COURSES)[0];state.view='study';render()");await p.wait_for_timeout(300)
    await p.click('#nt-body .nt-row >> text=Sample takeover triggers');await p.wait_for_timeout(300)
    ok('cfa: law reader still has Finder line and legend',await ev("/Find it in Finder/.test(document.getElementById('nt-reader').textContent)&&!!document.querySelector('.nt-leg')&&!document.getElementById('nt-obsidian')"))
    await p.screenshot(path=SHOTS+'/notes-law-390.png')
    ok('cfa: no page errors',not p.errs,p.errs)
    await c.close()
    c,p=await fresh_at(b,w=1366,h=900);ev=p.evaluate
    await ev(CFA_SEED);await ev("state.view='study';state.studyView='notes';state.nOpen='CFA|NOTES/BOOK 1/BOOK 1 - Reading 10.md';render()")
    await p.wait_for_function("!!window.katex&&!document.querySelector('code.nt-tex')");await p.wait_for_timeout(700)
    await p.click('.nt-md details.nt-co-question summary');await p.wait_for_timeout(300)
    ok('cfa: desktop reader has no overflow',await ev("document.documentElement.scrollWidth<=window.innerWidth"))
    await p.screenshot(path=SHOTS+'/notes-cfa-reader-1366.png',full_page=True)
    await c.close()

FILL='\n\n'.join('Filler paragraph %d about nothing in particular, long enough to take up a couple of lines on a phone.'%i for i in range(30))
POL_R10=r"""# Reading 10: Sample Returns and Sample Instruments

See [[BOOK 1 - Reading 2#Some Heading|x]], [[#Far Section]], [[Reading 1 - Module 1.1.pdf|Module 1.1]] and ![[sample sheet.xlsx]].

| Instrument | Characteristics | Considerations | Classification |
|---|---|---|---|
| Debentures | Unsecuritised collateralisation arrangements | Counterparty creditworthiness | Securitisation |
| Derivatives | Internationally standardised contracts | Environmental responsibilities | Miscellaneous |

| A | B |
|---|---|
| 1 | 2 |

Slightly wide:

$$R_{p} = w_1 R_1 + w_2 R_2 + w_3 R_3 + w_4 R_4 + w_5 R_5 + w_6 R$$

Very long:

$$R_{p} = w_1 R_1 + w_2 R_2 + w_3 R_3 + w_4 R_4 + w_5 R_5 + w_6 R_6 + w_7 R_7 + w_8 R_8 + w_9 R_9 + w_{10} R_{10} + w_{11} R_{11} + w_{12} R_{12}$$

"""+FILL+"""

## Far Section

The far end.

"""+FILL+"""

Last line of the note.
"""
POL_R2="# Reading 2: Another title\n\n"+FILL+"\n\n## Some Heading\n\nArrived.\n\n"+FILL
POL_SEED="""(()=>{const w=(p,t,md)=>LD.write('notes','CFA|'+p,{course:'CFA',path:p,title:t,kind:'cfa',md:md,updatedAt:1});
w('NOTES/BOOK 1/BOOK 1 - Reading 10.md','Sample Returns and Sample Instruments',%s);
w('NOTES/BOOK 1/BOOK 1 - Reading 2.md','Another title',%s);
w('NOTES/BOOK 1/BOOK 1 - Formula Sheet.md','Sample Formula Sheet','# Sample Formula Sheet\\n\\nText.');
})()""" % (json.dumps(POL_R10),json.dumps(POL_R2))

async def cfa_polish(b):
    c,p=await fresh_at(b);ev=p.evaluate
    await ev(POL_SEED);await p.wait_for_timeout(300)
    await ev("state.view='study';state.studyView='notes';render()");await p.wait_for_timeout(300)
    await p.click('[data-act=ntcourse][data-v=_cfa]');await p.wait_for_timeout(300)
    rows=await ev("[...document.querySelectorAll('#nt-body .nt-row')].map(r=>[r.querySelector('b').textContent,(r.querySelector('span')||{}).textContent||''])")
    ok('polish: rows show Reading N, none without a number',rows==[['Another title','Reading 2'],['Sample Returns and Sample Instruments','Reading 10'],['Sample Formula Sheet','']],rows)
    await p.click('#nt-body .nt-row >> text=Sample Returns and Sample Instruments')
    await p.wait_for_function("!!window.katex&&!document.querySelector('code.nt-tex')");await p.wait_for_timeout(700)
    head=await ev("[document.querySelector('.nt-rd').textContent,document.querySelector('#nt-reader h2').textContent,document.getElementById('nt-reader').innerText.split('Sample Returns and Sample Instruments').length-1,document.querySelectorAll('.nt-md h2').length]")
    ok('polish: Reading 10 label, title appears once',head==['Reading 10','Sample Returns and Sample Instruments',1,0],head)
    bad=await ev("[...document.querySelectorAll('.nt-md th,.nt-md td')].filter(c=>{const d=c.firstElementChild;return c.scrollWidth>c.clientWidth+1||d.scrollWidth>d.clientWidth+1}).length")
    ok('polish: no cell breaks a word',bad==0 and await ev("getComputedStyle(document.querySelector('.nt-md td .nt-c')).overflowWrap==='normal'"),bad)
    T="document.querySelectorAll('.nt-md .nt-tw')"
    st=await ev(f"(()=>{{const [a,s]={T};return [a.scrollWidth-a.clientWidth,a.className,s.scrollWidth-s.clientWidth,s.className]}})()")
    ok('polish: wide table scrolls with a right fade, small one has none',st[0]>40 and st[1]=='nt-tw nt-more-r' and st[2]<=1 and st[3]=='nt-tw',st)
    ok('polish: fade is really drawn',await ev(f"getComputedStyle({T}[0]).maskImage.includes('gradient')"))
    await ev(f"{T}[0].scrollLeft=9999");await p.wait_for_timeout(200)
    ok('polish: at the right end the fade moves to the left',await ev(f"{T}[0].className")=='nt-tw nt-more-l')
    F="document.querySelectorAll('.nt-md span.nt-math-d')"
    m=await ev(f"[...{F}].map(x=>[x.scrollWidth-x.clientWidth,x.style.fontSize,x.className])")
    ok('polish: slightly wide formula is shrunk to fit',m[0][0]<=1 and m[0][1].endswith('%') and 76<float(m[0][1][:-1])<100 and 'nt-more' not in m[0][2],m)
    ok('polish: very long formula scrolls with a fade',m[1][0]>50 and m[1][1]=='' and 'nt-more-r' in m[1][2],m)
    await ev(f"{F}[1].scrollLeft=9999");await p.wait_for_timeout(200)
    ok('polish: formula fade flips at the end',await ev(f"{F}[1].classList.contains('nt-more-l')&&!{F}[1].classList.contains('nt-more-r')"))
    await p.set_viewport_size({'width':1100,'height':844});await p.wait_for_timeout(400)
    ok('polish: on a wider screen the formulas are refitted',await ev(f"[...{F}].every(x=>x.style.fontSize==='')&&{F}[0].scrollWidth<={F}[0].clientWidth+1"))
    await p.set_viewport_size({'width':390,'height':844});await p.wait_for_timeout(400)
    hrefs=await ev("[...document.querySelectorAll('.nt-md a.nt-att')].map(a=>[a.getAttribute('href'),a.getAttribute('aria-label'),a.textContent])")
    ok('polish: attachment links open in Obsidian',hrefs==[['obsidian://open?vault=CFA&file=Reading%201%20-%20Module%201.1.pdf','Module 1.1, opens in Obsidian','Module 1.1\u00a0\u2197'],['obsidian://open?vault=CFA&file=sample%20sheet.xlsx','sample sheet.xlsx, opens in Obsidian','sample sheet.xlsx\u00a0\u2197']],hrefs)
    ok('polish: page never scrolls sideways',await ev("document.documentElement.scrollWidth<=window.innerWidth"))
    await ev("window.scrollTo(0,document.documentElement.scrollHeight)");await p.wait_for_timeout(300)
    gap=await ev("(()=>{const l=[...document.querySelectorAll('.nt-md p')].pop().getBoundingClientRect().bottom;const f=document.getElementById('fab');return [l,f&&!f.hidden?f.getBoundingClientRect().top:document.getElementById('tabs').getBoundingClientRect().top]})()")
    ok('polish: last line scrolls clear of the floating button',gap[0]<=gap[1],gap)
    await ev("window.scrollTo(0,0)")
    async def top(t):
        return await ev("t=>{const h=[...document.querySelectorAll('.nt-md .nt-h')].find(x=>x.textContent===t);return h?h.getBoundingClientRect().top:-999}",t)
    await p.click('.nt-md a.nt-wl >> text=Far Section');await p.wait_for_timeout(600)
    y=await top('Far Section')
    ok('polish: [[#Heading]] lands on the heading in the same note',0<=y<=120,y)
    await ev("window.scrollTo(0,0)")
    await p.click('.nt-md a.nt-wl >> text="x"');await p.wait_for_timeout(1600)
    y=await top('Some Heading')
    ok('polish: section link lands on the heading in the other note',await ev("document.querySelector('#nt-reader h2').textContent")=='Another title' and 0<=y<=120,y)
    ok('polish: headings have stable ids',await ev("!!document.getElementById('nth-someheading')"))
    await ev("window.scrollTo(0,0);render()");await p.wait_for_timeout(400)
    ok('polish: a later re-render does not jump again',await ev("window.scrollY")<50)
    ok('polish: no page errors',not p.errs,p.errs)
    await c.close()

async def main():
    b=await _h.launch()
    await cfa(b)
    await cfa_polish(b)
    c,p=await fresh_at(b);ev=p.evaluate
    cid=await ev(SEED);await p.wait_for_timeout(300)
    await ev("state.view='study';state.studyView='notes';render()");await p.wait_for_timeout(400)
    ok('subnav: six tabs ending in Notes',await ev("[...document.querySelectorAll('.subnav button')].map(b=>b.textContent).join()==='Plan,Exams,CFA,Tasks,Revise,Notes'"))
    ok('notes: course chip selected for the course with notes',await ev("document.querySelector('[data-act=ntcourse][aria-pressed=true]')!==null"))
    t=await ev("document.getElementById('app').innerText")
    ok('notes: Latest lectures lists both, newest first',('Latest lectures' in t) and t.index('Sample takeover triggers')<t.index('Sample intro'),t[:400])
    ok('notes: Modules section lists the module',await ev("/Modules/.test(document.getElementById('app').innerText)&&/Sample Takeover module/.test(document.getElementById('app').innerText)"))
    await ev("(()=>{const x=document.querySelector('.nt-row');x.click()})()");await p.wait_for_timeout(300)
    ok('reader: opens with back button, title and path text',await ev("!!document.getElementById('nt-back')&&document.querySelector('#nt-reader h2').textContent==='Sample takeover triggers'&&/Lectures\\/2027-02-03/.test(document.querySelector('.nt-path').textContent)"))
    ok('reader: legend present and collapsed',await ev("(()=>{const d=document.querySelector('.nt-leg');return !!d&&!d.open})()"))
    ok('reader: headings and table rendered',await ev("!!document.querySelector('.nt-md h3')&&!document.querySelector('.nt-md h2')&&document.querySelectorAll('.nt-md table th').length===8&&document.querySelectorAll('.nt-md table').length===2"))
    ok('reader: green span keeps its colour',await ev("(()=>{const s=[...document.querySelectorAll('.nt-md span')].find(x=>/green law/.test(x.textContent));return !!s&&getComputedStyle(s).color==='rgb(34, 163, 90)'&&/^green law text/.test(s.textContent)&&!!s.querySelector('strong')})()"))
    ok('reader: blue span in table cell is rgb(59,130,246)',await ev("(()=>{const s=[...document.querySelectorAll('.nt-md td span')][0];return !!s&&getComputedStyle(s).color==='rgb(59, 130, 246)'})()"))
    ok('reader: script and img are text, nothing created, nothing fired',await ev("!document.querySelector('.nt-md script')&&!document.querySelector('.nt-md img')&&window.__pwn===undefined&&/<script>window\\.__pwn=1<\\/script>/.test(document.querySelector('.nt-md').textContent)&&/<img src=x onerror=/.test(document.querySelector('.nt-md').textContent)") and not p.dialogs)
    ok('reader: unsafe span is escaped as text',await ev("(()=>{const m=document.querySelector('.nt-md');return /<span style=\"color:red;background:url\\(x\\)\">/.test(m.textContent)&&![...m.querySelectorAll('span')].some(s=>/red|url/.test(s.getAttribute('style')||''))})()"))
    ok('reader: only whitelisted tags in the rendered note',await ev("[...document.querySelectorAll('.nt-md *')].every(e=>['P','H2','H3','H4','H5','H6','SPAN','STRONG','EM','A','UL','OL','LI','TABLE','THEAD','TBODY','TR','TH','TD','DIV','CODE','PRE','BLOCKQUOTE','BR','HR','S'].includes(e.tagName))"))
    ok('reader: missing wikilink is plain text, existing one is a link',await ev("(()=>{const m=document.querySelector('.nt-md');return !![...m.querySelectorAll('a.nt-wl')].find(a=>/Sample Takeover module/.test(a.textContent))&&/Missing note/.test(m.textContent)&&![...m.querySelectorAll('a')].some(a=>/Missing/.test(a.textContent))})()"))
    ok('reader: no horizontal overflow at 390 px',await ev("document.documentElement.scrollWidth<=window.innerWidth&&document.body.scrollWidth<=window.innerWidth"))
    ok('reader: wide table scrolls inside its own box',await ev("(()=>{const w=document.querySelectorAll('.nt-tw')[1];return w.scrollWidth>w.clientWidth&&getComputedStyle(w).overflowX==='auto'})()"))
    await p.click('a.nt-wl');await p.wait_for_timeout(300)
    ok('wikilink opens the module note',await ev("document.querySelector('#nt-reader h2').textContent==='Sample Takeover module'"))
    await p.click('#nt-back');await p.wait_for_timeout(300)
    ok('back returns to the list',await ev("!!document.getElementById('nt-q')&&!document.getElementById('nt-reader')"))
    await p.fill('#nt-q','zebra');await p.wait_for_timeout(300)
    ok('search finds a word in the body',await ev("(()=>{const r=[...document.querySelectorAll('#nt-body .nt-row')];return r.length===1&&/Sample takeover triggers/.test(r[0].textContent)})()"))
    await p.fill('#nt-q','');await p.wait_for_timeout(200)
    ok('search cleared shows sections again',await ev("/Latest lectures/.test(document.getElementById('nt-body').textContent)"))
    # unsorted + part join
    await ev("LD.write('notes','Elsewhere|Revision/Sample loose.md',{course:'Elsewhere',path:'Revision/Sample loose.md',title:'Sample loose',kind:'revision',md:'part one ',updatedAt:1});LD.write('notes','Elsewhere|Revision/Sample loose.md|part 2',{course:'Elsewhere',path:'Revision/Sample loose.md',kind:'revision',md:'and part two',part:2,updatedAt:1})");await p.wait_for_timeout(500)
    await ev("document.activeElement.blur();render()");await p.wait_for_timeout(200)
    await p.click('[data-act=ntcourse][data-v=_uns]');await p.wait_for_timeout(300)
    await p.click('#nt-body .nt-row');await p.wait_for_timeout(300)
    ok('unsorted chip; split parts are joined in order',await ev("document.querySelector('.nt-md').textContent.trim()==='part one and part two'"))
    await ev("state.nOpen=null;render()")
    # course suggestion
    await ev("LD.write('proposals','pc',{at:Date.now(),items:[{kind:'course',name:'Sample Securities Regulation II',short:'SecReg II',why:'folder'}]});LD.write('proposals','pc2',{at:Date.now(),items:[{kind:'course',name:'sample securities regulation ii',short:'x'}]})");await p.wait_for_timeout(400)
    n0=await ev("semNow().courses.length")
    await ev("propApply('pc',0)");await p.wait_for_timeout(300)
    ok('course suggestion adds the course with its short name',await ev("semNow().courses.length")==n0+1 and await ev("semNow().courses.some(c=>c.name==='Sample Securities Regulation II'&&c.short==='SecReg II')"))
    await ev("propApply('pc2',0)");await p.wait_for_timeout(300)
    ok('an identical course (any case) is not added twice, and is marked approved',await ev("semNow().courses.length")==n0+1 and await ev("LD.get('proposals','pc2').items[0].status")=='approved')
    ok('label reads Add a course',await ev("propLabel({kind:'course'})")=='Add a course')
    await ev("LD.write('proposals','pe',{at:Date.now(),items:[{kind:'course',name:'Sample Edit Course',short:'SEC'}]})");await p.wait_for_timeout(300)
    await ev("propEditSheet('pe',0)");await p.wait_for_timeout(200)
    ok('edit sheet has name and short name',await ev("document.querySelector('#layer input[name=name]').value==='Sample Edit Course'&&document.querySelector('#layer input[name=short]').value==='SEC'"))
    await p.fill('#layer input[name=short]','SEC2');await p.click('#layer button[type=submit]');await p.wait_for_timeout(300)
    ok('edited course saved with edited short name',await ev("semNow().courses.some(c=>c.name==='Sample Edit Course'&&c.short==='SEC2')"))
    await c.close()
    # wizard
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("state.view='study';state.studyView='exams';render()");await p.wait_for_timeout(300)
    await ev("LD.write('proposals','setup-1',{at:Date.now(),items:[{kind:'course',name:'Sample Course A',short:'SCA'},{kind:'deadline',title:'SCA: Sample exam',date:'2027-04-20',k:'Exam',course:'Sample Course A'},{kind:'todo',title:'Unrelated todo'}]})");await p.wait_for_timeout(300)
    oldname=await ev("semNow().name");oldn=await ev("semNow().courses.length")
    await p.click('#st-semwiz');await p.wait_for_timeout(300)
    ok('wizard step 1: prefilled name and archive explanation',await ev("document.querySelector('#layer input[name=name]').value==='Semester 8 · Spring 2027'&&/Archive .* with its .* course.*Your new semester starts empty/.test(document.getElementById('layer').textContent)&&/Step 1 of 3/.test(document.getElementById('layer').textContent)"))
    await p.click('#layer button[type=submit]');await p.wait_for_timeout(500)
    arch=await ev("(C().semArchive||[]).map(a=>({n:a.name,c:a.courses.length}))")
    ok('wizard archives the current semester with its courses (nothing deleted)',len(arch)==1 and arch[0]['n']==oldname and arch[0]['c']==oldn and await ev("semNow().name")=='Semester 8 · Spring 2027' and await ev("semNow().courses.length")==0,arch)
    ok('wizard step 2 shows the setup items, not the unrelated todo',await ev("(()=>{const t=document.getElementById('wiz-list').textContent;return /Step 2 of 3/.test(document.getElementById('layer').textContent)&&/Sample Course A/.test(t)&&/Sample exam/.test(t)&&!/Unrelated/.test(t)&&!!document.getElementById('wiz-all')})()"))
    await ev("window.__order=[];const _sa=setAcad;setAcad=function(id,o){window.__order.push('deadline:'+COURSES[o.c]);return _sa.apply(this,arguments)};0")
    await p.click('#wiz-all');await p.wait_for_timeout(500)
    ok('Approve all applies the course, then its deadline in that order',await ev("semNow().courses.some(c=>c.name==='Sample Course A')&&JSON.stringify(window.__order)===JSON.stringify(['deadline:Sample Course A'])&&acadList().some(a=>a.t==='SCA: Sample exam'&&a.d==='2027-04-20')"),await ev("JSON.stringify(window.__order)"))
    ok('only setup items were approved; the todo stays open',await ev("(()=>{const i=LD.get('proposals','setup-1').items;return i[0].status==='approved'&&i[1].status==='approved'&&!i[2].status})()"))
    await ev("(()=>{const b=document.querySelector('#toast [data-act=undo],#toast button');window.__ub=!!b})()")
    clicked=await ev("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^undo$/i.test(x.textContent.trim()));if(b){b.click();return true}return false})()");await p.wait_for_timeout(500)
    ok('Undo reverses the wizard Approve all',clicked and await ev("!semNow().courses.some(c=>c.name==='Sample Course A')&&!acadList().some(a=>a.t==='SCA: Sample exam')&&LD.get('proposals','setup-1').items.every(i=>!i.status)"),clicked)
    await p.click('#wiz-all');await p.wait_for_timeout(400)
    await ev("document.querySelector('[data-x=wizstep][data-v=\"3\"]')?document.querySelector('[data-x=wizstep][data-v=\"3\"]').click():wizSheet(3)");await p.wait_for_timeout(300)
    s=await ev("document.getElementById('wiz-sum').textContent")
    ok('wizard step 3 summary: courses, assessments, next exam',all(x in s for x in ['Courses (1)','Sample Course A','Assessments by date (1)','SCA: Sample exam','Next exam']),s[:300])
    await p.click('[data-x=wizdone]');await p.wait_for_timeout(200)
    ok('Done closes the sheet',await ev("!document.querySelector('#layer h2')"))
    await c.close()
    # no proposals: plain guidance
    c,p=await fresh_at(b);ev=p.evaluate
    await ev("state.view='study';state.studyView='exams';render()");await p.wait_for_timeout(300)
    await p.click('#st-semwiz');await p.wait_for_timeout(200);await p.click('#layer button[type=submit]');await p.wait_for_timeout(400)
    ok('step 2 without proposals says to run semester setup on the Mac and offers the add form',await ev("/Run semester setup on your Mac/.test(document.getElementById('wiz-none').textContent)&&!!document.querySelector('#layer form[data-xform=semcadd]')"))
    await p.fill('#layer form[data-xform=semcadd] input[name=name]','Sample Hand Course');await p.click('#layer form[data-xform=semcadd] button');await p.wait_for_timeout(400)
    ok('hand-added course stays in the wizard',await ev("semNow().courses.some(c=>c.name==='Sample Hand Course')&&/Step 2 of 3/.test(document.getElementById('layer').textContent)"))
    await c.close()
    # no overflow on desktop notes tab; page errors
    c,p=await fresh_at(b,w=1366,h=800);ev=p.evaluate
    await ev(SEED);await ev("state.view='study';state.studyView='notes';render()");await p.wait_for_timeout(400)
    ok('desktop notes tab: no horizontal overflow',await ev("document.documentElement.scrollWidth<=window.innerWidth"))
    ok('no page errors, no dialogs',not p.errs and not p.dialogs,(p.errs,p.dialogs))
    await c.close();await b.close();await _h.close()
asyncio.run(main())
finish()
