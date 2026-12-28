/* Search layer: one search over everything stored on this device (nothing is sent anywhere).
   A magnifier button is added to the top bar at run time; "/" or Ctrl/Cmd+K opens a full-height sheet.
   The index is built when the sheet opens, from state.* only. Private habits, hidden Thoughts and hidden money amounts stay hidden.
   Loaded last; touches no other layer. */
(function(){
  if(window.__ldSearch||typeof state==='undefined'||typeof render!=='function')return;
  window.__ldSearch=1;
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var GROUPS=[['places','Go to'],['meals','Meals'],['usual','Usual meals'],['water','Water'],['money','Money'],['poker','Poker'],['thoughts','Thoughts'],['tasks','Tasks'],['deadlines','Deadlines and exams'],['notes','Notes'],['study','Study'],['exercise','Exercises'],['body','Body'],['career','Career']];
  var GL={};GROUPS.forEach(function(g){GL[g[0]]=g[1]});
  var RKEY='ld.search.recent',MAXG=8;
  var S={open:false,q:'',docs:[],hits:[],exp:{},opener:null,timer:0,built:0};

  function E(s){return typeof esc==='function'?esc(s):String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function isDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)}
  function dWords(d){if(!isDate(d))return '';var m=+d.slice(5,7)-1,n=+d.slice(8);return n+' '+MON[m]+' '+MONF[m]+' '+d.slice(0,4)+' '+d}
  function dShort(d){if(!isDate(d))return '';var m=+d.slice(5,7)-1,n=+d.slice(8),y=+d.slice(0,4),cy=+String(typeof todayStr==='function'?todayStr():'').slice(0,4);return n+' '+MON[m]+(y&&y!==cy?' '+y:'')}
  function money(a){if(state.moneyHide)return '₹ ••••';var n=+a;if(!isFinite(n))return '';return '₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})}
  function amtWords(a){if(state.moneyHide)return '';var n=+a;if(!isFinite(n))return '';var r=Math.round(n);return String(Math.abs(n))+(Math.abs(n)!==Math.abs(r)?' '+Math.abs(r):'')}
  function acctName(id){try{var a=C().accounts.find(function(x){return x.id===id});return a?a.name:''}catch(e){return ''}}
  function plain(s){return String(s==null?'':s).replace(/\s+/g,' ').trim()}
  function lc(s){return plain(s).toLowerCase()}
  function thoughtsHidden(){return lsGet('th.hide')==='1'}

  /* ---------- index ---------- */
  function add(out,o){o.h=lc([o.t,o.x,o.kw,amtWords(o.a),dWords(o.d)].join(' '));out.push(o)}
  function build(){
    var out=[],ents=state.entries||[],days=state.days||{},cfg={};
    try{cfg=C()}catch(e){}
    var i,e,wat={};
    /* places */
    places().forEach(function(p){out.push({g:'places',t:p.t,s:p.s,h:lc(p.t+' '+p.kw),go:p.go,call:p.call,sc:p.sc||0,place:1})});
    for(i=0;i<ents.length;i++){
      e=ents[i];if(!e||!e.type)continue;
      var ty=e.type,d=e.date,go;
      if(ty==='meal'){
        add(out,{g:'meals',t:plain(e.name)||'Meal',s:[dShort(d),Math.round(+e.kcal||0)+' kcal',plain(e.portion)].filter(Boolean).join(' · '),x:e.portion+' '+(e.kcal||'')+' kcal',d:d,ts:e.ts,id:e.id,go:{view:'fuel',date:d}});
      }else if(ty==='water'){
        if(isDate(d))wat[d]=(wat[d]||0)+(+e.ml||0);
      }else if(ty==='txn'||ty==='owe'||ty==='debt'||ty==='repay'||ty==='paid'||ty==='adjust'){
        var kind=ty==='txn'?(e.kind==='income'?'Income':e.kind==='transfer'?'Transfer':'Expense'):ty==='owe'?'They owe you':ty==='debt'?'You owe':ty==='repay'?'Paid you back':ty==='paid'?'You paid':'Balance check-in';
        var title=plain(e.note)||(ty==='txn'?(plain(e.category)||kind):ty==='adjust'?'Balance check-in':kind+(e.person?' · '+e.person:''));
        add(out,{g:'money',t:title,s:[dShort(d),money(e.amount),acctName(e.account)||plain(e.person),ty==='txn'?plain(e.category):kind].filter(Boolean).join(' · '),x:[kind,e.category,e.person,acctName(e.account),e.account].join(' '),a:e.amount,d:d,ts:e.ts,id:e.id,go:{view:'money',mm:(ty==='txn'||ty==='adjust')?'list':'people',date:d}});
      }else if(ty==='poker'||ty==='bet'||ty==='pktab'||ty==='pkbal'){
        var pt,ps,pa;
        if(ty==='poker'){pa=(+e.cashout||0)-(+e.buyin||0);pt=plain(e.note)||'Poker session';ps=[dShort(d),money(pa)+' net',e.hours?e.hours+' h':''].filter(Boolean).join(' · ')}
        else if(ty==='bet'){pa=(+e.ret||0)-(+e.stake||0);pt=plain(e.note)||('Bet'+(e.game&&e.game!=='poker'?' · '+e.game:''));ps=[dShort(d),money(pa)+' net'].join(' · ')}
        else if(ty==='pktab'){pa=e.amount;pt=plain(e.note)||('Table entry'+(e.who?' · '+e.who:''));ps=[dShort(d),money(pa),tableName(e.table)].filter(Boolean).join(' · ')}
        else{pa=e.amount;pt='Balance with '+plain(e.person);ps=[dShort(d),money(pa)].join(' · ')}
        add(out,{g:'poker',t:pt,s:ps,x:'poker gambling '+[e.who,e.person,e.game,tableName(e.table)].join(' '),a:pa,d:d,ts:e.ts,id:e.id,go:{view:'money',mm:'poker',date:d}});
      }else if(ty==='thought'){
        if(thoughtsHidden())continue;
        var tx=plain(e.text);
        add(out,{g:'thoughts',t:tx.length>110?tx.slice(0,107)+'…':tx,s:[dShort(d),plain(e.kind)].filter(Boolean).join(' · '),x:tx,d:d,ts:e.ts,id:e.id,go:{view:'thoughts',date:d,th:1}});
      }
    }
    /* water: one line per day (running total plus any older per-sip entries) */
    Object.keys(days).forEach(function(k){var v=+(days[k]||{}).water||0;if(v)wat[k]=(wat[k]||0)+v});
    Object.keys(wat).forEach(function(k){if(wat[k]>0)add(out,{g:'water',t:'Water · '+(wat[k]/1000).toFixed(wat[k]%100?2:1).replace(/\.0$/,'')+' L',s:[dShort(k),wat[k]+' ml'].join(' · '),x:'water drink '+wat[k]+' ml',d:k,ts:0,go:{view:'fuel',date:k}})});
    /* days: notes, study minutes, body numbers, logged lifts */
    var exn=exNames();
    Object.keys(days).forEach(function(k){
      var dd=days[k];if(!dd||!isDate(k))return;
      if(plain(dd.note))add(out,{g:'notes',t:plain(dd.note).slice(0,110),s:dShort(k)+' · Day note',x:plain(dd.note),d:k,ts:0,go:{view:'today',date:k}});
      var sm=+dd.studyMin||0,cm=+dd.cfaMin||0;
      if(sm>0||cm>0)add(out,{g:'study',t:[sm>0?'Study '+sm+' min':'',cm>0?'CFA '+cm+' min':''].filter(Boolean).join(' · '),s:dShort(k)+' · Study log',x:'study cfa academics '+sm+' '+cm,d:k,ts:0,go:{view:'study',sv:'plan',date:k}});
      var bits=[];
      if(+dd.weight>0)bits.push('Weight '+dd.weight+' kg');
      if(+dd.steps>0)bits.push(dd.steps+' steps');
      if(+dd.waist>0)bits.push('Waist '+dd.waist);
      if(bits.length)add(out,{g:'body',t:bits.join(' · '),s:dShort(k)+' · Body log',x:'weight steps waist body',d:k,ts:0,go:{view:'progress',pv:'body',date:k}});
      var L=dd.lifts;
      if(L&&typeof L==='object')Object.keys(L).forEach(function(id){
        var arr=L[id];if(!arr||!arr.length)return;
        var top=arr.reduce(function(a,b){return (+b.w>+a.w||(+b.w===+a.w&&+b.r>+a.r))?b:a});
        var nm=exn[id]||id.replace(/-/g,' ');
        add(out,{g:'exercise',t:nm,s:[dShort(k),arr.length+' set'+(arr.length===1?'':'s'),+top.w>0?'top '+top.w+' kg × '+top.r:''].filter(Boolean).join(' · '),x:'lift workout sets '+(+top.w||''),d:k,ts:0,go:{view:'train',date:k}});
      });
    });
    /* usual meals */
    (cfg.mealTpl||[]).forEach(function(m){
      if(!m||!m.name)return;
      var its=m.items||[],kc=0;its.forEach(function(x){kc+=+x.kcal||0});
      out.push({g:'usual',t:plain(m.name),s:its.length+' item'+(its.length===1?'':'s')+' · '+Math.round(kc)+' kcal',h:lc(m.name+' usual meal '+its.map(function(x){return x.name}).join(' ')+' '+Math.round(kc)),go:{view:'fuel',scroll:'[data-usual]'}});
    });
    /* exercise library */
    try{if(typeof CUE_LIST!=='undefined')CUE_LIST.forEach(function(c){out.push({g:'exercise',t:c[0],s:'Exercise library · '+plain(c[1]),h:lc(c[0]+' '+c[1]+' exercise library'),go:{view:'train',lib:1,scroll:'[data-act="cue"][data-id="'+slugOf(c[0])+'"]'}})})}catch(e){}
    /* tasks */
    (state.todos||[]).forEach(function(t){
      if(!t||!plain(t.title))return;
      add(out,{g:'tasks',t:plain(t.title),s:['Task',t.done?'done':'open',t.due?'due '+dShort(t.due):'',t.pri&&t.pri!=='med'?t.pri+' priority':''].filter(Boolean).join(' · '),x:'task todo '+(t.done?'done':'open')+' '+(t.q||''),d:isDate(t.due)?t.due:'',ts:0,id:t.id,go:{view:'study',sv:'tasks'}});
    });
    /* deadlines and exams */
    try{if(typeof acadList==='function')acadList().forEach(function(a){
      var cn=(typeof COURSES!=='undefined'&&COURSES[a.c])||'';
      add(out,{g:'deadlines',t:plain(a.t),s:[a.d?dShort(a.d):'',plain(a.k),cn,a.done?'done':''].filter(Boolean).join(' · '),x:[a.k,cn,'deadline exam'].join(' '),d:isDate(a.d)?a.d:'',ts:0,id:a.id,go:{view:'study',sv:'exams'}});
    })}catch(e){}
    /* study notes from the Scribe */
    try{if(window.LD&&LD.list){(LD.list('notes')||[]).forEach(function(r){
      if(!r||typeof r.md!=='string')return;
      var base=String(r.path||'').split('/').pop().replace(/\.md$/i,''),m=/^(\d{4}-\d{2}-\d{2})\s+(.*)$/.exec(base),title=plain(r.title)||(m?m[2]:base);
      var o={g:'notes',t:title,s:[m?dShort(m[1]):'',plain(r.course),'Study note'].filter(Boolean).join(' · '),x:plain(r.course)+' '+r.md,d:m?m[1]:'',ts:+r.updatedAt||0,go:{view:'study',sv:'notes'}};
      /* a CFA note result opens that note */
      if(r.kind==='cfa'||String(r.course||'').toLowerCase().replace(/[^a-z0-9]/g,'')==='cfa')o.go.nk=String(r.course||'')+'|'+r.path;
      add(out,o);o.snip=r.md;
    })}}catch(e){}
    /* career records */
    var LLf=typeof LL==='function'?LL:function(){return []};
    function rec(k,fn,sv,view){LLf(k).forEach(function(r){if(!r)return;var o=fn(r);if(!o||!plain(o.t))return;o.g='career';o.id=r.id;o.go={view:view||'life',lv:sv};if(!o.d)o.d='';o.ts=0;add(out,o)})}
    rec('pipe',function(r){return {t:[r.firm,r.role].filter(Boolean).join(' · '),s:['Pipeline',plain(r.stage),r.next?'follow up '+dShort(r.next):''].filter(Boolean).join(' · '),x:r.note+' '+r.stage,d:isDate(r.next)?r.next:''}},'pipe');
    rec('contacts',function(r){return {t:plain(r.name),s:['Contact',plain(r.firm),r.last?'last '+dShort(r.last):''].filter(Boolean).join(' · '),x:r.firm+' '+r.note,d:isDate(r.last)?r.last:''}},'people');
    rec('goals',function(r){return {t:plain(r.title),s:['Goal',plain(r.q),r.pct!=null&&r.pct!==''?r.pct+'%':''].filter(Boolean).join(' · '),x:r.note+' '+r.q}},'goals');
    rec('pubs',function(r){return {t:plain(r.title),s:['Writing',plain(r.venue),plain(r.stage)].filter(Boolean).join(' · '),x:r.venue+' '+r.stage,d:isDate(r.due)?r.due:''}},'writing');
    rec('books',function(r){return {t:plain(r.title),s:['Book',plain(r.author),plain(r.stage)].filter(Boolean).join(' · '),x:r.author+' '+r.stage+' '+r.note}},'writing');
    rec('intern',function(r){return {t:plain(r.matter)||plain(r.work).slice(0,90),s:['Log',plain(r.firm),r.date?dShort(r.date):''].filter(Boolean).join(' · '),x:[r.work,r.learned,r.with,r.firm,r.skill].join(' '),d:isDate(r.date)?r.date:''}},'intern');
    rec('nw',function(r){return {t:'Net worth snapshot',s:[r.date?dShort(r.date):'',state.moneyHide?'':'assets '+money(r.assets)].filter(Boolean).join(' · '),x:'net worth assets debts '+r.note,d:isDate(r.date)?r.date:''}},'goals');
    rec('renew',function(r){return {t:plain(r.name),s:['Renewal',r.date?dShort(r.date):'',money(r.amount)].filter(Boolean).join(' · '),x:r.note,a:r.amount,d:isDate(r.date)?r.date:''}},'goals');
    rec('marks',function(r){return {t:plain(r.name)||'Marks',s:[plain(r.course),r.got+' / '+r.of,r.date?dShort(r.date):''].filter(Boolean).join(' · '),x:'marks grade '+r.got,d:isDate(r.date)?r.date:''}},'',null);
    rec('mocks',function(r){return {t:'Mock '+(r.score!=null?r.score+'%':''),s:['CFA mock',r.date?dShort(r.date):'',plain(r.note)].filter(Boolean).join(' · '),x:'cfa mock '+r.note,d:isDate(r.date)?r.date:''}},'',null);
    /* marks and mocks live in Study, not Career */
    out.forEach(function(o){if(o.g==='career'&&o.go&&o.go.lv===''){o.go={view:'study',sv:/^Mock/.test(o.t)?'cfa':'exams'}}});
    return out;
  }
  function tableName(id){try{var t=(typeof PKT==='function'?PKT():C().pkTables||[]).find(function(x){return x.id===id});return t?t.name:''}catch(e){return ''}}
  function slugOf(s){return typeof slug==='function'?slug(s):String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  function exNames(){var m={};try{if(typeof CUE_LIST!=='undefined')CUE_LIST.forEach(function(c){m[slugOf(c[0])]=c[0]})}catch(e){}try{var n=C().exNames||{};Object.keys(n).forEach(function(k){if(typeof n[k]==='string')m[k]=n[k]})}catch(e){}return m}

  /* places: sections, sub-tabs and settings */
  function places(){
    var P=[];
    function p(t,kw,go,call){P.push({t:t,kw:kw||'',s:'Go there',go:go,call:call})}
    p('Today','home day habits',{view:'today'});
    p('Progress','week body habits money more stats',{view:'progress'});
    [['week','Week'],['body','Body'],['habits','Habits'],['money','Money'],['more','More']].forEach(function(x){p('Progress › '+x[1],'progress',{view:'progress',pv:x[0]})});
    p('Train','workout gym lifts exercise',{view:'train'});
    p('Exercise library','exercises form cues train gym',{view:'train',lib:1,scroll:'#exlib,[data-act="lib"]'});
    p('Fuel','food meals calories protein eat nutrition',{view:'fuel'});
    p('Usual meals','fuel one tap saved meals',{view:'fuel',scroll:'[data-usual]'});
    p('Money','spend spending balance',{view:'money',mm:'spend'});
    [['spend','Overview',''],['list','Spending','expenses transactions'],['people','People','owed owe splits friends'],['poker','Poker','gambling games cards bets tables'],['trading','Trading','practice pretend paper strategies equity etf'],['manage','Manage','accounts categories limit']].forEach(function(x){p('Money › '+x[1],'money '+x[2],{view:'money',mm:x[0]})});
    p('Study','exams courses revision',{view:'study'});
    [['plan','Plan'],['exams','Exams'],['cfa','CFA'],['tasks','Tasks'],['revise','Revise'],['notes','Notes']].forEach(function(x){p('Study › '+x[1],'study',{view:'study',sv:x[0]})});
    p('Career','firms internships',{view:'life'});
    [['pipe','Pipeline','applications firms'],['people','People','contacts network'],['writing','Writing','publications books'],['goals','Goals','net worth renewals'],['intern','Log','internship work log']].forEach(function(x){p('Career › '+x[1],'career '+x[2],{view:'life',lv:x[0]})});
    p('Calendar','month planner dates schedule agenda',{view:'cal'});
    p('Thoughts','notebook ideas journal',{view:'thoughts'});
    p('Thoughts › List','notebook filter search',{view:'thoughts',thv:'list'});
    p('Widgets','widget view',{view:'widget'});
    p('Menu and settings','settings preferences',null,'settingsSheet');
    p('Appearance','look scene wallpaper motion cards theme',null,'appearanceSheet');
    p('Data and backup','export import download json day ends',null,'dataSheet');
    p('Hide money amounts','privacy mask',null,'settingsSheet');
    p('Hide private habit names','privacy mask',null,'settingsSheet');
    p('Exam mode','settings',null,'settingsSheet');
    p('Doubts chats','cfa law doubt ask claude chat link settings',null,'doubtChatsSheet');
    return P.filter(function(x){return x.go||typeof window[x.call]==='function'});
  }

  /* ---------- matching ---------- */
  var DATE_A=/(?:^|\s)(\d{1,2})(?:st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+(20\d\d))?(?=\s|$)/;
  var DATE_B=/(?:^|\s)(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?(?=\s|$)/;
  var DATE_I=/(?:^|\s)(20\d\d-\d{2}-\d{2})(?=\s|$)/;
  function parseQ(raw){
    var q=' '+lc(raw).replace(/(\d),(?=\d{3}\b)/g,'$1')+' ',df=null,m;
    if((m=DATE_I.exec(q))){df={iso:m[1]};q=q.replace(m[0],' ')}
    else if((m=DATE_A.exec(q))){df={m:MON.map(function(x){return x.toLowerCase()}).indexOf(m[2]),d:+m[1],y:m[3]||''};q=q.replace(m[0],' ')}
    else if((m=DATE_B.exec(q))){df={m:MON.map(function(x){return x.toLowerCase()}).indexOf(m[1]),d:+m[2],y:m[3]||''};q=q.replace(m[0],' ')}
    else if(/^\s*today\s*$/.test(q)){df={iso:todayStr()};q=q.replace(/(^|\s)today(?=\s|$)/,' ')}
    else if(/^\s*yesterday\s*$/.test(q)){df={iso:addDays(todayStr(),-1)};q=q.replace(/(^|\s)yesterday(?=\s|$)/,' ')}
    var toks=q.split(/\s+/).filter(Boolean);
    return {toks:toks,df:df};
  }
  function tokHit(h,t){
    var from=0,i,numeric=/^\d+(\.\d+)?$/.test(t);
    while((i=h.indexOf(t,from))>=0){
      if(i===0||!/[a-z0-9]/.test(h.charAt(i-1))){return true}
      if(!numeric&&t.length>=3)return true;
      from=i+1;
    }
    return false;
  }
  function match(doc,pq){
    if(pq.df){
      var d=doc.d;if(!isDate(d))return false;
      if(pq.df.iso){if(d!==pq.df.iso)return false}
      else{if(+d.slice(5,7)-1!==pq.df.m||+d.slice(8)!==pq.df.d)return false;if(pq.df.y&&d.slice(0,4)!==pq.df.y)return false}
    }
    for(var i=0;i<pq.toks.length;i++)if(!tokHit(doc.h,pq.toks[i]))return false;
    return true;
  }
  function rank(a,b){
    if(a.place||b.place||(!a.d&&!b.d)){if(a.sc!==b.sc)return a.sc-b.sc;return a.t<b.t?-1:a.t>b.t?1:0}
    var ad=a.d||'',bd=b.d||'';if(ad!==bd)return ad<bd?1:-1;
    return (b.ts||0)-(a.ts||0);
  }
  function run(raw){
    var pq=parseQ(raw);if(!pq.toks.length&&!pq.df)return null;
    var t0=pq.toks[0]||'',res={};
    S.docs.forEach(function(doc){
      if(!match(doc,pq))return;
      var lt=doc.t.toLowerCase();
      doc.sc=!t0?0:lt.indexOf(t0)===0?0:tokHit(lt,t0)?1:2;
      (res[doc.g]=res[doc.g]||[]).push(doc);
    });
    return {groups:GROUPS.filter(function(g){return res[g[0]]}).map(function(g){var l=res[g[0]];l.sort(rank);return {k:g[0],l:g[1],items:l}}),pq:pq};
  }

  /* ---------- sheet ---------- */
  var CSS='.srch-btn{position:relative}'+
  '#srch{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;background:var(--bg,#0b0c0c);color:var(--fg,#f0ebe0);font-family:var(--font-body,system-ui,sans-serif)}'+
  '#srch[hidden]{display:none}'+
  '#srch .srch-in{width:100%;max-width:640px;margin:0 auto;display:flex;flex-direction:column;height:100%;padding:max(12px,env(safe-area-inset-top)) 16px max(12px,env(safe-area-inset-bottom));box-sizing:border-box}'+
  '#srch .srch-bar{display:flex;gap:8px;align-items:center}'+
  '#srch .srch-field{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 12px;border-radius:14px;background:var(--surface2,#1a1d1b);border:1px solid var(--line2,rgba(238,234,224,.17))}'+
  '#srch .srch-field:focus-within{border-color:var(--accent,#9db39a)}'+
  '#srch input{flex:1;min-width:0;height:46px;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:16px;padding:0;-webkit-appearance:none;appearance:none}'+
  '#srch input::-webkit-search-cancel-button{display:none}'+
  '#srch .srch-x{flex:none;min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--line2,rgba(238,234,224,.17));background:transparent;color:inherit;font:inherit;font-weight:600;padding:0 14px}'+
  '#srch .srch-clr{flex:none;width:44px;height:44px;margin-right:-10px;border:0;background:transparent;color:var(--mute,#b2ad9f);font-size:20px;line-height:1}'+
  '#srch .srch-body{flex:1;overflow:auto;margin-top:12px;padding-bottom:24px;-webkit-overflow-scrolling:touch}'+
  '#srch .srch-g{margin:14px 0 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mute,#b2ad9f)}'+
  '#srch .srch-row{display:block;width:100%;min-height:52px;text-align:left;padding:8px 10px;margin:0;border:0;border-bottom:1px solid var(--line,rgba(238,234,224,.08));background:transparent;color:inherit;font:inherit;border-radius:10px}'+
  '#srch .srch-row:active,#srch .srch-row:focus-visible{background:var(--surface2,#1a1d1b);outline:0}'+
  '#srch .srch-t{display:block;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '#srch .srch-s{display:block;font-size:12.5px;color:var(--mute,#b2ad9f);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px}'+
  '#srch mark{background:rgba(var(--accent-rgb,157,179,154),.28);color:inherit;border-radius:3px;padding:0 1px}'+
  '#srch .srch-more{display:block;min-height:44px;width:100%;margin-top:4px;border:0;background:transparent;color:var(--accent2,#b9cab6);font:inherit;font-weight:600;text-align:left;padding:0 10px}'+
  '#srch .srch-note{color:var(--mute,#b2ad9f);font-size:14px;margin:24px 4px}'+
  '#srch .srch-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}'+
  '#srch .srch-chip{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--line2,rgba(238,234,224,.17));background:transparent;color:inherit;font:inherit;font-size:14px}'+
  '.srch-flash{animation:srchflash 1.8s ease-out 1}'+
  '@keyframes srchflash{0%,60%{box-shadow:0 0 0 2px var(--accent,#9db39a);background:rgba(var(--accent-rgb,157,179,154),.16)}100%{box-shadow:0 0 0 2px transparent}}'+
  '@media (prefers-reduced-motion:reduce){.srch-flash{animation:none;box-shadow:0 0 0 2px var(--accent,#9db39a)}}';
  function addStyle(){if(document.getElementById('srch-css'))return;var s=document.createElement('style');s.id='srch-css';s.textContent=CSS;document.head.appendChild(s)}

  function hl(text,toks){
    text=String(text==null?'':text);
    var ts=toks.filter(function(t){return t.length>0});
    if(!ts.length)return E(text);
    var re=new RegExp('('+ts.map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).sort(function(a,b){return b.length-a.length}).join('|')+')','gi'),out='',last=0,m;
    while((m=re.exec(text))){if(!m[0].length){re.lastIndex++;continue}out+=E(text.slice(last,m.index))+'<mark>'+E(m[0])+'</mark>';last=m.index+m[0].length}
    return out+E(text.slice(last));
  }
  function snippet(doc,toks){
    if(!doc.snip)return doc.s;
    var low=doc.snip.toLowerCase(),i=-1;
    for(var k=0;k<toks.length&&i<0;k++)i=low.indexOf(toks[k]);
    if(i<0)return doc.s;
    var a=Math.max(0,i-30),b=Math.min(doc.snip.length,i+60);
    return (a>0?'…':'')+plain(doc.snip.slice(a,b))+(b<doc.snip.length?'…':'');
  }
  function recents(){try{var r=JSON.parse(lsGet(RKEY)||'[]');return Array.isArray(r)?r.filter(function(x){return typeof x==='string'}).slice(0,6):[]}catch(e){return []}}
  function remember(q){q=plain(q);if(q.length<2)return;var r=recents().filter(function(x){return x.toLowerCase()!==q.toLowerCase()});r.unshift(q);lsSet(RKEY,JSON.stringify(r.slice(0,6)))}
  function clearRecents(){lsSet(RKEY,'[]')}

  function el(){return document.getElementById('srch')}
  function ensure(){
    var n=el();if(n)return n;
    addStyle();
    n=document.createElement('div');n.id='srch';n.hidden=true;n.setAttribute('role','dialog');n.setAttribute('aria-modal','true');n.setAttribute('aria-label','Search');
    n.innerHTML='<div class="srch-in"><div class="srch-bar"><label class="srch-field"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'+
      '<input type="search" id="srch-q" placeholder="Search meals, money, notes, tasks…" aria-label="Search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="srch-clr" data-srch="clear" aria-label="Clear search" hidden>×</button></label>'+
      '<button type="button" class="srch-x" data-srch="close">Close</button></div><div class="srch-body" id="srch-body" aria-live="polite"></div></div>';
    document.body.appendChild(n);
    var inp=n.querySelector('#srch-q');
    inp.addEventListener('input',function(){
      S.q=inp.value;n.querySelector('.srch-clr').hidden=!S.q;
      clearTimeout(S.timer);S.timer=setTimeout(function(){S.exp={};paint()},120);
    });
    inp.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'){clearTimeout(S.timer);paint();var f=n.querySelector('.srch-row');if(f&&S.q.trim())f.focus()}
      else if(ev.key==='ArrowDown'){var r=n.querySelector('.srch-row');if(r){ev.preventDefault();r.focus()}}
    });
    n.addEventListener('keydown',function(ev){
      var t=ev.target;if(!t||!t.classList||!t.classList.contains('srch-row'))return;
      if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
        var rows=[].slice.call(n.querySelectorAll('.srch-row')),i=rows.indexOf(t),j=i+(ev.key==='ArrowDown'?1:-1);
        ev.preventDefault();if(j<0)inp.focus();else if(rows[j])rows[j].focus();
      }
    });
    n.addEventListener('click',function(ev){
      var b=ev.target.closest&&ev.target.closest('[data-srch],.srch-row');if(!b)return;
      var a=b.getAttribute('data-srch');
      if(a==='close'){close();return}
      if(a==='clear'){inp.value='';S.q='';n.querySelector('.srch-clr').hidden=true;paint();inp.focus();return}
      if(a==='more'){S.exp[b.getAttribute('data-k')]=1;paint();return}
      if(a==='fill'){inp.value=b.getAttribute('data-q');S.q=inp.value;n.querySelector('.srch-clr').hidden=!S.q;paint();inp.focus();return}
      if(a==='noreact'){clearRecents();paint();return}
      if(b.classList.contains('srch-row')){pick(+b.getAttribute('data-n'))}
    });
    return n;
  }
  function paint(){
    var n=el();if(!n)return;var body=n.querySelector('#srch-body'),q=S.q.trim();
    S.hits=[];
    if(!q){
      var rc=recents();
      body.innerHTML=(rc.length?'<div class="srch-g">Recent searches</div><div class="srch-chips">'+rc.map(function(x){return '<button type="button" class="srch-chip" data-srch="fill" data-q="'+E(x)+'">'+E(x)+'</button>'}).join('')+'</div><button type="button" class="srch-more" data-srch="noreact">Clear recent searches</button>':'')+
        '<div class="srch-g">Try</div><div class="srch-chips">'+['poker','usual meals','450','5 dec','tasks'].map(function(x){return '<button type="button" class="srch-chip" data-srch="fill" data-q="'+E(x)+'">'+E(x)+'</button>'}).join('')+'</div>'+
        '<p class="srch-note">Search a word, an amount like 450, or a date like 5 dec. Everything stays on this device.</p>';
      return;
    }
    var r=run(q);
    if(!r||!r.groups.length){body.innerHTML='<p class="srch-note">Nothing found for “'+E(q)+'”.</p>';return}
    var toks=r.pq.toks,h='',total=0;
    r.groups.forEach(function(g){
      var all=g.items,show=S.exp[g.k]?all.slice(0,300):all.slice(0,MAXG);
      h+='<div class="srch-g">'+E(g.l)+(all.length>MAXG?' · '+all.length:'')+'</div>';
      show.forEach(function(d){
        var i=S.hits.push(d)-1;total++;
        h+='<button type="button" class="srch-row" data-n="'+i+'"><span class="srch-t">'+hl(d.t,toks)+'</span><span class="srch-s">'+hl(snippet(d,toks),toks)+'</span></button>';
      });
      if(all.length>show.length)h+='<button type="button" class="srch-more" data-srch="more" data-k="'+g.k+'">Show all '+all.length+'</button>';
    });
    body.innerHTML=h;
  }
  function open(){
    var n=ensure();
    if(S.open){var i=n.querySelector('#srch-q');i&&i.focus();return}
    S.opener=document.activeElement;S.open=true;
    try{S.docs=build()}catch(e){console.error(e);S.docs=[]}
    n.hidden=false;document.documentElement.style.overflow='hidden';
    var inp=n.querySelector('#srch-q');inp.value='';S.q='';S.exp={};n.querySelector('.srch-clr').hidden=true;
    paint();
    try{inp.focus()}catch(e){}
  }
  function close(){
    var n=el();if(!n||!S.open)return;
    S.open=false;n.hidden=true;document.documentElement.style.overflow='';S.docs=[];S.hits=[];
    var o=S.opener;S.opener=null;try{if(o&&o.isConnected&&o!==document.body)o.focus({preventScroll:true})}catch(e){}
  }

  /* ---------- navigation ---------- */
  function pick(i){
    var d=S.hits[i];if(!d)return;
    remember(S.q);
    close();
    try{navigate(d)}catch(e){console.error(e)}
  }
  function navigate(d){
    var g=d.go;
    if(!g){var fn=d.call&&window[d.call];if(typeof fn==='function')fn();return}
    if(g.view==='fuel'||g.view==='train')state.bodyView=g.view;
    state.view=g.view;
    if(g.mm)state.mm=g.mm;
    if(g.sv){state.studyView=g.sv;try{localStorage.setItem('ld_studyview',g.sv)}catch(e){}}
    if(g.lv){state.lifeView=g.lv;try{localStorage.setItem('ld.lifeView',g.lv)}catch(e){}}
    if(g.pv)state.progView=g.pv;
    if(g.nk){state.nCourse='_cfa';state.nOpen=g.nk;state.nQ=''}
    if(g.lib)state.libOpen=true;
    if(g.th||g.thv){state.th=state.th||{};state.th.view=g.thv||'book';if(g.th&&g.date)state.th.date=g.date}
    if(g.date&&isDate(g.date)&&g.date<=addDays(todayStr(),1))state.date=g.date;
    render();
    window.scrollTo(0,0);
    var tries=0;
    (function seek(){
      var t=null;
      if(g.scroll)t=document.querySelector(g.scroll);
      if(!t&&d.id)t=document.querySelector('[data-id="'+String(d.id).replace(/"/g,'')+'"]');
      if(t){try{t.scrollIntoView({block:'center',behavior:'auto'})}catch(e){}t.classList.remove('srch-flash');void t.offsetWidth;t.classList.add('srch-flash');setTimeout(function(){t.classList.remove('srch-flash')},2000);return}
      if(++tries<4)setTimeout(seek,120);
    })();
  }

  /* ---------- entry points ---------- */
  var ICON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  function mount(){
    addStyle();
    if(document.getElementById('srch-btn'))return;
    var bar=document.querySelector('.top-r')||document.querySelector('.top');if(!bar)return;
    var b=document.createElement('button');b.type='button';b.id='srch-btn';b.className='btn sm icon-btn srch-btn';b.setAttribute('aria-label','Search');b.title='Search (press /)';b.innerHTML=ICON;
    b.style.width='44px';b.style.height='44px';b.style.minWidth='44px';
    b.addEventListener('click',function(ev){ev.preventDefault();open()});
    var st=bar.querySelector('[data-act="settings"]');
    if(st)bar.insertBefore(b,st);else bar.appendChild(b);
  }
  function typing(t){return t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)}
  document.addEventListener('keydown',function(ev){
    if(ev.key==='Escape'&&S.open){ev.preventDefault();ev.stopPropagation();close();return}
    if((ev.key==='k'||ev.key==='K')&&(ev.metaKey||ev.ctrlKey)&&!ev.altKey){ev.preventDefault();open();return}
    if(ev.key==='/'&&!ev.metaKey&&!ev.ctrlKey&&!ev.altKey&&!S.open&&!typing(ev.target)){
      if(document.querySelector('#layer .sheet'))return;
      ev.preventDefault();open();
    }
  },true);
  mount();
  try{var top=document.querySelector('.top');if(top&&window.MutationObserver)new MutationObserver(function(){if(!document.getElementById('srch-btn'))mount()}).observe(top,{childList:true,subtree:true})}catch(e){}
  window.ldSearch={open:open,close:close};
})();
