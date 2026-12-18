/* ---------- Thoughts: a ruled notebook (Pages list + one editor) ----------
   Entries are state.entries of type 'thought' (helpers TH_KINDS, thTags, thGuess, thDoc live in extra.js with the Wispr engine).
   Book view: one paper page per day (two-page spread on a laptop). List view: everything, with filters and search.
   Look and Day/Night choice are shared with the Morning paper (localStorage 'pp-mode'). Nothing here runs on load except registration. */
(function(){
  if(typeof vToday!=='function'||typeof thDoc!=='function'||!window.LD)return;
  const KD={};TH_KINDS.forEach(k=>{KD[k[0]]={e:k[1],l:k[2]}});
  const WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null||v==='')localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null};
  const S=state.th={view:'book',date:'',sel:'',screen:'list',f:{keep:false,pin:false,tag:''},q:'',...(state.th||{})};
  const all=()=>state.entries.filter(e=>e&&e.type==='thought');
  const hidden=()=>ls('th.hide')==='1';
  const mode=()=>{const m=ls('pp-mode');if(m==='day'||m==='night')return m;const h=new Date().getHours();return(h<7||h>=20)?'night':'day'};
  const sel=()=>S.date&&validYmd(S.date)?S.date:todayStr();
  const longDate=d=>{const x=parse(d),y=x.getFullYear()!==parse(todayStr()).getFullYear();return WD[x.getDay()]+', '+x.getDate()+' '+MN[x.getMonth()]+(y?' '+x.getFullYear():'')};
  const shortDate=d=>{const x=parse(d);return x.getDate()+' '+MN[x.getMonth()].slice(0,3)+(x.getFullYear()!==parse(todayStr()).getFullYear()?' '+x.getFullYear():'')};
  const clock=ts=>{if(!ts)return '';try{return new Date(ts).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s?([ap])m/i,(m,a)=>' '+a.toLowerCase()+'m')}catch(e){return ''}};
  const byTime=(a,b)=>(a.ts||0)-(b.ts||0);
  const shown=e=>String(e.text||'').replace(/(?:\s+#[\w-]+)+\s*$/,'').trim()||String(e.text||'');
  const body=e=>esc(shown(e)).replace(/(^|\s)#([\w-]+)/g,'$1<span class="th-ht">#$2</span>').replace(/\n/g,'<br>');
  /* the same day last month and last year (clamped to the month's length) */
  function backMonths(d,n){const x=parse(d);let m=x.getMonth()-n,y=x.getFullYear();while(m<0){m+=12;y--}const last=new Date(y,m+1,0).getDate();return y+'-'+String(m+1).padStart(2,'0')+'-'+String(Math.min(x.getDate(),last)).padStart(2,'0')}

  /* ---- revisit: one random older idea a day ---- */
  const hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)};
  function revisit(){
    const t=todayStr();let st={};try{st=JSON.parse(ls('th.rv')||'{}')}catch(e){}
    if(st.d===t&&st.done)return null;
    const pool=all().filter(e=>e.kind==='idea'&&e.date<t&&!e.reviewed&&!e.taskId).sort((a,b)=>a.id<b.id?-1:1);
    if(!pool.length)return null;
    let e=st.d===t?pool.find(x=>x.id===st.id):null;
    if(!e){e=pool[hash(t)%pool.length];ls('th.rv',JSON.stringify({d:t,id:e.id}))}
    return e;
  }
  const revisitDone=()=>ls('th.rv',JSON.stringify({d:todayStr(),id:(revisit()||{}).id||'',done:true}));
  window.thRevisit=revisit;window.thHidden=hidden;
  window.thIdeasWeek=function(t){
    const from=addDays(t||todayStr(),-6);
    return all().filter(e=>(e.kind==='idea'||e.kind==='plan')&&e.date>=from&&e.date<=(t||todayStr())).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0)).slice(0,5)
      .map(e=>({e:KD[e.kind].e,text:shown(e).slice(0,140),date:e.date,kind:e.kind}));
  };

  /* ---- style: a ruled notebook in the app's dark + sage look ---- */
  function addStyle(){
    if(document.getElementById('th-css'))return;
    const st=document.createElement('style');st.id='th-css';
    st.textContent=[
'.th{--th-ink:var(--fg);--th-mute:var(--mute);--th-hair:rgba(238,234,224,.11);--th-sel:rgba(var(--accent-rgb),.16);max-width:1180px;margin:0 auto}',
'.th *{box-sizing:border-box}',
'body[data-view=thoughts] #app{padding-top:var(--s2)}',
'.th-nb{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3)}',
'.th-nb[data-screen=list] .th-ep{display:none}.th-nb[data-screen=edit] .th-lp{display:none}',
'.th-lp,.th-ep,.th-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;min-width:0}',
'.th-lp{padding:12px 12px 8px}.th-ep{padding:8px 14px 18px}',
'@media (min-width:900px){.th-nb{grid-template-columns:300px minmax(0,1fr);align-items:start}.th-nb[data-screen] .th-ep,.th-nb[data-screen] .th-lp{display:block}.th-back{display:none!important}.th-lp{position:sticky;top:12px;max-height:calc(100vh - 96px);overflow:auto}.th-ep{padding:8px 24px 24px;min-height:calc(100vh - 150px)}}',
/* head, buttons */
'.th-hd{display:flex;align-items:center;gap:6px;min-height:44px}',
'.th-hd h2{flex:1;margin:0;font:600 24px/1.1 var(--font-display);color:var(--fg)}',
'.th-ib{min-width:44px;height:44px;border:0;border-radius:10px;background:none;color:var(--fg);display:inline-grid;place-items:center;padding:0 6px;cursor:pointer;font:600 14px var(--font-body);flex:none}',
'.th-ib svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
'.th-ib:hover{background:rgba(var(--accent-rgb),.12)}.th-ib[aria-pressed=true]{color:var(--accent)}',
'.th-ib.new{background:var(--accent);color:var(--accent-ink)}.th-ib.new:hover{background:var(--accent2)}',
'.th-ib:focus-visible,.th-row:focus-visible,.th-chip:focus-visible,.th-btn:focus-visible,.th-cb:focus-visible,.th-slip:focus-visible,.th-title:focus-visible,.th-q:focus-visible,.th-view:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}',
'.th-back{width:auto;padding:0 12px 0 6px;gap:2px;display:inline-flex;align-items:center;color:var(--accent)}',
'.th .th-q{min-height:44px;border-radius:99px;padding:0 16px;font-size:16px;width:100%;margin:2px 0 4px}',
'.th-filters{display:flex;gap:0 2px;overflow-x:auto;scrollbar-width:none;margin:0 -4px 4px;padding:0 4px}.th-filters::-webkit-scrollbar{display:none}',
'.th-chip{flex:none;position:relative;min-height:44px;min-width:44px;padding:0 12px;border:0;background:none;color:var(--fg);font:500 14px var(--font-body);cursor:pointer;white-space:nowrap}',
'.th-chip:before{content:"";position:absolute;left:0;right:0;top:6px;bottom:6px;border:1px solid var(--line2);border-radius:99px}.th-chip span{position:relative}',
'.th-chip[aria-pressed=true]{color:var(--accent-ink)}.th-chip[aria-pressed=true]:before{background:var(--accent);border-color:var(--accent)}',
'.th-count{font:12px var(--font-body);color:var(--mute);margin:2px 4px 6px}',
/* page rows */
'.th-rows{display:grid;gap:2px}',
'.th-row{display:block;width:100%;text-align:left;border:0;border-left:3px solid transparent;border-radius:10px;background:none;color:var(--fg);padding:9px 10px;min-height:64px;overflow:hidden;cursor:pointer;font:inherit}',
'.th-row:hover{background:rgba(var(--accent-rgb),.07)}.th-row[aria-current=true]{background:var(--th-sel);border-left-color:var(--accent)}',
'.th-row .th-tx{display:block;min-width:0}.th-r1{display:flex;gap:8px;align-items:baseline}.th-r1 b{flex:1;min-width:0;font:600 16px/1.3 var(--font-body);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.th-r1 time{flex:none;font:12px var(--font-body);color:var(--mute)}',
'.th-row small{display:block;font:14px/1.4 var(--font-body);color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;min-height:19px}',
'.th-none{font:italic 500 19px/1.4 var(--font-display);color:var(--mute);margin:18px 6px}',
/* remember cards */
'.th-rem{display:grid;gap:var(--s3);margin-top:12px}.th-card{padding:14px 14px 10px}',
'.th-lbl{font:600 12px/1.2 var(--font-body);font-variant:all-small-caps;letter-spacing:.16em;color:var(--mute);margin:0 0 8px}',
'.th-slips{display:grid}.th-slip{display:block;width:100%;text-align:left;border:0;background:none;color:var(--fg);padding:10px 0;border-top:1px solid var(--line);min-height:44px;cursor:pointer;font:inherit}',
'.th-slips>.th-slip:first-child{border-top:0;padding-top:0}',
'.th-slip b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:500 15px/1.4 var(--font-body)}.th-slip small{display:block;font:12px/1.4 var(--font-body);color:var(--mute);margin-top:2px}',
'.th-rv{display:grid;gap:8px;align-content:start}.th-rv-t{font:500 17px/1.4 var(--font-display);margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.th-rv small{font:12px var(--font-body);color:var(--mute)}',
'.th-acts{display:flex;gap:8px;flex-wrap:wrap}',
'.th-btn{min-height:44px;min-width:44px;padding:0 16px;border-radius:99px;border:1px solid var(--line2);background:transparent;color:var(--fg);font:600 14px var(--font-body);cursor:pointer}',
'.th-btn.pri{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.th-btn.quiet{color:var(--mute)}',
/* editor */
'.th-eh{display:flex;align-items:center;gap:4px;min-height:44px}.th-eh .sp{flex:1}',
'.th-st{font:12px var(--font-body);color:var(--mute);padding:0 6px;min-width:48px;text-align:right}',
'.th-title{display:block;width:100%;min-height:52px;border:0;border-radius:0;background:none;color:var(--fg);font:600 28px/1.2 var(--font-display);padding:6px 4px;margin:0}',
'.th-title::placeholder{color:var(--mute)}',
'.th-tb{display:flex;flex-wrap:nowrap;align-items:center;gap:0;overflow-x:auto;scrollbar-width:none;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:4px -4px 12px;padding:0 4px;max-width:100%}.th-tb::-webkit-scrollbar{display:none}',
'.th-tb .th-ib{border-radius:8px}.th-tb i{flex:none;width:1px;height:22px;background:var(--line2);margin:0 4px}',
'.th-ed{position:relative}',
'.th-ed textarea.th-in,.th-view{display:block;width:100%;min-height:340px;margin:0;border:0;border-radius:0;padding:0 4px;color:var(--fg);font:400 17px/34px var(--font-body);background:repeating-linear-gradient(to bottom,transparent 0,transparent 33px,var(--th-hair) 33px,var(--th-hair) 34px)}',
'.th-ed textarea.th-in{resize:none;overflow:hidden;outline:0;display:none;caret-color:var(--accent)}',
'.th-ed.editing textarea.th-in{display:block}.th-ed.editing .th-view{display:none}',
'.th-ed textarea.th-in::placeholder{color:var(--mute)}',
'.th-view{cursor:text;overflow-wrap:anywhere;white-space:pre-wrap;outline:0}',
'.th-vl{min-height:34px;line-height:34px}.th-h1{font:600 28px/34px var(--font-display)}.th-h2{font:600 22px/34px var(--font-display)}',
'.th-hr{position:relative}.th-hr:after{content:"";position:absolute;left:0;right:0;top:16px;border-top:1px solid var(--line2)}',
'.th-li{position:relative;padding-left:28px}.th-li:before{content:attr(data-m);position:absolute;left:4px;color:var(--accent)}',
'.th-ck{position:relative;padding-left:40px}.th-ck.on>span{color:var(--mute);text-decoration:line-through}',
'.th-cb{position:absolute;left:-8px;top:-5px;width:44px;height:44px;border:0;background:none;padding:0;cursor:pointer}',
'.th-cb:before{content:"";position:absolute;left:12px;top:12px;width:20px;height:20px;border:1.5px solid var(--accent);border-radius:6px}',
'.th-ck.on .th-cb:before{background:var(--accent)}.th-ck.on .th-cb:after{content:"";position:absolute;left:19px;top:15px;width:5px;height:10px;border:solid var(--accent-ink);border-width:0 2px 2px 0;transform:rotate(45deg)}',
'.th-hl{background:rgba(var(--accent-rgb),.32);color:var(--fg);border-radius:3px;padding:0 2px}',
'.th-ht{color:var(--accent2);font-weight:600}',
/* hide */
'.th-hide .th-tx,.th-hide .th-view,.th-hide .th-in,.th-hide .th-title,.th-hide .th-slip b,.th-hide .th-rv-t,.th-hide .th-sheet-tx{filter:blur(7px);user-select:none;transition:filter .2s}',
'@media (prefers-reduced-motion:reduce){.th *{transition:none!important;scroll-behavior:auto!important}}',
'.th-sheet-tx{width:100%;min-height:140px;font-size:16px}',
'@media print{.th{display:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---- icons (line, 24 box) ---- */
  const I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const ico={
    eye:I('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'),
    eyeoff:I('M3 3l18 18M10.6 5.1A9.5 9.5 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.4 6.5A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2'),
    plus:I('M12 5v14M5 12h14'),back:I('M15 5l-7 7 7 7'),more:I('M5 12h.01M12 12h.01M19 12h.01'),
    h1:I('M4 5v14M12 5v14M4 12h8M17 9l2-1.5V19'),h2:I('M4 5v14M12 5v14M4 12h8M16 9.5a2.2 2.2 0 0 1 4.4 0c0 2.2-4.4 4.2-4.4 8.5h4.5'),
    bold:I('M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7.5a3.5 3.5 0 0 1 0 7H7z'),italic:I('M19 4h-9M14 20H5M15 4L9 20'),
    underline:I('M7 4v7a5 5 0 0 0 10 0V4M5 20h14'),strike:I('M16.5 6.500A4.500 3 0 0 0 8 7c0 2 2 2.800 4 3.300M4 12h16M8 17.500A4.500 3 0 0 0 16.500 16c0-1.300-.8-2.200-2.500-2.800'),
    bullet:I('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'),numbered:I('M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M3.500 14.500a1.500 1.500 0 0 1 3 0c0 1.200-3 1.800-3 3.500h3'),
    check:I('M3.500 6l1.500 1.500L8 4.500M3.500 13l1.500 1.500L8 11.500M12 6h9M12 13h9M12 19.500h9M3.500 19.500h4'),
    divider:I('M3 12h18M8 6h8M8 18h8'),highlight:I('M14 4l6 6-8 8H6v-6zM4 21h8'),
    undo:I('M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'),redo:I('M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3'),
    mic:I('M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3')
  };
  const TOOLS=[['h1','Heading 1'],['h2','Heading 2'],['|'],['bold','Bold'],['italic','Italic'],['underline','Underline'],['strike','Strikethrough'],['highlight','Highlight'],['|'],
    ['bullet','Bullet list'],['numbered','Numbered list'],['check','Checklist'],['divider','Divider'],['|'],['undo','Undo'],['redo','Redo'],['mic','Dictate']];

  /* ---- text helpers: marks live in the same text field ---- */
  const MK_RE=/^(#{1,2} |- |\d+\. |\[[ xX]\] )/;
  const stripMarks=s=>String(s).replace(MK_RE,'').replace(/\*\*|__|~~|==/g,'').replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g,'$1$2').replace(/(?:\s+#[\w-]+)+\s*$/,'').trim();
  const plainLines=e=>String(e.text||'').split('\n').filter(l=>l.trim()&&l.trim()!=='---').map(stripMarks).filter(Boolean);
  const hasTitle=e=>!!(e.title&&String(e.title).trim());
  const pageTitle=e=>hasTitle(e)?String(e.title).trim():(plainLines(e)[0]||'Untitled');
  const preview=e=>hasTitle(e)?(plainLines(e)[0]||''):(plainLines(e)[1]||'');
  const dShort=d=>{const x=parse(d);return MN[x.getMonth()].slice(0,3)+' '+x.getDate()+(x.getFullYear()!==parse(todayStr()).getFullYear()?', '+x.getFullYear():'')};
  function inl(s){
    return esc(s).replace(/==(.+?)==/g,'<mark class="th-hl">$1</mark>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>').replace(/~~(.+?)~~/g,'<s>$1</s>')
      .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\*)/g,'$1<i>$2</i>').replace(/(^|\s)#([\w-]+)/g,'$1<span class="th-ht">#$2</span>');
  }
  function renderMd(t){
    return String(t||'').split('\n').map((ln,i)=>{
      let m;
      if(/^\s*$/.test(ln))return '<div class="th-vl"></div>';
      if(ln==='---')return '<div class="th-vl th-hr" role="separator"></div>';
      if((m=ln.match(/^(#{1,2}) (.*)$/)))return '<div class="th-vl th-h'+m[1].length+'">'+inl(m[2])+'</div>';
      if((m=ln.match(/^\[( |x|X)\] (.*)$/))){const on=m[1]!==' ';return '<div class="th-vl th-ck'+(on?' on':'')+'"><button type="button" class="th-cb" data-th="ck" data-ln="'+i+'" role="checkbox" aria-checked="'+on+'" aria-label="'+esc(stripMarks(m[2])||'Item')+'"></button><span>'+inl(m[2])+'</span></div>'}
      if((m=ln.match(/^- (.*)$/)))return '<div class="th-vl th-li" data-m="•">'+inl(m[1])+'</div>';
      if((m=ln.match(/^(\d+)\. (.*)$/)))return '<div class="th-vl th-li" data-m="'+m[1]+'.">'+inl(m[2])+'</div>';
      return '<div class="th-vl">'+inl(ln)+'</div>';
    }).join('');
  }

  /* ---- pieces ---- */
  const sortedAll=()=>all().slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));
  function filtered(){
    const f=S.f,q=S.q.trim().toLowerCase().replace(/^#/,'');
    return sortedAll().filter(e=>(!f.keep||e.keep)&&(!f.pin||e.pin)&&(!f.tag||(e.tags||[]).includes(f.tag))&&
      (!q||String(e.text||'').toLowerCase().includes(q)||String(e.title||'').toLowerCase().includes(q)||(e.tags||[]).some(x=>x.includes(q))));
  }
  function rowsHtml(L){
    if(!L.length)return '<p class="th-none">'+(all().length?'Nothing matches.':'No pages yet. Tap + to start one.')+'</p>';
    return L.slice(0,300).map(e=>'<button type="button" class="th-row" data-th="open" data-id="'+esc(e.id)+'"'+(e.id===S.sel?' aria-current="true"':'')+'><span class="th-tx"><span class="th-r1"><b>'+esc(pageTitle(e))+'</b><time>'+esc(dShort(e.date))+'</time></span><small>'+esc(preview(e))+'</small></span></button>').join('');
  }
  const countTxt=(n,m)=>n+(n===1?' page':' pages')+(m>n?', showing the newest '+n:'');
  function paintList(){
    const r=document.querySelector('.th-rows');if(!r)return;const L=filtered();
    r.innerHTML=rowsHtml(L);const c=document.querySelector('[data-th=count]');if(c)c.textContent=countTxt(Math.min(L.length,300),L.length);
  }
  function remember(){
    const t=todayStr(),pins=all().filter(e=>e.pin).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,3);
    const days=[[addDays(t,-7),'A week ago'],[backMonths(t,1),'A month ago'],[backMonths(t,12),'A year ago']];
    const seen={};const otd=[];
    days.forEach(([d,l])=>{if(seen[d])return;seen[d]=1;all().filter(e=>e.date===d).sort(byTime).forEach(e=>otd.push({e,l}))});
    const rv=revisit();
    const slip=(e,sub)=>'<button type="button" class="th-slip" data-th="goto" data-id="'+esc(e.id)+'" data-d="'+esc(e.date)+'"><b>'+esc(pageTitle(e).slice(0,140))+'</b><small>'+esc(sub)+'</small></button>';
    const parts=[];
    if(pins.length)parts.push('<section class="th-card" data-th="pinned"><div class="th-lbl">Pinned</div><div class="th-slips">'+pins.map(e=>slip(e,dShort(e.date))).join('')+'</div></section>');
    if(otd.length)parts.push('<section class="th-card" data-th="otd"><div class="th-lbl">On this day</div><div class="th-slips">'+otd.map(x=>slip(x.e,x.l+' · '+dShort(x.e.date))).join('')+'</div></section>');
    if(rv)parts.push('<section class="th-card th-rv" data-th="revisit" data-id="'+esc(rv.id)+'"><div class="th-lbl">Revisit an idea</div><p class="th-rv-t">'+esc(shown(rv).slice(0,220))+'</p><small>From '+esc(dShort(rv.date))+'</small><div class="th-acts"><button type="button" class="th-btn pri" data-th="rvtask" data-id="'+esc(rv.id)+'">Make it a task</button><button type="button" class="th-btn quiet" data-th="rvdone" data-id="'+esc(rv.id)+'">Done with it</button></div></section>');
    return parts.length?'<div class="th-rem">'+parts.join('')+'</div>':'';
  }
  function listPane(hide){
    const f=S.f,A=all();const cnt={};A.forEach(e=>(e.tags||[]).forEach(x=>cnt[x]=(cnt[x]||0)+1));
    const tags=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(a<b?-1:1)).slice(0,10);if(f.tag&&!tags.includes(f.tag))tags.unshift(f.tag);
    const chip=(act,v,lab,on)=>'<button type="button" class="th-chip" data-th="'+act+'" data-v="'+esc(v)+'" aria-pressed="'+!!on+'"><span>'+lab+'</span></button>';
    const L=filtered();
    return '<aside class="th-lp" aria-label="Pages"><div class="th-hd"><h2>Pages</h2>'+
      '<button type="button" class="th-ib" data-th="hide" aria-pressed="'+hide+'" aria-label="'+(hide?'Show text':'Hide text')+'">'+(hide?ico.eyeoff:ico.eye)+'</button>'+
      '<button type="button" class="th-ib new" data-th="new" aria-label="New page">'+ico.plus+'</button></div>'+
      '<input type="search" class="th-q" data-th="q" value="'+esc(S.q)+'" placeholder="Search pages and tags" aria-label="Search pages" autocomplete="off">'+
      '<div class="th-filters" role="group" aria-label="Filter">'+chip('fall','','All',!f.keep&&!f.pin&&!f.tag)+chip('fkeep','1','Kept',f.keep)+chip('fpin','1','Pinned',f.pin)+tags.map(x=>chip('ftag',x,'#'+esc(x),f.tag===x)).join('')+'</div>'+
      '<p class="th-count" data-th="count">'+countTxt(Math.min(L.length,300),L.length)+'</p>'+
      '<div class="th-rows">'+rowsHtml(L)+'</div>'+remember()+'</aside>';
  }
  function editorPane(e,editing){
    const tb=TOOLS.map(t=>t[0]==='|'?'<i aria-hidden="true"></i>':(t[0]==='mic'&&!(window.SpeechRecognition||window.webkitSpeechRecognition))?'':
      '<button type="button" class="th-ib" data-th="tool" data-v="'+t[0]+'" aria-label="'+t[1]+'"'+(t[0]==='mic'?' aria-pressed="false"':'')+'>'+ico[t[0]]+'</button>').join('');
    const txt=e?String(e.text||''):'';
    return '<section class="th-ep" aria-label="Page"><div class="th-eh"><button type="button" class="th-ib th-back" data-th="back" aria-label="Back to pages">'+ico.back+'<span>Pages</span></button><span class="sp"></span>'+
      '<span class="th-st" data-th="st" role="status" aria-live="polite">'+(e?'Saved':'')+'</span>'+
      (e?'<button type="button" class="th-ib" data-th="more" data-id="'+esc(e.id)+'" aria-label="More for this page">'+ico.more+'</button>':'')+'</div>'+
      '<input id="th-title" class="th-title" type="text" maxlength="120" placeholder="Untitled" aria-label="Page title" autocomplete="off" value="'+esc(e&&e.title||'')+'">'+
      '<div class="th-tb" role="toolbar" aria-label="Formatting">'+tb+'</div>'+
      '<div class="th-ed'+(editing?' editing':'')+'" data-th="ed"><div class="th-view" tabindex="0" data-th="view" aria-label="Page text. Tap to edit.">'+renderMd(txt)+'</div>'+
      '<textarea id="th-body" class="th-in" maxlength="20000" placeholder="Start writing…" aria-label="Page text" spellcheck="true">'+esc(txt)+'</textarea></div></section>';
  }

  window.vThoughts=function(){
    addStyle();flush();
    if(S.date&&validYmd(S.date)){const c=all().filter(e=>e.date===S.date).sort(byTime).pop();if(c){S.sel=c.id;S.screen='edit'}}
    S.date='';
    if(S.sel&&S.sel!=='new'&&!find(S.sel))S.sel='';
    const wide=innerWidth>=900;
    if(!S.sel&&wide){const f=sortedAll()[0];S.sel=f?f.id:'new'}
    if(S.sel==='new'&&!wide)S.screen='edit';
    if(!S.sel)S.screen='list';
    const ta=document.getElementById('th-body'),had=!!ta&&document.activeElement===ta,pos=ta?[ta.selectionStart,ta.selectionEnd]:[0,0];
    const e=S.sel&&S.sel!=='new'?find(S.sel):null,hide=hidden();
    const editing=had||S.focusNew||!e||!String(e.text||'').trim();
    const html='<div class="th'+(hide?' th-hide':'')+'" data-th="root"><div class="th-nb" data-screen="'+(S.screen==='edit'?'edit':'list')+'">'+listPane(hide)+editorPane(e,editing)+'</div></div>';
    const fn=S.focusNew;S.focusNew=false;
    setTimeout(()=>{
      const x=document.getElementById('th-body');if(!x)return;grow(x);
      if(had){try{x.focus({preventScroll:true});x.setSelectionRange(pos[0],pos[1])}catch(er){}}
      else if(fn&&x.offsetParent){try{x.focus({preventScroll:true})}catch(er){}}
    },0);
    return html;
  };

  /* ---- autosave ---- */
  const root=()=>document.querySelector('.th[data-th=root]');
  const find=id=>state.entries.find(e=>e.id===id&&e.type==='thought');
  let pending=null,timer=0;
  const setSt=t=>{const s=document.querySelector('[data-th=st]');if(s)s.textContent=t};
  function grow(ta){ta.style.height='auto';ta.style.height=Math.max(340,ta.scrollHeight)+'px'}
  function queue(){
    const ta=document.getElementById('th-body'),ti=document.getElementById('th-title');if(!ta||!S.sel)return;
    pending={id:S.sel,text:ta.value,title:ti?ti.value:''};setSt('Saving…');clearTimeout(timer);timer=setTimeout(()=>{commit();setSt('Saved')},600);
  }
  function commit(){
    clearTimeout(timer);if(!pending)return;const p=pending;pending=null;
    const text=p.text.slice(0,20000),title=p.title.trim().slice(0,120);
    if(p.id==='new'){
      if(!text.trim()&&!title)return;
      const doc=thDoc(text,thGuess(text),todayStr());doc.text=text;doc.tags=thTags(text);if(title)doc.title=title;
      const id=uid();state.entries.push({id,...doc,ts:Date.now()});wSet('entries',id);
      if(S.sel==='new')S.sel=id;paintList();return;
    }
    const e=find(p.id);if(!e)return;
    const ct=text!==String(e.text||''),cT=title!==String(e.title||'').trim();
    if(!ct&&!cT)return;
    if(ct){e.text=text;e.tags=thTags(text)}
    if(cT){if(title)e.title=title;else delete e.title}
    e.upd=Date.now();wSet('entries',e.id);paintList();
  }
  const flush=()=>{if(pending)commit()};

  /* ---- editing the text: marks inserted at the selection ---- */
  function rep(ta,s,e,txt,a,b){
    ta.focus({preventScroll:true});ta.setSelectionRange(s,e);let okc=false;
    if(txt!=='')try{okc=document.execCommand('insertText',false,txt)}catch(x){}
    if(!okc||ta.value.slice(s,s+txt.length)!==txt){ta.setRangeText(txt,s,e,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
    ta.setSelectionRange(a,b);grow(ta);
  }
  function wrap(ta,m){
    const v=ta.value,s=ta.selectionStart,e=ta.selectionEnd,n=m.length;
    if(s===e)return rep(ta,s,e,m+m,s+n,s+n);
    const sel=v.slice(s,e);
    const un=v.slice(s-n,s)===m&&v.slice(e,e+n)===m&&!(m==='*'&&(v[s-2]==='*'||v[e+1]==='*'));
    if(un)return rep(ta,s-n,e+n,sel,s-n,e-n);
    rep(ta,s,e,m+sel+m,s+n,e+n);
  }
  function prefix(ta,kind){
    const v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;
    const ls=v.lastIndexOf('\n',s-1)+1,end=e>s&&v[e-1]==='\n'?e-1:e;let le=v.indexOf('\n',end);if(le<0)le=v.length;
    const own={h1:/^# /,h2:/^## /,bullet:/^- /,numbered:/^\d+\. /,check:/^\[[ xX]\] /}[kind];
    const L=v.slice(ls,le).split('\n'),all=L.every(l=>own.test(l));
    const nt=L.map((l,i)=>{const b=l.replace(MK_RE,'');return all?b:({h1:'# ',h2:'## ',bullet:'- ',numbered:(i+1)+'. ',check:'[ ] '}[kind])+b}).join('\n');
    const c=e===s?ls+nt.length:null;rep(ta,ls,le,nt,c==null?ls:c,c==null?ls+nt.length:c);
  }
  function divider(ta){
    const v=ta.value,s=ta.selectionStart,ls=v.lastIndexOf('\n',s-1)+1;let le=v.indexOf('\n',s);if(le<0)le=v.length;
    const line=v.slice(ls,le),ins=line.trim()?'\n---\n':'---\n',at=line.trim()?le:ls;
    rep(ta,at,at,ins,at+ins.length,at+ins.length);
  }
  function enterEdit(){
    const ed=document.querySelector('[data-th=ed]'),ta=document.getElementById('th-body');if(!ed||!ta)return null;
    if(!ed.classList.contains('editing')){ed.classList.add('editing');grow(ta);ta.focus({preventScroll:true});ta.setSelectionRange(ta.value.length,ta.value.length)}
    return ta;
  }
  function leaveEdit(){
    const ed=document.querySelector('[data-th=ed]'),ta=document.getElementById('th-body'),v=document.querySelector('.th-view');if(!ed||!ta)return;
    commit();setSt(S.sel?'Saved':'');
    if(ta.value.trim()){v.innerHTML=renderMd(ta.value);ed.classList.remove('editing')}
  }
  function tool(k){
    const ta=enterEdit();if(!ta)return;
    if(k==='undo'||k==='redo'){ta.focus({preventScroll:true});try{document.execCommand(k)}catch(x){}queue();grow(ta);return}
    if(k==='mic'){mic(document.querySelector('[data-th=tool][data-v=mic]'));return}
    if(k==='bold')wrap(ta,'**');else if(k==='italic')wrap(ta,'*');else if(k==='underline')wrap(ta,'__');else if(k==='strike')wrap(ta,'~~');else if(k==='highlight')wrap(ta,'==');
    else if(k==='divider')divider(ta);else prefix(ta,k);
  }
  function toggleCk(ln){
    const e=find(S.sel);if(!e)return;flush();
    const L=String(e.text||'').split('\n');const m=L[ln]&&L[ln].match(/^\[( |x|X)\] /);if(!m)return;
    L[ln]=(m[1]===' '?'[x] ':'[ ] ')+L[ln].slice(4);const nt=L.join('\n');
    updateEntry(e.id,{text:nt,tags:thTags(nt)});
  }

  /* ---- actions ---- */
  function patch(id,p){updateEntry(id,p)}
  function menu(id){
    const e=find(id);if(!e)return;
    sheet('<h2>'+esc(pageTitle(e).slice(0,60))+'<small>'+esc(dShort(e.date))+' · '+esc((KD[e.kind]||KD.thought).l)+'</small></h2>'+
      '<div class="stack"><button class="btn" data-th="task" data-id="'+esc(id)+'">Make it a task</button><button class="btn" data-th="keep" data-id="'+esc(id)+'">'+(e.keep?'Remove star':'Keep with a star')+'</button><button class="btn" data-th="pin" data-id="'+esc(id)+'">'+(e.pin?'Unpin':'Pin to the top')+'</button>'+
      '<button class="btn" data-th="kinds" data-id="'+esc(id)+'">Change kind</button><button class="btn" data-th="copyall">Copy all pages as text</button>'+
      '<button class="btn ghost" data-th="del" data-id="'+esc(id)+'" style="color:var(--bad)">Delete page</button><button class="btn ghost" data-act="sheetclose">Close</button></div>');
  }
  function task(id){
    const e=find(id);if(!e)return;
    taskSheet('',{title:pageTitle(e).replace(/\s+/g,' ').slice(0,140)});
    const fm=document.querySelector('form.tk-form');if(fm)fm.dataset.thId=id;
  }
  /* a task made from a thought links back to it */
  const _setTodo=setTodo;
  setTodo=function(t){
    const isNew=!state.todos.some(x=>x.id===t.id),fm=document.querySelector('form.tk-form[data-th-id]');
    const r=_setTodo(t);
    if(isNew&&fm&&fm.dataset.thId){const id=fm.dataset.thId;fm.removeAttribute('data-th-id');if(find(id)){patch(id,{taskId:t.id});const rv=revisit();if(rv&&rv.id===id)revisitDone()}}
    return r;
  };
  function kindSheet(id){
    const e=find(id);if(!e)return;
    sheet('<h2>Change kind</h2><div class="stack">'+TH_KINDS.map(k=>'<button class="btn'+(e.kind===k[0]?' pri':'')+'" data-th="setkind" data-id="'+esc(id)+'" data-v="'+k[0]+'">'+k[2]+'</button>').join('')+'<button class="btn ghost" data-act="sheetclose">Cancel</button></div>');
  }
  function del(id){
    const e=find(id);if(!e)return;const snap=JSON.parse(JSON.stringify(e));
    pending=null;clearTimeout(timer);closeSheet();if(S.sel===id)S.sel='';S.screen='list';delEntry(id);
    toast('Deleted',{undo:()=>{if(!state.entries.some(x=>x.id===snap.id)){state.entries.push(snap);wSet('entries',snap.id);scheduleRender()}}});
  }
  function copyAll(){
    const L=all().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.ts||0)-(b.ts||0));
    const txt=L.map(e=>longDate(e.date)+' · '+clock(e.ts)+' · '+(KD[e.kind]||KD.thought).l+(e.keep?' · kept':'')+'\n'+(hasTitle(e)?e.title+'\n':'')+e.text).join('\n\n');
    const ok=()=>toast('Copied '+L.length+' pages',{noUndo:true}),fail=()=>toast('Copy was blocked by the browser',{noUndo:true});
    try{navigator.clipboard.writeText(txt).then(ok,fail)}catch(e){fail()}
  }
  let rec=null;
  function mic(btn){
    if(rec){try{rec.stop()}catch(e){}return}
    const Sr=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Sr)return;const ta=document.getElementById('th-body');if(!ta)return;
    const r=new Sr();r.lang='en-IN';r.interimResults=true;r.continuous=false;
    const pre=ta.value.slice(0,ta.selectionStart),post=ta.value.slice(ta.selectionEnd),sp=pre&&!/\s$/.test(pre)?' ':'';
    r.onresult=ev=>{let x='';for(let i=0;i<ev.results.length;i++)x+=ev.results[i][0].transcript;ta.value=(pre+sp+x+post).slice(0,20000);const c=(pre+sp+x).length;ta.setSelectionRange(c,c);grow(ta);queue()};
    const end=()=>{rec=null;if(btn)btn.setAttribute('aria-pressed','false')};r.onend=end;r.onerror=end;
    try{r.start();rec=r;if(btn)btn.setAttribute('aria-pressed','true')}catch(e){rec=null}
  }
  const open=id=>{flush();S.sel=id;S.screen='edit';render()};

  document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('.th-tb'))ev.preventDefault()});
  document.addEventListener('focusout',ev=>{const t=ev.target;if(t&&t.id==='th-body'&&t.isConnected)leaveEdit()});
  document.addEventListener('click',ev=>{
    const ck=ev.target.closest&&ev.target.closest('[data-th=ck]');if(ck){ev.preventDefault();toggleCk(+ck.dataset.ln);return}
    const vw=ev.target.closest&&ev.target.closest('[data-th=view]');if(vw){enterEdit();return}
    const t=ev.target.closest&&ev.target.closest('[data-th]');if(!t||t.tagName==='INPUT'||t.tagName==='TEXTAREA')return;
    const a=t.dataset.th,id=t.dataset.id;
    if(a==='open')open(id);
    else if(a==='new'){flush();S.sel='new';S.screen='edit';S.focusNew=true;render()}
    else if(a==='back'){flush();S.screen='list';render()}
    else if(a==='tool')tool(t.dataset.v);
    else if(a==='goto'){const x=id&&find(id)?id:((all().filter(e=>e.date===t.dataset.d).sort(byTime).pop()||{}).id);if(x)open(x)}
    else if(a==='hide'){ls('th.hide',hidden()?null:'1');render()}
    else if(a==='keep'){const e=find(id);if(e){closeSheet();patch(id,{keep:!e.keep})}}
    else if(a==='pin'){const e=find(id);if(!e)return;if(!e.pin&&all().filter(x=>x.pin).length>=3){toast('3 pins is the limit. Unpin one first.',{noUndo:true});return}closeSheet();patch(id,{pin:!e.pin})}
    else if(a==='more')menu(id);
    else if(a==='task')task(id);
    else if(a==='kinds')kindSheet(id);
    else if(a==='setkind'){patch(id,{kind:t.dataset.v});closeSheet()}
    else if(a==='del')del(id);
    else if(a==='rvtask')task(id);
    else if(a==='rvdone'){patch(id,{reviewed:true});revisitDone();toast('Marked as reviewed',{noUndo:true})}
    else if(a==='fall'){S.f={keep:false,pin:false,tag:''};S.q='';render()}
    else if(a==='fkeep'){S.f.keep=!S.f.keep;render()}
    else if(a==='fpin'){S.f.pin=!S.f.pin;render()}
    else if(a==='ftag'){S.f.tag=S.f.tag===t.dataset.v?'':t.dataset.v;render()}
    else if(a==='copyall'){closeSheet();copyAll()}
  });
  document.addEventListener('keydown',ev=>{
    const t=ev.target;
    if(t&&t.dataset&&t.dataset.th==='view'&&(ev.key==='Enter'||ev.key===' ')&&!ev.target.closest('[data-th=ck]')){ev.preventDefault();enterEdit()}
  });
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t)return;
    if(t.id==='th-body'){grow(t);queue()}
    else if(t.id==='th-title')queue();
    else if(t.dataset&&t.dataset.th==='q'){S.q=t.value;paintList()}
  });

  /* ---- Today: one quiet line inside More ---- */
  const _vToday=vToday;
  vToday=function(){
    let h=_vToday.apply(this,arguments);
    try{
      const rv=state.date===todayStr()?revisit():null;
      if(rv){
        const line='<a class="td-link" href="#" data-act="tab" data-v="thoughts" data-td="revisit">'+(hidden()?'💡 Revisit an idea from your notebook':'💡 Revisit: '+esc(shown(rv).slice(0,70)))+'<span>›</span></a>';
        h=h.replace('<div class="td-morebody">','<div class="td-morebody">'+line);
      }
    }catch(e){}
    return h;
  };
})();
