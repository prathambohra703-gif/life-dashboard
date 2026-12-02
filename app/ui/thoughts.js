/* ---------- Thoughts: a quiet notebook ----------
   Entries are state.entries of type 'thought' (helpers TH_KINDS, thTags, thGuess, thDoc live in extra.js with the Wispr engine).
   Book view: one paper page per day (two-page spread on a laptop). List view: everything, with filters and search.
   Look and Day/Night choice are shared with the Morning paper (localStorage 'pp-mode'). Nothing here runs on load except registration. */
(function(){
  if(typeof vToday!=='function'||typeof thDoc!=='function'||!window.LD)return;
  const KD={};TH_KINDS.forEach(k=>{KD[k[0]]={e:k[1],l:k[2]}});
  const WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null||v==='')localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null};
  const S=state.th={view:'book',date:'',kind:'',manual:false,f:{kind:'',keep:false,pin:false,tag:''},q:'',...(state.th||{})};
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

  /* ---- style ---- */
  function addStyle(){
    if(document.getElementById('th-css'))return;
    const st=document.createElement('style');st.id='th-css';
    st.textContent=[
'.th{--th-sheet:#f7f2e8;--th-ink:#1b1915;--th-mute:#5c5547;--th-hair:rgba(27,25,21,.16);--th-rule:rgba(150,52,66,.34);--th-tint:rgba(27,25,21,.06);--th-tag:#7a1f2e;--th-shadow:0 1px 0 rgba(255,255,255,.4) inset,0 22px 40px -22px rgba(0,0,0,.6);max-width:720px;margin:0 auto;padding:var(--s2) 0 130px;display:grid;gap:var(--s4)}',
'.th.th-night{--th-sheet:#1c1a16;--th-ink:#efe9dc;--th-mute:#b3ab9b;--th-hair:rgba(239,233,220,.17);--th-rule:rgba(240,144,158,.3);--th-tint:rgba(239,233,220,.07);--th-tag:#f0909e;--th-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 22px 40px -22px rgba(0,0,0,.8)}',
'@media (min-width:1100px){.th.th-wide{max-width:1120px}}',
'.th *{box-sizing:border-box}',
'body[data-view=thoughts] #app{padding-top:var(--s2)}',
/* toolbar on the app background */
'.th-bar{display:flex;align-items:center;gap:var(--s2);flex-wrap:wrap}',
'.th-bar .subnav{flex:1 1 160px;max-width:260px;margin:0;min-width:0}','.th-bar .subnav+.btn{margin-left:auto}',
'.th-bar .btn{font-size:14px;letter-spacing:0;text-transform:none;display:inline-flex;align-items:center;gap:8px;min-height:44px}',
'.th-bar .btn svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
/* paper pieces */
'.th-card,.th-page{background:var(--th-sheet);color:var(--th-ink);border-radius:8px;box-shadow:var(--th-shadow)}',
'.th-card{padding:20px 20px 16px}',
'.th-lbl{font:600 12px/1.2 var(--font-body);font-variant:all-small-caps;letter-spacing:.16em;color:var(--th-mute);margin:0 0 10px}',
'.th-ask{font:italic 500 clamp(24px,5.6vw,30px)/1.2 var(--font-display);margin:0 0 8px;color:var(--th-ink)}',
'.th textarea.th-in{display:block;width:100%;min-height:102px;resize:vertical;border:0;border-radius:0;background:repeating-linear-gradient(to bottom,transparent 0,transparent 33px,var(--th-hair) 33px,var(--th-hair) 34px);color:var(--th-ink);font:italic 500 22px/34px var(--font-display);padding:0;outline:0;box-shadow:none}',
'.th textarea.th-in::placeholder{color:var(--th-mute);opacity:.7}',
'.th-card:focus-within{box-shadow:var(--th-shadow),0 0 0 2px var(--th-rule)}',
'.th-kinds{display:flex;flex-wrap:wrap;gap:0 2px;margin:10px -6px 0}',
'.th-chip{position:relative;min-height:44px;min-width:44px;padding:0 12px;border:0;background:none;color:var(--th-ink);font:500 14px var(--font-body);cursor:pointer;white-space:nowrap}',
'.th-chip:before{content:"";position:absolute;left:0;right:0;top:5px;bottom:5px;border:1px solid var(--th-hair);border-radius:99px}',
'.th-chip span{position:relative}',
'.th-chip[aria-pressed=true]:before{background:var(--th-ink);border-color:var(--th-ink)}.th-chip[aria-pressed=true]{color:var(--th-sheet)}',
'.th-chip:focus-visible,.th-ib:focus-visible,.th-jb:focus-visible,.th-card button:focus-visible,.th-page button:focus-visible{outline:2px solid var(--th-tag);outline-offset:-2px;border-radius:10px}',
'.th-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px}',
'.th-acts .th-hint{letter-spacing:0;text-transform:none;flex:1 1 220px;font:12px/1.4 var(--font-body);color:var(--th-mute);margin:0;min-width:0}',
'.th-btn{min-height:44px;min-width:44px;padding:0 18px;border-radius:99px;border:1px solid var(--th-ink);background:transparent;color:var(--th-ink);font:600 14px var(--font-body);cursor:pointer}',
'.th-btn.pri{background:var(--th-ink);color:var(--th-sheet)}',
'.th-btn.quiet{border-color:var(--th-hair);color:var(--th-mute)}',
/* remember */
'.th-rem{display:grid;gap:var(--s3);grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.th-rem .th-card{padding:16px 18px 12px}',
'.th-slips{display:grid;gap:0}',
'.th-slip{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;border:0;background:none;color:var(--th-ink);padding:10px 0;border-top:1px solid var(--th-hair);min-height:44px;cursor:pointer;font:inherit}',
'.th-slips>.th-slip:first-child{border-top:0;padding-top:0}',
'.th-slip i{font-style:normal;flex:none;font-size:18px;line-height:1.5}',
'.th-slip b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:italic 500 19px/1.35 var(--font-display);font-weight:500}',
'.th-slip small{display:block;font:12px/1.4 var(--font-body);color:var(--th-mute);margin-top:2px}',
'.th-rv{display:grid;gap:8px;align-content:start}.th-rv-t{font:italic 500 20px/1.4 var(--font-display);margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.th-rv small{font:12px var(--font-body);color:var(--th-mute)}',
/* page navigation */
'.th-nav{display:flex;align-items:center;gap:6px}',
'.th-nav .th-jb{min-width:44px;min-height:44px;border:1px solid var(--line2,rgba(255,255,255,.18));border-radius:99px;background:rgba(20,22,21,.72);color:var(--fg);font:600 20px var(--font-body);cursor:pointer;display:inline-grid;place-items:center;padding:0}',
'.th-nav .th-jb[disabled]{opacity:.35;cursor:default}',
'.th-nav .th-jb.txt{font-size:14px;padding:0 16px}',
'.th-nav input[type=date]{min-height:44px;flex:1 1 140px;min-width:0;max-width:190px;margin-left:auto;font-size:14px;border-radius:99px;padding:0 14px}',
/* the book */
'.th-spread{display:grid;grid-template-columns:minmax(0,1fr);touch-action:pan-y}',
'.th-page{position:relative;padding:24px 20px 20px 36px;min-height:320px;background-image:linear-gradient(90deg,transparent 24px,var(--th-rule) 24px,var(--th-rule) 25px,transparent 25px)}',
'.th-page.prev{display:none}',
'@media (min-width:1100px){.th-wide .th-spread{grid-template-columns:1fr 1fr}.th-wide .th-page.prev{display:block;border-radius:8px 0 0 8px;box-shadow:var(--th-shadow),inset -18px 0 22px -18px rgba(0,0,0,.28)}.th-wide .th-page.cur{border-radius:0 8px 8px 0;box-shadow:var(--th-shadow),inset 18px 0 22px -18px rgba(0,0,0,.28)}.th-wide .th-page{min-height:420px;padding:32px 36px 26px 48px;background-image:linear-gradient(90deg,transparent 34px,var(--th-rule) 34px,var(--th-rule) 35px,transparent 35px)}}',
'.th-date{font:600 clamp(26px,6.4vw,34px)/1.1 var(--font-display);font-variant-numeric:lining-nums;margin:0;letter-spacing:.005em}',
'.th-ds{font:600 12px/1.2 var(--font-body);font-variant:all-small-caps;letter-spacing:.16em;color:var(--th-mute);margin:6px 0 4px}',
'.th-none{font:italic 500 21px/1.4 var(--font-display);color:var(--th-mute);margin:28px 0 20px}',
/* an entry */
'.th-e{padding:6px 0 12px;border-bottom:1px solid var(--th-hair)}.th-e:last-child{border-bottom:0}',
'.th-eh{display:flex;align-items:center;gap:8px;min-height:44px}',
'.th-eh .k{font-size:18px;line-height:1}',
'.th-eh .kl,.th-eh time{font:600 12px/1 var(--font-body);font-variant:all-small-caps;letter-spacing:.14em;color:var(--th-mute)}',
'.th-eh .sp{flex:1}','.th-eh time{white-space:nowrap}','@media (max-width:430px){.th-list .th-eh .kl{display:none}}',
'.th-ib{width:44px;height:44px;border:0;background:none;color:var(--th-mute);font-size:18px;line-height:1;cursor:pointer;border-radius:10px;display:inline-grid;place-items:center;padding:0}',
'.th-ib[aria-pressed=false]{filter:grayscale(1);opacity:.45}',
'.th-ib.more{font:700 22px/1 var(--font-body);letter-spacing:0}',
'.th-tx{font:italic 500 23px/1.45 var(--font-display);margin:0;overflow-wrap:anywhere;color:var(--th-ink)}',
'.th-ht{font-style:normal;font:600 .66em var(--font-body);letter-spacing:.02em;color:var(--th-tag)}',
'.th-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
'.th-tag{font:600 12px/1 var(--font-body);color:var(--th-tag);background:var(--th-tint);border-radius:99px;padding:6px 10px}',
'.th-task{font:600 12px/1 var(--font-body);color:var(--th-mute);border:1px solid var(--th-hair);border-radius:99px;padding:5px 10px}',
/* list */
'.th-filters{display:flex;gap:0 2px;overflow-x:auto;scrollbar-width:none;margin:0 -6px;padding:0 6px}',
'.th-filters::-webkit-scrollbar{display:none}',
'.th-filters .th-chip{flex:none;color:var(--fg)}.th-filters .th-chip:before{border-color:var(--line2,rgba(255,255,255,.2))}',
'.th-filters .th-chip[aria-pressed=true]{color:var(--bg,#0b0c0c)}.th-filters .th-chip[aria-pressed=true]:before{background:var(--fg,#f0ebe0);border-color:var(--fg,#f0ebe0)}',
'.th .th-q{min-height:44px;border-radius:99px;padding:0 18px;font-size:16px;width:100%}',
'.th-list .th-e .th-eh time:after{content:""}',
'.th-list{padding:12px 20px 8px 20px}',
'.th-day{font:600 12px/1 var(--font-body);font-variant:all-small-caps;letter-spacing:.14em;color:var(--th-mute)}',
'.th-count{font:12px var(--font-body);color:var(--mute);margin:0}',
/* hide */
'.th-hide .th-tx,.th-hide .th-tags,.th-hide .th-slip b,.th-hide .th-rv-t,.th-hide .th-sheet-tx{filter:blur(7px);user-select:none;transition:filter .2s}',
'@media (prefers-reduced-motion:reduce){.th-hide .th-tx{transition:none}}',
'.th-sheet-tx{width:100%;min-height:140px;font-size:16px}',
'@media print{.th{display:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---- pieces ---- */
  const ico={
    eye:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeoff:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.600 5.100A9.500 9.500 0 0 1 12 5c6.400 0 10 7 10 7a17 17 0 0 1-3.200 4M6.400 6.500A17 17 0 0 0 2 12s3.600 7 10 7a9.700 9.700 0 0 0 4-.9M9.900 9.900a3 3 0 0 0 4.200 4.200"/></svg>'
  };
  function entry(e,o){
    o=o||{};const k=KD[e.kind]||KD.thought;
    const tags=(e.tags||[]).map(t=>'<span class="th-tag">#'+esc(t)+'</span>').join('')+(e.taskId?'<span class="th-task">Made into a task</span>':'');
    return '<article class="th-e" data-th-id="'+esc(e.id)+'"><div class="th-eh"><span class="k" aria-hidden="true">'+k.e+'</span><span class="kl">'+k.l+'</span><time>'+esc((o.date?shortDate(e.date)+' · ':'')+clock(e.ts))+'</time><span class="sp"></span>'+
      '<button type="button" class="th-ib" data-th="keep" data-id="'+esc(e.id)+'" aria-pressed="'+!!e.keep+'" aria-label="'+(e.keep?'Remove star':'Keep with a star')+'">⭐</button>'+
      '<button type="button" class="th-ib" data-th="pin" data-id="'+esc(e.id)+'" aria-pressed="'+!!e.pin+'" aria-label="'+(e.pin?'Unpin':'Pin to the top')+'">📌</button>'+
      '<button type="button" class="th-ib more" data-th="more" data-id="'+esc(e.id)+'" aria-label="More for this entry">⋯</button></div>'+
      '<p class="th-tx">'+body(e)+'</p>'+(tags?'<div class="th-tags">'+tags+'</div>':'')+'</article>';
  }
  function page(d,cls){
    const L=all().filter(e=>e.date===d).sort(byTime),t=todayStr();
    return '<section class="th-page '+cls+'" data-th-page="'+d+'" aria-label="'+esc(longDate(d))+'"><h3 class="th-date">'+esc(longDate(d))+'</h3>'+
      '<div class="th-ds">'+(L.length?L.length+(L.length===1?' note':' notes'):d===t?'Today':'')+(L.length&&d===t?' · today':'')+'</div>'+
      (L.length?L.map(e=>entry(e)).join(''):'<p class="th-none">'+(d===t?'Nothing written today yet.':'Nothing written on this day.')+'</p>')+'</section>';
  }
  function capture(){
    const draft=ls('th.draft')||'',kind=S.manual&&S.kind?S.kind:thGuess(draft),sp=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
    return '<section class="th-card th-cap" data-th="cap"><label class="th-ask" for="th-text">What’s on your mind?</label>'+
      '<textarea id="th-text" class="th-in" rows="3" maxlength="4000" placeholder="A thought, an idea, what you’re trying to do. Add #tags if you like.">'+esc(draft)+'</textarea>'+
      '<div class="th-kinds" role="group" aria-label="Kind">'+TH_KINDS.map(k=>'<button type="button" class="th-chip" data-th="kind" data-v="'+k[0]+'" aria-pressed="'+(kind===k[0])+'"><span>'+k[1]+' '+k[2]+'</span></button>').join('')+'</div>'+
      '<div class="th-acts">'+(sp?'<button type="button" class="th-btn" data-th="mic" aria-label="Dictate with the microphone" aria-pressed="false">🎤</button>':'')+
      '<button type="button" class="th-btn pri" data-th="save">Save</button><p class="th-hint">Mac: Wispr shortcut · iPhone: Wispr keyboard · Cmd/Ctrl+Enter saves</p></div></section>';
  }
  function remember(){
    const t=todayStr(),pins=all().filter(e=>e.pin).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,3);
    const days=[[addDays(t,-7),'A week ago'],[backMonths(t,1),'A month ago'],[backMonths(t,12),'A year ago']];
    const seen={};const otd=[];
    days.forEach(([d,l])=>{if(seen[d])return;seen[d]=1;all().filter(e=>e.date===d).sort(byTime).forEach(e=>otd.push({e,l}))});
    const rv=revisit();
    const slip=(e,sub)=>'<button type="button" class="th-slip" data-th="goto" data-d="'+esc(e.date)+'"><i aria-hidden="true">'+(KD[e.kind]||KD.thought).e+'</i><span><b>'+esc(shown(e).slice(0,140))+'</b><small>'+esc(sub)+'</small></span></button>';
    const parts=[];
    if(pins.length)parts.push('<section class="th-card" data-th="pinned"><div class="th-lbl">Pinned</div><div class="th-slips">'+pins.map(e=>slip(e,shortDate(e.date))).join('')+'</div></section>');
    if(otd.length)parts.push('<section class="th-card" data-th="otd"><div class="th-lbl">On this day</div><div class="th-slips">'+otd.map(x=>slip(x.e,x.l+' · '+shortDate(x.e.date))).join('')+'</div></section>');
    if(rv)parts.push('<section class="th-card th-rv" data-th="revisit" data-id="'+esc(rv.id)+'"><div class="th-lbl">Revisit an idea</div><p class="th-rv-t">💡 '+esc(shown(rv).slice(0,220))+'</p><small>From '+esc(shortDate(rv.date))+'</small><div class="th-acts"><button type="button" class="th-btn pri" data-th="rvtask" data-id="'+esc(rv.id)+'">Make it a task</button><button type="button" class="th-btn quiet" data-th="rvdone" data-id="'+esc(rv.id)+'">Done with it</button></div></section>');
    return parts.length?'<div class="th-rem">'+parts.join('')+'</div>':'';
  }
  function book(){
    const d=sel(),t=todayStr();
    const nav='<div class="th-nav"><button type="button" class="th-jb" data-th="prev" aria-label="Previous day">‹</button><button type="button" class="th-jb" data-th="next" aria-label="Next day"'+(d>=t?' disabled':'')+'>›</button>'+(d!==t?'<button type="button" class="th-jb txt" data-th="today">Today</button>':'')+
      '<input type="date" data-th="jump" value="'+d+'" max="'+t+'" aria-label="Jump to a date"></div>';
    return nav+'<div class="th-spread" data-th="spread">'+page(addDays(d,-1),'prev')+page(d,'cur')+'</div>';
  }
  function listView(){
    const f=S.f,q=S.q.trim().toLowerCase();
    const A=all();const cnt={};A.forEach(e=>(e.tags||[]).forEach(x=>cnt[x]=(cnt[x]||0)+1));
    const tags=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(a<b?-1:1)).slice(0,10);if(f.tag&&!tags.includes(f.tag))tags.unshift(f.tag);
    const chip=(act,v,lab,on)=>'<button type="button" class="th-chip" data-th="'+act+'" data-v="'+esc(v)+'" aria-pressed="'+!!on+'"><span>'+lab+'</span></button>';
    const filt='<div class="th-filters" role="group" aria-label="Filter">'+chip('fkind','','All',!f.kind&&!f.keep&&!f.pin&&!f.tag)+TH_KINDS.map(k=>chip('fkind',k[0],k[1]+' '+k[2],f.kind===k[0])).join('')+chip('fkeep','1','⭐ Kept',f.keep)+chip('fpin','1','📌 Pinned',f.pin)+tags.map(x=>chip('ftag',x,'#'+esc(x),f.tag===x)).join('')+'</div>';
    let L=A.filter(e=>(!f.kind||e.kind===f.kind)&&(!f.keep||e.keep)&&(!f.pin||e.pin)&&(!f.tag||(e.tags||[]).includes(f.tag))&&(!q||String(e.text||'').toLowerCase().includes(q)||(e.tags||[]).some(x=>x.includes(q.replace(/^#/,'')))));
    L.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));
    const n=L.length;L=L.slice(0,300);
    return '<input type="search" class="th-q" data-th="q" value="'+esc(S.q)+'" placeholder="Search your thoughts and tags" aria-label="Search thoughts" autocomplete="off">'+filt+
      '<p class="th-count" data-th="count">'+n+(n===1?' entry':' entries')+(n>L.length?', showing the newest '+L.length:'')+' <button type="button" class="th-btn quiet" data-th="copyall" style="min-height:44px;margin-left:8px">Copy as text</button></p>'+
      '<section class="th-card th-list" data-th="list">'+(L.length?L.map(e=>entry(e,{date:1})).join(''):'<p class="th-none">'+(A.length?'Nothing matches.':'Nothing written yet.')+'</p>')+'</section>';
  }

  window.vThoughts=function(){
    addStyle();
    const ta=document.getElementById('th-text'),had=!!ta&&document.activeElement===ta,pos=ta?ta.selectionStart:0;
    const m=mode(),hide=hidden(),wide=S.view==='book';
    const bar='<div class="th-bar">'+subNav([['book','Book'],['list','List']],S.view,'thview')+
      '<button type="button" class="btn" data-th="mode" aria-label="Switch reading mode">'+(m==='night'?'Day':'Night')+'</button>'+
      '<button type="button" class="btn" data-th="hide" aria-pressed="'+hide+'" aria-label="'+(hide?'Show text':'Hide text')+'">'+(hide?ico.eyeoff:ico.eye)+(hide?'Show':'Hide')+'</button></div>';
    const html='<div class="th th-'+m+(wide?' th-wide':'')+(hide?' th-hide':'')+'" data-th="root">'+bar+capture()+remember()+(S.view==='list'?listView():book())+'</div>';
    setTimeout(()=>{
      const x=document.getElementById('th-text');if(!x)return;
      if(S.autofocus){S.autofocus=false;if(innerWidth>=860&&matchMedia('(hover:hover) and (pointer:fine)').matches){try{x.focus({preventScroll:true});x.setSelectionRange(x.value.length,x.value.length)}catch(e){}}}
      else if(had){try{x.focus({preventScroll:true});x.setSelectionRange(pos,pos)}catch(e){}}
    },0);
    return html;
  };

  /* ---- actions ---- */
  const root=()=>document.querySelector('.th[data-th=root]');
  const find=id=>state.entries.find(e=>e.id===id&&e.type==='thought');
  function save(){
    const ta=document.getElementById('th-text');if(!ta)return;const text=ta.value.trim();
    if(!text){try{ta.focus()}catch(e){}return}
    const doc=thDoc(text,S.manual&&S.kind?S.kind:thGuess(text),todayStr());
    const id=uid();state.entries.push({id,...doc,ts:Date.now()});wSet('entries',id);
    ls('th.draft',null);S.kind='';S.manual=false;S.date=todayStr();
    toast('Saved to your notebook',{undo:()=>{delEntry(id)}});render();
  }
  function patch(id,p){updateEntry(id,p)}
  function menu(id){
    const e=find(id);if(!e)return;
    sheet('<h2>'+(KD[e.kind]||KD.thought).e+' '+esc((KD[e.kind]||KD.thought).l)+'<small>'+esc(shortDate(e.date))+'</small></h2><p class="muted th-sheet-tx" style="min-height:0;font-size:14px;margin:0 0 12px;max-height:5.6em;overflow:hidden">'+esc(shown(e).slice(0,200))+'</p>'+
      '<div class="stack"><button class="btn" data-th="edit" data-id="'+esc(id)+'">Edit</button><button class="btn" data-th="task" data-id="'+esc(id)+'">Make it a task</button><button class="btn" data-th="kinds" data-id="'+esc(id)+'">Change kind</button>'+
      '<button class="btn ghost" data-th="del" data-id="'+esc(id)+'" style="color:var(--bad)">Delete</button><button class="btn ghost" data-act="sheetclose">Close</button></div>');
  }
  function task(id){
    const e=find(id);if(!e)return;
    taskSheet('',{title:shown(e).replace(/\s+/g,' ').slice(0,140)});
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
  function editSheet(id){
    const e=find(id);if(!e)return;
    sheet('<h2>Edit</h2><div class="stack"><label class="fld"><span>Your words</span><textarea id="th-edit" class="th-sheet-tx" rows="6" maxlength="4000" style="font-size:16px">'+esc(e.text||'')+'</textarea></label>'+
      '<div class="row"><button class="btn pri" data-th="editsave" data-id="'+esc(id)+'">Save</button><button class="btn" data-act="sheetclose">Cancel</button></div></div>');
  }
  function kindSheet(id){
    const e=find(id);if(!e)return;
    sheet('<h2>Change kind</h2><div class="stack">'+TH_KINDS.map(k=>'<button class="btn'+(e.kind===k[0]?' pri':'')+'" data-th="setkind" data-id="'+esc(id)+'" data-v="'+k[0]+'">'+k[1]+' '+k[2]+'</button>').join('')+'<button class="btn ghost" data-act="sheetclose">Cancel</button></div>');
  }
  function del(id){
    const e=find(id);if(!e)return;const snap=JSON.parse(JSON.stringify(e));
    closeSheet();delEntry(id);
    toast('Deleted',{undo:()=>{if(!state.entries.some(x=>x.id===snap.id)){state.entries.push(snap);wSet('entries',snap.id);scheduleRender()}}});
  }
  function copyAll(){
    const L=all().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.ts||0)-(b.ts||0));
    const txt=L.map(e=>longDate(e.date)+' · '+clock(e.ts)+' · '+(KD[e.kind]||KD.thought).l+(e.keep?' · kept':'')+'\n'+e.text).join('\n\n');
    const ok=()=>toast('Copied '+L.length+' entries',{noUndo:true}),fail=()=>toast('Copy was blocked by the browser',{noUndo:true});
    try{navigator.clipboard.writeText(txt).then(ok,fail)}catch(e){fail()}
  }
  let rec=null;
  function mic(btn){
    if(rec){try{rec.stop()}catch(e){}return}
    const Sr=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Sr)return;const ta=document.getElementById('th-text');if(!ta)return;
    const r=new Sr();r.lang='en-IN';r.interimResults=true;r.continuous=false;
    const base=ta.value+(ta.value&&!/\s$/.test(ta.value)?' ':'');
    r.onresult=ev=>{let x='';for(let i=0;i<ev.results.length;i++)x+=ev.results[i][0].transcript;ta.value=base+x;draftInput(ta)};
    const end=()=>{rec=null;btn.setAttribute('aria-pressed','false');btn.textContent='🎤'};r.onend=end;r.onerror=end;
    try{r.start();rec=r;btn.setAttribute('aria-pressed','true');btn.textContent='⏹'}catch(e){rec=null}
  }
  function draftInput(ta){
    ls('th.draft',ta.value);
    if(!S.manual){const g=thGuess(ta.value);document.querySelectorAll('.th-cap [data-th=kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===g)))}
  }
  const go=n=>{S.date=addDays(sel(),n);if(S.date>todayStr())S.date=todayStr();scheduleRender()};

  document.addEventListener('click',ev=>{
    const tab=ev.target.closest&&ev.target.closest('[data-act=tab][data-v=thoughts]');if(tab)S.autofocus=true;
    const sv=ev.target.closest&&ev.target.closest('[data-act=thview]');if(sv){S.view=sv.dataset.v==='list'?'list':'book';render();return}
    const t=ev.target.closest&&ev.target.closest('[data-th]');if(!t||t.tagName==='INPUT'||t.tagName==='TEXTAREA')return;
    const a=t.dataset.th,id=t.dataset.id;
    if(a==='save')save();
    else if(a==='kind'){S.kind=t.dataset.v;S.manual=true;document.querySelectorAll('.th-cap [data-th=kind]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)))}
    else if(a==='mic')mic(t);
    else if(a==='prev')go(-1);else if(a==='next')go(1);else if(a==='today'){S.date='';scheduleRender()}
    else if(a==='goto'){S.view='book';S.date=t.dataset.d;scheduleRender();window.scrollTo(0,document.body.scrollHeight>2000?600:400)}
    else if(a==='mode'){const n=mode()==='night'?'day':'night';ls('pp-mode',n);render()}
    else if(a==='hide'){ls('th.hide',hidden()?null:'1');render()}
    else if(a==='keep'){const e=find(id);if(e)patch(id,{keep:!e.keep})}
    else if(a==='pin'){const e=find(id);if(!e)return;if(!e.pin&&all().filter(x=>x.pin).length>=3){toast('3 pins is the limit. Unpin one first.',{noUndo:true});return}patch(id,{pin:!e.pin})}
    else if(a==='more')menu(id);
    else if(a==='edit')editSheet(id);
    else if(a==='editsave'){const x=document.getElementById('th-edit'),tx=x?x.value.trim():'';if(!tx)return;patch(id,{text:tx.slice(0,4000),tags:thTags(tx)});closeSheet();toast('Saved',{noUndo:true})}
    else if(a==='task')task(id);
    else if(a==='kinds')kindSheet(id);
    else if(a==='setkind'){patch(id,{kind:t.dataset.v});closeSheet()}
    else if(a==='del')del(id);
    else if(a==='rvtask')task(id);
    else if(a==='rvdone'){patch(id,{reviewed:true});revisitDone();toast('Marked as reviewed',{noUndo:true})}
    else if(a==='fkind'){S.f={kind:t.dataset.v,keep:false,pin:false,tag:''};S.q='';render()}
    else if(a==='fkeep'){S.f.keep=!S.f.keep;render()}
    else if(a==='fpin'){S.f.pin=!S.f.pin;render()}
    else if(a==='ftag'){S.f.tag=S.f.tag===t.dataset.v?'':t.dataset.v;render()}
    else if(a==='copyall')copyAll();
  });
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t||!t.dataset)return;
    if(t.id==='th-text')draftInput(t);
    else if(t.dataset.th==='q'){
      S.q=t.value;const pos=t.selectionStart;render();
      setTimeout(()=>{const q=document.querySelector('.th [data-th=q]');if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}},0);
    }
  });
  document.addEventListener('change',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.th==='jump'&&validYmd(t.value)){S.date=t.value>todayStr()?todayStr():t.value;render()}});
  document.addEventListener('keydown',ev=>{
    const t=ev.target;
    if(ev.key==='Enter'&&(ev.metaKey||ev.ctrlKey)&&t&&t.id==='th-text'){ev.preventDefault();save();return}
    if((ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return;
    if(state.view!=='thoughts'||S.view!=='book')return;
    if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
    if(document.querySelector('#layer .sheet')||document.getElementById('paper'))return;
    ev.preventDefault();go(ev.key==='ArrowLeft'?-1:1);
  });
  /* swipe a page: right turns back a day, left turns forward */
  let tx=null;
  document.addEventListener('touchstart',ev=>{const s=ev.target.closest&&ev.target.closest('.th-spread');tx=s&&ev.touches.length===1?{x:ev.touches[0].clientX,y:ev.touches[0].clientY}:null},{passive:true});
  document.addEventListener('touchend',ev=>{
    if(!tx)return;const c=ev.changedTouches[0],dx=c.clientX-tx.x,dy=c.clientY-tx.y;tx=null;
    if(Math.abs(dx)>60&&Math.abs(dy)<45&&Math.abs(dx)>Math.abs(dy)*1.6)go(dx>0?-1:1);
  },{passive:true});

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
