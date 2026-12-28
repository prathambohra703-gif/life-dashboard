/* ---------- Today and Progress (design layer B1) ----------
   Overrides vToday, vProgress and dayPeriod by reassignment. Composes the existing card functions;
   keeps the reg card registry and LOOK.order / LOOK.hidden semantics. No top-level names. */
(function(){
  if(typeof vToday!=='function'||typeof secHero!=='function')return;

  /* r2: line icons replace the default emoji (a custom habit icon the user chose is kept) */
  try{
    if(typeof window.r2Icon==='function'){
      if(typeof habitRow==='function'&&typeof HICON==='object'){
        const oldHabitRow=habitRow;
        window.habitRow=function(it,d){
          const def=it&&it.icon&&it.icon===HICON[it.k]&&window.r2Icon(it.k);
          if(!def)return oldHabitRow(it,d);
          const html=oldHabitRow(Object.assign({},it,{icon:''}),d);
          return html.replace('<span class="t"><b>','<span class="t"><b><i class="hi">'+def+'</i> ');
        };
      }
      if(typeof rateCard==='function'){
        const oldRate=rateCard;
        window.rateCard=function(){
          return oldRate().replace(/(<button[^>]*data-k="(mood|sleepQ)"[^>]*data-v="(\d)"[^>]*>)[^<]*(<\/button>)/g,
            function(m,a,k,v,z){return a+window.r2Icon((k==='mood'?'mood':'sleep')+v)+z});
        };
      }
    }
  }catch(e){}

  /* small layout rules for the pieces this layer adds (tokens from design.css) */
  try{
    if(!document.getElementById('td-css')){
      const st=document.createElement('style');st.id='td-css';
      st.textContent=
        '.td-hero .sec-hero__eyebrow{color:var(--fg);opacity:.92}'+
        '.td-hero .sec-hero__chips button.pill{padding:0 14px;max-width:100%}'+
        '.td-hero .sec-hero__chips button.pill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
        '.td-hero{min-height:0;padding:var(--s4)}'+
        '.td-hero .sec-hero__title{font-size:clamp(26px,21px + 1.6vw,40px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
        '#app:has(>.td-hero) .habit-wrap{flex-wrap:wrap;row-gap:var(--s2)}#app:has(>.td-hero) .habit-wrap .t{flex:1 1 150px}#app:has(>.td-hero) .habit-wrap .t span{white-space:normal}'+
        '#app:has(>.td-hero) .hmore{background:none;color:var(--faint)}'+
        '.td-top{display:flex;align-items:center;justify-content:space-between;gap:var(--s2);min-height:44px}.td-top .sec-hero__eyebrow{min-width:0}'+
        '.td-nav{display:flex;gap:var(--s1);margin:-6px -8px -6px 0}'+
        '.td-line{margin:0;font:500 clamp(22px,18px + 1.2vw,30px)/1.15 var(--font-display);text-shadow:0 2px 16px rgba(0,0,0,.55)}'+
        '.td-quick{margin-top:var(--s2)}'+
        '.td-h{display:flex;align-items:center;gap:var(--s2);font:600 11px/1.2 var(--font-body);letter-spacing:.16em;text-transform:uppercase;color:var(--mute);margin:0 0 var(--s3)}'+
        '.td-h b{font-weight:600;letter-spacing:0;color:var(--accent);background:rgba(var(--accent-rgb),.14);border-radius:99px;padding:2px 8px}'+
        '.td-week{margin:var(--s2) 0 0;font-size:14px;line-height:1.35;color:var(--fg);opacity:.78;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(0,0,0,.6)}'+
        '.td-week+.td-week{margin-top:2px}'+
        '.td-hero .sec-hero__chips .pill.td-steps{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;color:var(--mute)}'+
        '#app>.card,#app>.grid,#app>details{margin-top:var(--s4)}'+
        '#app:has(>.td-hero) .card>h2{font:600 11px/1.2 var(--font-body);letter-spacing:.16em;text-transform:uppercase;color:var(--mute);display:flex;justify-content:space-between;align-items:baseline;gap:var(--s3)}'+
        '#app:has(>.td-hero) .card>h2 small{letter-spacing:0;text-transform:none}'+
        '.nd-row{padding:var(--s3) 0;border-top:1px solid var(--hair)}.nd-list>.nd-row:first-child{border-top:0;padding-top:0}'+
        '.nd-row .m b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal}'+
        '.nd-row .m span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;font-size:12px}'+
        '.nd-inline{flex-wrap:nowrap;align-items:center;gap:var(--s3)}.nd-inline .m{flex:1 1 auto}.nd-inline .pr-acts{margin:0;flex:none}'+
        '@media (min-width:860px){.nd-row{flex-wrap:nowrap;align-items:center;gap:var(--s4)}.nd-row .m{flex:1 1 auto!important}.nd-row .pr-acts{margin:0;flex:none}}'+
        '.nd-row[hidden]{display:none}.nd-more{margin-top:var(--s2)}'+
        '.nd-wispr{margin-top:var(--s3);border-top:1px solid var(--hair)}.nd-wispr summary{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--mute);list-style:none}.nd-wispr summary::-webkit-details-marker{display:none}.nd-wispr summary b{color:var(--accent);font-weight:600}'+
        '.td-more{border:0!important;background:none!important}.td-more>summary{font:600 11px/1.2 var(--font-body);letter-spacing:.16em;text-transform:uppercase;color:var(--mute);display:flex;align-items:center}'+
        '.td-morebody{display:grid;gap:var(--s1)}'+
        '.td-link,.td-sub>summary{display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:0 var(--s1);color:var(--fg);text-decoration:none;font-size:15px;margin:0!important}.td-sub>summary span{color:var(--mute);font-size:12px}'+
        '.td-meta{padding:var(--s2) var(--s1);font-size:13px;color:var(--mute);display:flex;flex-wrap:wrap;gap:var(--s2);align-items:center}'+
        '.td-sub{border-top:1px solid var(--hair)}.td-sub>.grid,.td-sub>.list,.td-sub>.btn{margin-top:var(--s2)}'+
        '.td-next{display:flex;align-items:center;gap:var(--s3);margin-top:var(--s3);padding-top:var(--s3);border-top:1px solid var(--hair)}.td-next .td-h{margin:0}.td-next b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}'+
        '#root:has(#app>.td-hero) .top .eyebrow{display:none}'+
        '.td-ritual{grid-column:1/-1;display:grid;gap:var(--s4)}.td-ritual>.card{margin:0}'+
        '@media (min-width:860px){.td-ritual{grid-template-columns:1fr 1fr}.td-ritual>[data-td=nextweek]{grid-column:1/-1}}'+
        '.td-verdict{margin:0;font-size:16px;line-height:1.45}'+
        '.td-deload{margin-top:var(--s3);padding-top:var(--s3);border-top:1px solid var(--hair)}.td-deload p{margin:0 0 var(--s2);font-size:14px}'+
        '.td-board{margin:0;font-size:14px}.td-board+.list{margin-top:var(--s2)}'+
        '.td-sugg{display:flex;flex-wrap:wrap;gap:var(--s2);margin-top:var(--s2)}.td-sugg .chip{max-width:100%}'+
        '.td-sugg .chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
        '.td-nw p{margin:0 0 var(--s2);font-size:14px}.td-full{margin-top:var(--s3);border-top:1px solid var(--hair)}'+
        '.td-ritual .td-last{margin:0 0 var(--s3);font-size:14px;color:var(--accent2)}'+
        '.td-ritual .td-q{display:grid;gap:var(--s3);margin-top:var(--s3)}'+
        '@media (min-width:860px){.td-ritual .td-q{grid-template-columns:1fr 1fr}}'+
        '.td-wk{display:grid;gap:var(--s2);padding:var(--s3) 0;border-top:1px solid var(--line)}.td-wk:first-of-type{border-top:0}'+
        '.td-wk__h{display:flex;justify-content:space-between;align-items:baseline;gap:var(--s3)}.td-wk__h b{font-size:15px}.td-wk__h span{font-size:13px;color:var(--accent2)}'+
        '.td-wk__dots{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap}.td-dot{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:var(--mute)}'+
        '.td-dot i{width:14px;height:14px;border-radius:50%;border:1.5px solid var(--line2);box-sizing:border-box}.td-dot i.on{background:var(--accent);border-color:var(--accent)}.td-dot i.miss{background:var(--line2)}'+
        '.td-wk__f{display:flex;align-items:center;justify-content:space-between;gap:var(--s3);font-size:13px;color:var(--mute)}'+
        '.td-wk__f input{width:72px;min-height:44px;text-align:center}'+
        '.td-pat p{margin:0 0 var(--s2);font-size:14px}'+
        '.td-settle{align-items:center;gap:var(--s3)}.td-settle .btn{min-height:44px;flex:none}'+
        '.td-back{margin-top:var(--s3)}#app:has(>.td-back:first-child){padding-top:var(--s2)!important}';
      document.head.appendChild(st);
    }
  }catch(e){}

  /* night now starts at 22:30 (was 21:30); during the 8-week programme it starts at 20:30 so "Close the day" shows before bedtime */
  const prog=d=>!!(window.PROGRAM&&PROGRAM.on(d));
  dayPeriod=function(){
    if(state.date!==todayStr())return 'day';
    const n=new Date(),h=n.getHours()+n.getMinutes()/60,hh=h<DAYEND?h+24:h;
    return hh>=(prog(state.date)?PROGRAM.nightFrom:22.5)?'night':hh<11?'morning':'day';
  };

  const PERL={morning:'Morning',day:'Daytime',night:'Night'};
  const short=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
  const inDays=n=>n===0?'today':n===1?'tomorrow':'in '+n+' days';
  const L1=v=>(v/1000).toFixed(1).replace(/\.0$/,'');
  /* same selection as examCard: undone Exam, Test or Submission from the viewed date on */
  const examsFrom=d=>acadList().filter(a=>a.d&&!a.done&&(a.k==='Exam'||a.k==='Test'||a.k==='Submission')&&diff(a.d,d)>=0&&!finished(a,d)).sort((a,b)=>a.d<b.d?-1:1);
  /* an exam or test that has been sat is finished, not overdue. STUDY builder's helper when present; else: dated before yesterday */
  function finished(a,t){
    if(!a||!(a.k==='Exam'||a.k==='Test'))return false;
    try{if(typeof window.STUDY_isFinished==='function'){const r=window.STUDY_isFinished(a,t);if(r!=null)return !!r}}catch(e){}
    return !!a.d&&a.d<addDays(t,-1);
  }
  /* exam runway line, e.g. "Contracts in 9 days: 2 topics today" (window.STUDY_RUNWAY from the Study layer; nothing if absent) */
  function runway(d){
    try{
      const R=window.STUDY_RUNWAY;if(!R||typeof R.next!=='function')return '';
      const r=R.next(d);if(!r)return '';
      if(typeof r==='string')return r;
      if(r.todayText||r.text||r.line)return String(r.todayText||r.text||r.line);
      const nm=r.name||r.course&&(window.cshort?cshort(r.course):r.course)||'';
      if(nm&&r.days!=null)return nm+' '+inDays(+r.days)+(r.topics!=null?': '+r.topics+(r.topics===1?' topic':' topics')+' today':'');
    }catch(e){}
    return '';
  }
  /* protein pace: target times the share of the waking day gone (wake to bed). Today only. */
  function proteinPace(d,have,T,cfg){
    if(d!==todayStr()||have>=T.protein)return '';
    const w=tmin(cfg.wake),b0=tmin(cfg.bed);if(w==null||b0==null)return '';
    let b=b0;if(b<=w)b+=1440;
    const n=new Date();let m=n.getHours()*60+n.getMinutes();if(n.getHours()<DAYEND)m+=1440;if(m<w&&m+1440<=b)m+=1440;
    const f=Math.max(0,Math.min(1,(m-w)/(b-w))),behind=Math.round(T.protein*f-have);
    return behind>=5?behind+' behind':'on pace';
  }
  /* steps pill only when today's steps are fresh: window.HEALTH feed (Round 4 #1) when present, else a Fitbit sync under 3 h old */
  function healthFeed(k){
    try{const H=window.HEALTH;if(!H)return null;const f=typeof H.feeds==='function'?H.feeds(Date.now()):(H.feeds||H);
      const x=Array.isArray(f)?f.find(o=>o&&(o.key===k||o.k===k||o.id===k)):f&&f[k];return x||null}catch(e){return null}
  }
  const feedState=x=>x?String(x.state||x.status||x.st||''):'';
  function stepsPill(d){
    if(d!==todayStr())return '';
    const st=+day(d).steps||0;if(!(st>0))return '';
    const h=healthFeed('steps');
    const fresh=h?feedState(h)==='ok':(()=>{const a=+((day(d).fit||{}).at)||0;return a>0&&Date.now()-a<3*3600e3})();
    if(!fresh)return '';
    return '<span class="pill td-steps" data-td="steps">'+(st>=1000?(st/1000).toFixed(1).replace(/\.0$/,'')+'k':st)+' steps</span>';
  }
  /* Fridays: poker this month against his cap (window.MONEY_POKER from the Money layer; nothing if no cap) */
  function pokerLine(d){
    try{
      if(parse(d).getDay()!==5)return '';
      const M=window.MONEY_POKER;if(!M||typeof M.cap!=='function')return '';
      const c=M.cap();const cap=c&&typeof c==='object'?+c.cap:+c;if(!(cap>0))return '';
      let used=c&&typeof c==='object'&&c.used!=null?+c.used:null;
      if(used==null){const f=M.used||M.spent||M.month;if(typeof f==='function'){const v=f(d.slice(0,7));used=v&&typeof v==='object'?+(v.used!=null?v.used:v.net):+v}}
      if(used==null||isNaN(used))return '';
      return 'Poker this month '+inr(Math.max(0,used))+' of '+inr(cap);
    }catch(e){return ''}
  }
  /* LOOK.order sorts, LOOK.hidden removes (same rules as the old vToday) */
  const lookSort=a=>{
    const r=a.filter(k=>!LOOK.hidden.includes(k));if(!LOOK.order.length)return r;
    const lk=k=>{const o=LOOK.order.indexOf(k);return o<0?999:o};
    return r.map((k,i)=>[k,i]).sort((x,y)=>(lk(x[0])-lk(y[0]))||(x[1]-y[1])).map(x=>x[0]);
  };
  /* render a card function for another date without touching its logic */
  const onDate=(d,fn)=>{const s=state.date;state.date=d;try{return fn()}finally{state.date=s}};


  /* ---------- weekly targets (Monday to Sunday weeks) ---------- */
  const WK_DEF={gym:5,protein:5,cfa:6};
  const WK_LBL={gym:'Gym',protein:'Protein',cfa:'CFA'};
  const WK_ORD=['gym','protein','cfa'];
  const WKD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const weeklyCfg=()=>{const w=C().weekly||{},o={};WK_ORD.forEach(k=>{const n=Math.round(+w[k]);o[k]=n>=1&&n<=7?n:WK_DEF[k]});return o};
  const mondayOf=d=>addDays(d,-((parse(d).getDay()+6)%7));
  const metOn=(k,d)=>{
    if(k==='gym')return !!((day(d).habits||{}).gym);
    const T=C().targets;
    if(k==='protein')return totals(d).p>=T.protein;
    const need=examOn(d)?Math.min(T.cfaMin,30):T.cfaMin;
    return (day(d).cfaMin||0)>=need;
  };
  function weeklyStreaks(){
    const t=todayStr(),W=weeklyCfg(),mon=mondayOf(t),keys=Object.keys(state.days).sort(),first=keys[0]?mondayOf(keys[0]):mon;
    return WK_ORD.map(k=>{
      const days=[];for(let i=0;i<7;i++){const d=addDays(mon,i);days.push({d,met:d<=t&&metOn(k,d),future:d>t})}
      const count=days.filter(x=>x.met).length,hit=count>=W[k];
      let streak=hit?1:0,m=addDays(mon,-7),g=0;
      while(m>=first&&g++<520){
        let c=0;for(let i=0;i<7;i++)if(metOn(k,addDays(m,i)))c++;
        if(c>=W[k]){streak++;m=addDays(m,-7)}else break;
      }
      const left=days.filter(x=>x.d>=t).length-(days.find(x=>x.d===t&&x.met)?1:0);
      return {k,label:WK_LBL[k],target:W[k],days,count,hit,streak,need:Math.max(0,W[k]-count),left};
    });
  }
  const weekWord=n=>n+(n===1?' week':' weeks');
  function weeklyCard(){
    const rows=weeklyStreaks().map(r=>
      '<div class="td-wk" data-td="wk" data-k="'+r.k+'"><div class="td-wk__h"><b>'+r.label+'</b><span class="td-wk__s">'+weekWord(r.streak)+'</span></div>'+
      '<div class="td-wk__dots" role="img" aria-label="'+r.label+': '+r.count+' of '+r.target+' days this week">'+r.days.map((x,i)=>'<span class="td-dot"><i class="'+(x.met?'on':x.future?'':'miss')+'"></i>'+WKD[i][0]+'</span>').join('')+
      '<span class="mono td-wk__c" style="margin-left:auto;align-self:center;font-size:14px">'+r.count+' of '+r.target+' days</span></div>'+
      '<label class="td-wk__f"><span>Target, days a week</span><input type="number" min="1" max="7" step="1" inputmode="numeric" data-change="wkt" data-k="'+r.k+'" value="'+r.target+'" aria-label="'+r.label+' target days per week"></label></div>').join('');
    return '<section class="card" data-td="weekly"><h2>Weekly targets<small>Monday to Sunday</small></h2>'+rows+
      '<p class="faint" style="font-size:12px;margin:6px 0 0">The streak counts full weeks that hit the target, plus this week once it does.</p></section>';
  }
  /* the week line under the hero: "Week 2 of 8 · Gym 3 of 5 · Protein 4 of 5 days · CFA 2 of 6" */
  function weekLine(d){
    if(examOn(d)){
      const ups=examsFrom(d).slice(0,3).map(a=>{const n=diff(a.d,d);return cshort(a.c)+' '+(n===0?'today':n+' d')});
      return 'Exam week · CFA 30 min · gym optional'+(ups.length?' · Next: '+ups.join(', '):'');
    }
    const W=weeklyCfg(),mon=mondayOf(d),P=[];
    if(prog(d)){const w=PROGRAM.week(d);if(w>=1&&w<=8)P.push('Week '+w+' of 8'+(PROGRAM.deloadOn&&PROGRAM.deloadOn(w)?' (lighter)':''));else if(w===9)P.push('Maintenance week')}
    const ds=[];for(let x=mon;x<=d;x=addDays(x,1))ds.push(x);
    const cnt=k=>ds.filter(x=>metOn(k,x)).length;
    P.push('Gym '+cnt('gym')+' of '+W.gym);
    const pe=ds.filter(x=>x<d||metOn('protein',x));
    if(pe.length)P.push('Protein '+pe.filter(x=>metOn('protein',x)).length+' of '+pe.length+(pe.length===1?' day':' days'));
    P.push('CFA '+cnt('cfa')+' of '+W.cfa);
    const fx=String(day(addDays(mon,-1)).focus||'').trim();
    return (fx&&parse(d).getDay()!==0?'Focus: '+fx.replace(/[.\s]+$/,'')+'. ':'')+P.join(' · ');
  }

  /* ---------- patterns (Progress > Week) ---------- */
  function patternsCard(){
    const keys=Object.keys(state.days).filter(k=>k<=todayStr()&&score(k)>0);
    if(keys.length<14)return '<section class="card flat" data-td="patterns"><div class="empty">Patterns appear after 14 days of data. '+keys.length+' so far.</div></section>';
    const t=todayStr(),rows=[];
    for(let i=1;i<=75;i++){const d=addDays(t,-i),s=sleepInfo(d);if(!s)continue;rows.push({s:s.score,m:(day(d).studyMin||0)+(day(d).cfaMin||0)})}
    const good=rows.filter(r=>r.s>=75),poor=rows.filter(r=>r.s<60),avg=l=>l.reduce((a,r)=>a+r.m,0)/l.length;
    const L=[];
    if(good.length>=3&&poor.length>=3)L.push('After nights with a sleep score of 75 or more you log '+Math.round(avg(good))+' min of study and CFA on average, against '+Math.round(avg(poor))+' after poor nights (n = '+good.length+' and '+poor.length+' nights).');
    const e=sleepEffect();
    if(e.ok&&e.good.m!=null&&e.poor.m!=null)L.push('Your mood averages '+e.good.m.toFixed(1)+' of 5 after nights scoring 75 or more, against '+e.poor.m.toFixed(1)+' after poor nights (n = '+e.good.n+' and '+e.poor.n+' nights).');
    /* gym against next-day score is already in the Insights card */
    return '<section class="card td-pat" data-td="patterns"><h2>Patterns<small>'+keys.length+' days of data</small></h2>'+
      (L.length?L.map(x=>'<p>'+esc(x)+'</p>').join(''):'<div class="empty">No clear pattern yet. Sleep patterns need three good and three poor nights.</div>')+'</section>';
  }

  /* ---------- Sunday review: three short cards (verdict, lifts, next week) ---------- */
  const SUN_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  /* lighter week offer: programme weeks 4 to 7, 2+ lifts stalled (no gain in 3 sessions, about 2 weeks), none set yet */
  function deloadOffer(d){
    if(!prog(d)||!PROGRAM.stalls||d!==todayStr())return '';
    const w=PROGRAM.week(d),pr=C().program||{};
    if(w<4||w>7||(Array.isArray(pr.deload)&&pr.deload.length)||day(d).deloadNo)return '';
    const st=PROGRAM.stalls(d);if(st.length<2)return '';
    return '<div class="td-deload" data-td="deload"><p><b>Take a lighter week?</b> '+st.length+' lifts have not gone up in 3 sessions ('+esc(st.slice(0,3).join(', '))+(st.length>3?' and more':'')+'). Next week: same weights, 2 sets per lift.</p>'+
      '<div class="row wrap"><button class="btn sm pri" data-x="deloadok" data-w="'+(w+1)+'">Accept</button><button class="btn sm ghost" data-x="deloadno">Not now</button></div></div>';
  }
  function verdictCard(d){
    let v='';try{v=PROGRAM.verdict?PROGRAM.verdict(d):''}catch(e){}
    const h=healthFeed('steps'),hs=feedState(h);
    if(h&&/late|stale|quiet/.test(hs)){let ago=h.ago||h.since||'';if(!ago&&+h.at>0)try{ago=dlabel(new Date(+h.at).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}))}catch(e){}v+=(v?' ':'')+'Fitbit is quiet'+(ago?' since '+ago:'')+', so weight comes from your own weigh-ins only.'}
    const wk=prog(d)?PROGRAM.week(d):0;
    return '<section class="card" data-td="verdict"><h2>Verdict'+(wk>=1&&wk<=9?'<small>'+(wk===9?'Maintenance week':'Week '+wk+' of 8')+'</small>':'')+'</h2>'+
      (v?'<p class="td-verdict" data-td="verdict-line">'+esc(v)+'</p>':'')+
      (prog(d)?'<div style="margin-top:var(--s3)">'+PROGRAM.checkinHtml(d,{noMsg:true})+'</div>':'')+deloadOffer(d)+'</section>';
  }
  function liftsCard(d){
    if(!window.PROGRAM||!PROGRAM.liftBoard)return '';
    const b=PROGRAM.liftBoard(d);
    let body;
    if(!b.total)body='<p class="td-board" data-td="lift-sum">No sets logged this week.</p>';
    else{
      body='<p class="td-board" data-td="lift-sum">Lifts: '+b.up.length+' up, '+b.same.length+' same, '+b.stalled.length+' stalled'+(b.stalled.length?' ('+esc(b.stalled.map(x=>x.n).join(', '))+')':'')+'.</p>'+
        (b.up.length?'<div class="list" data-td="lift-up">'+b.up.map(x=>'<div class="li"><div class="m"><b>'+esc(x.n)+'</b><span>'+x.w+' kg × '+x.r+(x.was?' · was '+x.was.w+' × '+x.was.r:'')+'</span></div><span class="pill good">Up</span></div>').join('')+'</div>'
          :b.best?'<p class="muted" style="font-size:13px;margin:var(--s2) 0 0">Best: '+esc(b.best.n)+' '+b.best.w+' kg × '+b.best.r+'.</p>':'');
    }
    return '<section class="card" data-td="lifts"><h2>Lifts this week</h2>'+body+'</section>';
  }
  /* 3 or 4 focus ideas from his own week; tap one to set it */
  function focusIdeas(d){
    const W=weeklyCfg(),mon=mondayOf(d),ds=[];for(let x=mon;x<=d;x=addDays(x,1))ds.push(x);
    const c=k=>ds.filter(x=>metOn(k,x)).length,I=[];
    try{if(window.PROGRAM&&PROGRAM.proteinDays&&PROGRAM.proteinDays(d)<6)I.push('Protein target on 6 days')}catch(e){}
    if(c('gym')<W.gym)I.push('Gym '+W.gym+' times');
    if(c('cfa')<W.cfa)I.push('CFA on '+W.cfa+' days');
    let wi=0;for(let i=0;i<7;i++){const w=day(addDays(d,-i)).weight;if(w!=null&&w!=='')wi++}
    if(wi<3)I.push('Weigh in 3 mornings');
    const ex=examsFrom(addDays(d,1)).filter(a=>diff(a.d,d)<=14)[0];if(ex)I.push('Revise '+cshort(ex.c)+' every day');
    try{const st=PROGRAM.stalls(d);if(st.length)I.push('One more rep on '+short(st[0],28))}catch(e){}
    if(I.length<3)I.push('In bed by '+C().bed);
    return I.slice(0,4);
  }
  function nextWeekCard(d){
    const dd=day(d),prev=day(addDays(d,-7)).focus,L=[];
    if(prev)L.push('<p class="td-last">Last week you chose: <b>'+esc(prev)+'</b></p>');
    try{const ci=window.CAREER&&typeof CAREER.currentIntern==='function'?CAREER.currentIntern():null;
      if(ci&&ci.firm){const n=+ci.n||0;L.push('<p data-td="intern">'+esc(ci.firm)+': '+n+' work-log '+(n===1?'entry':'entries')+' this week.'+(n?'':' <button class="btn sm" data-act="tab" data-v="career" data-td="intern-add">Add an entry</button>')+'</p>')}}catch(e){}
    if(+d.slice(8)<=7){
      const pym=addDays(d.slice(0,7)+'-01',-1).slice(0,7),ms=monthSpend(pym),lim=+C().limit;
      if(ms&&ms.total>0&&lim>0)L.push('<p data-td="monthline">'+SUN_MONTHS[+pym.slice(5)-1]+': spent '+inr(ms.total)+' of '+inr(lim)+'.</p>');
    }
    const ideas=focusIdeas(d),cur=String(dd.focus||'');
    let w=weekCard().replace(/^<section class="card">/,'').replace(/<\/section>$/,'')
      .replace(/<h2>Weekly review<small>([\s\S]*?)<\/small><\/h2>/,'<p class="muted" style="font-size:13px;margin:var(--s2) 0">$1</p>')
      .replace('<span>Your reflection</span>','<span>What worked this week?</span>')
      .replace('placeholder="What worked this week? One thing to change next week."','placeholder="The habit, routine or choice that paid off"');
    try{const sw=window.ACT&&ACT.swaps([0,1,2,3,4,5,6].map(i=>addDays(d,-i)));if(sw)w=w.replace('<div class="rgrid">','<p class="muted" data-td="swaps" style="font-size:13px;margin:0 0 var(--s3)">'+esc(sw)+'</p><div class="rgrid">')}catch(e){}
    return '<section class="card td-nw" data-td="nextweek"><h2>Next week</h2>'+L.join('')+
      '<div class="lbl" style="margin-top:var(--s2)">Pick one focus</div><div class="td-sugg" data-td="ideas">'+ideas.map(x=>'<button class="chip'+(x===cur?' on':'')+'" data-x="pickfocus" data-v="'+esc(x)+'" aria-pressed="'+(x===cur)+'"><span>'+esc(x)+'</span></button>').join('')+'</div>'+
      '<div class="td-q"><label class="fld"><span>Next week’s single focus</span><input type="text" id="revfocus" data-change="revfocus" maxlength="160" value="'+esc(cur)+'" placeholder="Or type your own"></label>'+
      '<label class="fld"><span>One thing to change</span><input type="text" id="revfix" data-change="revfix" maxlength="160" value="'+esc(dd.fix||'')+'" placeholder="Small and specific"></label></div>'+
      '<details class="fold td-full" data-det="fullweek"'+(state.det.fullweek?' open':'')+'><summary>Full week numbers</summary>'+w+'</details></section>';
  }
  function ritualCard(d){
    return '<div class="td-ritual" data-td="ritual">'+verdictCard(d)+liftsCard(d)+nextWeekCard(d)+'</div>';
  }

  /* ---------- Today (calm layout): hero, one progress strip, Needs you, habits, Top 3 + next, paper, More ---------- */
  const h12=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(String(t||''));if(!m)return String(t||'');const h=+m[1];return ((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')};
  /* Needs you: one list. Money, questions, setup choices, deadlines, nudges, suggestions. Three rows show; the rest open with "Show all". */
  function needsCard(d,t){
    const R=[],M=[];   /* M: money approvals, always first */
    wlConfirmRows().forEach(h=>(/data-x="wapprove"/.test(h)?M:R).push(h));
    const cr=cutRow();if(cr)R.push(cr);
    if(d===t){
      acadList().filter(a=>a.d&&!a.done&&diff(a.d,t)<=0&&diff(a.d,t)>=-7&&!finished(a,t)).sort((a,b)=>a.d<b.d?-1:1).slice(0,3).forEach(a=>{const n=diff(a.d,t);
        R.push('<div class="li pr-li nd-row nd-inline" data-td="due"><div class="m"><b>'+esc(a.t)+'</b><span>'+esc(COURSES[a.c]||a.k||'Deadline')+' · '+(n===0?'due today':'overdue '+(-n)+' d')+'</span></div><div class="pr-acts"><button class="btn sm" data-act="acaddone" data-id="'+esc(a.id)+'">Done</button></div></div>')});
      const seenT=new Set();
      state.todos.filter(x=>!x.done&&x.due&&diff(x.due,t)<=0).sort(tkSort).filter(x=>!seenT.has(x.id)&&seenT.add(x.id)).slice(0,3).forEach(x=>{const n=diff(x.due,t),w=tkWhen(x);
        R.push('<div class="li pr-li nd-row nd-inline" data-td="due" data-task="'+esc(x.id)+'"><div class="m"><b>'+esc(x.title)+'</b><span>To-do · '+(n===0?'due today'+(tkTm(x.time)?' '+tkH12(x.time):''):'overdue '+(-n)+' d')+(x.remind&&x.remind!=='none'?' '+tkBellSvg:'')+'</span></div><div class="pr-acts"><button class="btn sm" data-act="tododone" data-id="'+esc(x.id)+'">Done</button></div></div>')});
      staleFriends().slice(0,2).forEach(o=>R.push('<div class="li pr-li nd-row nd-inline" data-td="settle"><div class="m"><b>Settle up</b><span>'+esc(o.p)+' has owed you '+inr(o.v)+' for '+o.age+' days. Nudge them, or mark it paid.</span></div><div class="pr-acts"><button class="btn sm" data-act="tab" data-v="money" data-td="settle-go">Open People</button></div></div>'));
      try{
        const tp=document.createElement('template');tp.innerHTML=nudges();
        tp.content.querySelectorAll('.li .m').forEach(m=>{
          const ti=(m.querySelector('b')||{}).textContent||'',tx=(m.querySelector('span')||{}).textContent||'';
          const act=/^Water/.test(ti)?'<button class="btn sm" data-act="nudge" data-key="water" data-n="250">+250 ml</button>':/^Protein/.test(ti)?'<button class="btn sm" data-act="prot" data-g="20">+20 g</button>':/^Wind/.test(ti)?'<button class="btn sm" data-act="stamp" data-key="bed">In bed now</button>':null;
          if(!act)return;   /* Creatine and Gym time have their own cards */
          R.push('<div class="li pr-li nd-row nd-inline" data-td="nudge"><div class="m"><b>'+esc(ti)+'</b><span>'+esc(tx)+'</span></div><div class="pr-acts">'+act+'</div></div>');
        });
      }catch(e){}
    }
    const MK=/^(expense|income|split|payback|repay|poker|bet|txn|transfer|money)$/;
    let pk=[];try{pk=propOpenList().map(x=>x.it&&x.it.kind)}catch(e){}
    propRows().forEach((h,i)=>(MK.test(String(pk[i]||''))?M:R).push(h));
    R.unshift(...M);
    try{if(typeof window.NEEDS_ORDER==='function'){const o=window.NEEDS_ORDER(R.slice());if(Array.isArray(o)&&o.length===R.length)R.splice(0,R.length,...o)}}catch(e){}
    const wl=wisprLine();
    if(!R.length&&!wl)return '';
    const all=!!state.det.needs,show=all?R.length:3;
    const body=R.length?'<div class="list nd-list">'+R.map((h,i)=>i<show?h:h.replace('<div class="li ','<div hidden class="li ')).join('')+'</div>'+
      (R.length>3?'<button class="btn sm ghost nd-more" data-x="needsall" aria-expanded="'+all+'">'+(all?'Show fewer':'Show all '+R.length)+'</button>':''):'';
    return '<section class="card" id="needs" data-td="needs"><div class="td-h">Needs you'+(R.length?'<b class="nd-count" data-td="needs-n">'+R.length+'</b>':'')+'</div>'+body+propBulk()+wl+'</section>';
  }
  function moreRow(d,t,si,run){
    const steps=setupSteps();
    const line='Day streak '+run+(si.best>run?' · best '+si.best:'');
    return '<details class="fold td-more" data-det="more"'+(state.det.more?' open':'')+'><summary>More</summary><div class="td-morebody">'+
      '<a class="td-link" href="#" data-act="tab" data-v="progress">Progress and weekly review<span>›</span></a>'+
      '<div class="td-meta" data-td="streak">'+esc(line)+'</div>'+
      (steps.length?'<details class="td-sub" data-det="setup"'+(state.det.setup?' open':'')+'><summary>Finish setting up<span>'+steps.length+' left</span></summary><div class="list">'+steps.map(x=>'<div class="li"><div class="m"><b>'+x[0]+'</b><span>'+x[1]+'</span></div></div>').join('')+'</div><button class="btn sm ghost" data-x="setuphide">Hide</button></details>':'')+
      '@@REST@@</div></details>';
  }

  /* ---------- Night bento (look B): header, Clear your head, Water, Protein, Close the day, Sleep, Money, This week, Needs you ----------
     Every number comes from the existing data helpers; every action keeps its existing data-act or data-x name. */
  const BI={
    drop:'<path d="M12 3.5c3.5 4 6 7 6 10.2a6 6 0 01-12 0C6 10.5 8.5 7.5 12 3.5z"/>',
    prot:'<path d="M7 4c3-1 6 0 8 2l3 3c2 2 2 5 0 7l-1 1c-2 2-5 2-7 0L6 13C4 11 4 7 7 4z"/><path d="M10 9l5 5"/>',
    check:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/>',
    pen:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
    moon:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    money:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5"/>',
    cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    tick:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    medal:'<circle cx="12" cy="15" r="5"/><path d="M8.5 3.5L10.8 10M15.5 3.5L13.2 10M12 12.8v4.4"/>'
  };
  const bnIco=k=>'<svg class="bn-ico" viewBox="0 0 24 24" aria-hidden="true">'+BI[k]+'</svg>';
  const bnEye=(k,t,id)=>'<div class="bn-eyebrow"'+(id?' id="'+id+'"':'')+'>'+bnIco(k)+t+'</div>';
  const fmtL=ml=>String(Math.round(ml/10)/100);
  const bnRing=(f,cls,inner,aria)=>{
    const C0=263.9,off=(C0*(1-clamp(f,0,1))).toFixed(1);
    return '<div class="bn-ring '+cls+'" role="img" aria-label="'+esc(aria)+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" stroke-dasharray="'+C0+'" stroke-dashoffset="'+off+'"/></svg><div class="c">'+inner+'</div></div>';
  };
  /* the Week/Month toggle is gone from Today (the month grid moves to a Calendar tab later): clear the old choice */
  try{localStorage.removeItem('ld.bn.view')}catch(e){}
  const bnMem={off:0,sel:null};

  /* share of the waking day gone: wake to bed from Settings; past days read 100%, future days 0% */
  function bnDayFrac(d,cfg){
    const t=todayStr();if(d<t)return 1;if(d>t)return 0;
    let w=tmin(cfg.wake),b=tmin(cfg.bed);if(w==null)w=360;if(b==null)b=1440;if(b<=w)b+=1440;
    const n=new Date();let m=n.getHours()*60+n.getMinutes();if(n.getHours()<DAYEND)m+=1440;if(m<w&&m+1440<=b)m+=1440;
    return clamp((m-w)/(b-w),0,1);
  }
  function bnSyncInfo(){
    let n=0;try{n=unsynced()}catch(e){}
    const s=state.sync,m={idle:['Ready','acc'],saving:['Saving','warn'],saved:[n?n+' change'+(n===1?'':'s')+' not yet synced':'Saved',n?'warn':'good'],failed:['Save failed'+(n?' · '+n+' unsent':''),'bad'],local:['On this device only','warn'],loading:['Loading','acc']}[s]||['Ready','acc'];
    return m;
  }
  const bnSyncHtml=()=>{const m=bnSyncInfo();return '<i class="bn-dot '+m[1]+'"></i><span>'+esc(m[0])+'</span>'};
  try{
    const _ss=setSync;
    setSync=function(s){_ss.apply(this,arguments);try{const el=document.querySelector('.bn-sync');if(el)el.innerHTML=bnSyncHtml()}catch(e){}};
  }catch(e){}

  function bnPills(d){
    const P=[];
    if(examOn(d)){
      P.push('Exam week','CFA 30 min','Gym optional');
      examsFrom(d).slice(0,3).forEach(a=>{const n=diff(a.d,d);P.push(cshort(a.c)+' '+(n===0?'today':n+' d'))});
    }else{
      if(prog(d)){const w=PROGRAM.week(d);if(w>=1&&w<=8)P.push('Week '+w+' of 8'+(PROGRAM.deloadOn&&PROGRAM.deloadOn(w)?' (lighter)':''));else if(w===9)P.push('Maintenance week')}
      const W=weeklyCfg(),mon=mondayOf(d),ds=[];for(let x=mon;x<=d;x=addDays(x,1))ds.push(x);
      const cnt=k=>ds.filter(x=>metOn(k,x)).length;
      P.push('Gym '+cnt('gym')+' of '+W.gym);
      const pe=ds.filter(x=>x<d||metOn('protein',x));
      if(pe.length)P.push('Protein '+pe.filter(x=>metOn('protein',x)).length+' of '+pe.length+(pe.length===1?' day':' days'));
      P.push('CFA '+cnt('cfa')+' of '+W.cfa);
    }
    return P.map(x=>'<span class="bn-pill">'+esc(x)+'</span>').join('')+stepsPill(d).replace('class="pill td-steps"','class="bn-pill td-steps"');
  }
  function bnHead(d,x){
    const dt=parse(d),pl=pokerLine(d);
    return '<section class="card bn-card bn-head bn-span" data-bn="head" data-scene="coast"><div class="bn-head__l">'+
      '<div class="bn-headtop"><div class="bn-date" data-td="date" aria-label="'+esc(dlabel(d)+' · '+x.mode)+'">'+esc(MON[dt.getMonth()])+' <b>'+dt.getDate()+'</b></div>'+x.nav+'</div>'+
      '<h2 class="bn-greet">'+esc(greet()+', Pratham')+'</h2><p class="bn-line" data-td="heroline">'+esc(x.line)+'</p></div>'+
      '<div class="bn-head__r">'+
      '<div class="bn-sync" data-td="sync" role="status">'+bnSyncHtml()+'</div>'+(pl?'<p class="bn-small" data-td="poker">'+esc(pl)+'</p>':'')+'</div></section>';
  }

  function bnClear(d,per,cfg){
    let draft='';try{if(typeof vxGet==='function')draft=vxGet('ld.voice.draft')||''}catch(e){}
    return '<section class="card bn-card bn-clear" data-bn="clear" aria-labelledby="bn-h-clear">'+
      '<div class="bn-capwrap">'+bnEye('pen','Clear your head','bn-h-clear')+
      '<textarea class="bn-cap" id="bn-vx" rows="4" maxlength="3000" aria-label="Tell the dashboard" placeholder="Say or type anything. One thought per line works well.">'+esc(draft)+'</textarea>'+
      '<div class="bn-row"><button type="button" class="btn pri" data-bn="send">Send</button><span class="bn-small">Tell the dashboard. It logs what it understands; money waits for your OK.</span></div></div></section>';
  }

  function bnWater(d,tot,T){
    const ml=tot.water,tg=T.waterMl,f=clamp(ml/tg,0,1),n=Math.min(24,Math.ceil(tg/250)),on=Math.min(n,Math.floor(ml/250+1e-9));
    const h=86*f,y=90-h,dots=[];for(let i=0;i<n;i++)dots.push('<i'+(i<on?' class="on"':'')+'></i>');
    return '<section class="card bn-card bn-water" data-bn="water" aria-labelledby="bn-h-water">'+bnEye('drop','Water','bn-h-water')+
      '<div class="bn-big" data-td="water-n">'+fmtL(ml)+' <span>of '+fmtL(tg)+' L</span></div>'+
      '<div class="bn-wbody">'+(window.LIVING?LIVING.water(f,Math.round(tg/500),'Glass '+Math.round(f*100)+' percent full'):'<svg class="bn-glass" viewBox="0 0 64 92" role="img" aria-label="Glass '+Math.round(f*100)+' percent full"><defs><clipPath id="bn-gc"><path d="M6 4h52l-6 82a4 4 0 01-4 4H16a4 4 0 01-4-4z"/></clipPath></defs>'+
      '<g clip-path="url(#bn-gc)"><rect x="0" y="0" width="64" height="92" class="bn-gbg"/>'+(h>0?'<rect x="0" y="'+y.toFixed(1)+'" width="64" height="'+(h+2).toFixed(1)+'" class="bn-gfill"/><rect x="0" y="'+y.toFixed(1)+'" width="64" height="2" class="bn-gtop"/>':'')+'</g>'+
      '<path d="M6 4h52l-6 82a4 4 0 01-4 4H16a4 4 0 01-4-4z" class="bn-gline"/></svg>')+
      '<div class="bn-dots" role="img" aria-label="'+n+' glasses of 250 ml, '+on+' filled">'+dots.join('')+'</div></div>'+
      '<div class="bn-btns"><button class="btn pri" data-act="nudge" data-key="water" data-n="250">+250 ml</button>'+
      '<button class="btn" data-act="nudge" data-key="water" data-n="1000">+ Bottle 1 L</button>'+
      '<button class="btn ghost" data-act="nudge" data-key="water" data-n="-250" aria-label="Undo: remove 250 ml"'+(ml<250?' disabled':'')+'>Undo</button></div></section>';
  }

  function bnProtein(d,tot,T,cfg){
    const p=Math.round(tot.p),f=clamp(tot.p/T.protein,0,1),pace=proteinPace(d,tot.p,T,cfg),left=Math.max(0,Math.round(T.protein-tot.p));
    const tip=left===0?'Target reached for today':left+' g to go'+(pace?' · '+(pace==='on pace'?'on pace':pace+' pace'):'');
    return '<section class="card bn-card bn-prot" data-bn="protein" aria-labelledby="bn-h-prot">'+bnEye('prot','Protein','bn-h-prot')+
      '<div class="bn-pbody">'+bnRing(f,'big','<span data-td="prot-n">'+p+'</span><span class="bn-small">of '+T.protein+' g</span>','Protein '+p+' of '+T.protein+' grams')+
      '<div class="bn-pct"><div class="bn-big" data-td="prot-pct">'+Math.round(f*100)+'<span>%</span></div><div class="bn-small">of today’s target</div></div></div>'+
      '<div class="bn-tip" data-td="prot-tip">'+esc(tip)+'</div>'+
      '<div class="bn-btns"><button class="btn pri" data-act="prot" data-g="20">+20 g</button><button class="btn" data-act="tab" data-v="fuel">Log meal</button></div></section>';
  }

  function bnClose(d,t,H){
    const lvD=day(d),lvT=examOn(d)?{...C().targets,cfaMin:Math.min(C().targets.cfaMin,30)}:C().targets,lvF=i=>window.LIVING?LIVING.fill(i,d,H.tot,lvT,lvD):'';
    const items=H.items.filter(i=>!(i.optional&&!i.done)),all=!!state.det.bnclose,show=all?items.length:7;
    const pct=Math.round(H.score*100);
    const row=i=>{
      const sk=habitStreak(i.k,d),lab=hlabel(i),priv=masked(i.k),dd=day(d);
      let act='',cls='bn-item'+(i.done?' done':'')+(i.skipped?' skipped':'');
      const more='<button type="button" class="bn-hm" data-act="hmore" data-key="'+i.k+'" aria-label="Note, icon or skip for '+esc(lab)+'">⋯</button>';
      const sub=i.skipped?'<span class="bn-sub">Skipped today</span>':(i.type&&!priv?'<span class="bn-sub">'+esc(i.sub)+'</span>':'');
      let badge='';
      if(sk>=2&&!i.skipped){
        const mt=sk>=30?30:sk>=14?14:sk>=7?7:0,nx=sk<7?7:sk<14?14:sk<30?30:0;
        const txt=(mt?mt+'-day medal · ':'')+sk+' days'+(nx?' · next at '+nx:'');
        badge='<span class="bn-streak'+(mt?' medal':'')+'" title="'+esc(txt)+'">'+(mt?bnIco('medal'):'')+'<span>'+esc(txt)+'</span></span>';
      }
      const tick='<span class="bn-tick">'+bnIco('tick')+'</span>',txt='<span class="bn-lbl"><span>'+esc(lab)+'</span>'+sub+'</span>';
      if(i.skipped)return '<div class="bn-row2">'+lvF(i)+'<div class="'+cls+' static">'+tick+txt+'</div>'+more+'</div>';
      if(i.type==='time'){
        const key=i.k==='wake'?'wake':'bed';
        const tb=i.done?'<span class="bn-tickb">'+tick+'</span>':'<button type="button" class="bn-tickb" data-act="stamp" data-key="'+key+'" aria-label="'+esc(lab)+': log the time now">'+tick+'</button>';
        return '<div class="bn-row2">'+lvF(i)+'<div class="'+cls+' timed">'+tb+txt+badge+'<input type="time" id="t-'+key+'" value="'+esc(dd[key]||'')+'" data-change="time" data-key="'+key+'" aria-label="'+esc(lab)+' time"></div>'+more+'</div>';
      }
      if(!i.type)act='data-act="habit" data-key="'+i.k+'" aria-pressed="'+!!i.done+'"';
      else if(!i.done&&i.type==='min')act='data-act="min" data-key="'+(i.k==='cfa'?'cfaMin':'studyMin')+'" data-n="15" aria-label="'+esc(lab)+': add 15 minutes"';
      else if(!i.done&&i.k==='water')act='data-act="nudge" data-key="water" data-n="250" aria-label="'+esc(lab)+': add 250 ml"';
      else if(!i.done&&i.k==='protein')act='data-act="prot" data-g="20" aria-label="'+esc(lab)+': add 20 g"';
      const body=tick+txt+badge;
      return '<div class="bn-row2">'+lvF(i)+(act?'<button type="button" class="'+cls+'" '+act+'>'+body+'</button>':'<div class="'+cls+' static">'+body+'</div>')+more+'</div>';
    };
    return '<section class="card bn-card bn-close" data-bn="close" aria-labelledby="bn-h-close">'+bnEye('check','Close the day','bn-h-close')+
      '<div class="bn-cprog"><div class="bn-ctop"><strong data-td="close-n">'+H.done+' of '+H.total+' done</strong><span class="bn-small" data-td="close-pct">'+pct+'%</span></div><div class="bn-bar" role="img" aria-label="'+pct+' percent of today’s items done"><i style="width:'+pct+'%"></i></div></div>'+
      '<div class="bn-list">'+items.slice(0,show).map(row).join('')+'</div>'+
      (items.length>7?'<button type="button" class="bn-moreb" data-bn="more" aria-expanded="'+all+'">'+(all?'Show fewer':'+'+(items.length-7)+' more')+'</button>':'')+'</section>';
  }

  /* "Review the day": the night review card. Habits and water/protein/study nudges live in the bento Close the day card, so this keeps only tomorrow, the two notes and the reviewed mark. */
  function reviewDayCard(d){
    const dd=day(d),tm=planFor(addDays(d,1))[0];
    let o='<section class="card hero"><h2>Review the day</h2>';
    if(!dd.bed&&d===todayStr())o+='<div class="row sp wrap"><span>Target bed time <b class="mono">'+esc(C().bed)+'</b></span><button class="btn pri" data-act="stamp" data-key="bed">In bed now</button></div><div class="sep"></div>';
    if(tm)o+='<div class="lbl">Tomorrow starts with</div><div style="margin-top:4px;font-size:14px"><b>'+esc(cshort(tm.c))+' · '+tm.min+' min</b><div class="muted" style="font-size:12px">'+esc(tm.label)+'</div></div><div class="sep"></div>';
    o+='<div class="stack"><label class="fld"><span>What went well today?</span><input type="text" data-change="well" value="'+esc(dd.well||'')+'" maxlength="160"></label><label class="fld"><span>What needs attention tomorrow?</span><input type="text" data-change="tmr" value="'+esc(dd.tmr||'')+'" maxlength="160"></label><div class="row wrap"><button class="btn'+(dd.reviewed?'':' pri')+'" data-act="reviewed">'+(dd.reviewed?'Reviewed. Tap to undo':'Mark day reviewed')+'</button><span class="muted" style="font-size:12px">Optional. Skipping it never changes your score.</span></div></div>';
    return o+'</section>';
  }

  function bnSleepH(x){
    try{const m=window.FIT&&FIT.sleep(x);if(m!=null)return m/60}catch(e){}
    const m=+day(x).sleepMin;if(m>=30)return m/60;
    let s=null;try{s=sleepHours(x)}catch(e){}
    return s;
  }
  /* semicircle dial: Poor under 6 h, Fair up to target minus half an hour, Good from there; needle at last night */
  function bnDial(h,tg){
    const mx=Math.max(10,Math.ceil(tg+1.5)),g0=Math.min(Math.max(tg-0.5,6),mx),cx=100,cy=98,r=78;
    const ang=v=>Math.PI*(1-clamp(v,0,mx)/mx),pt=(v,rr)=>[(cx+rr*Math.cos(ang(v))).toFixed(1),(cy-rr*Math.sin(ang(v))).toFixed(1)];
    const arc=(a,b,c)=>{if(b<=a)return '';const p0=pt(a,r),p1=pt(b,r);return '<path class="bn-dz '+c+'" d="M'+p0[0]+' '+p0[1]+' A'+r+' '+r+' 0 0 1 '+p1[0]+' '+p1[1]+'"/>'};
    const zone=h<6?'Poor':h<g0?'Fair':'Good',np=pt(h,r-12),lab=zone+', '+h.toFixed(1)+' hours last night';
    return '<div class="bn-dialw" data-td="sleep-dial"><svg class="bn-dial" viewBox="0 0 200 112" role="img" aria-label="'+esc(lab)+'">'+
      arc(0,6,'poor')+arc(6,g0,'fair')+arc(g0,mx,'good')+
      '<line class="bn-needle" x1="'+cx+'" y1="'+cy+'" x2="'+np[0]+'" y2="'+np[1]+'"/><circle class="bn-hub" cx="'+cx+'" cy="'+cy+'" r="5"/></svg>'+
      '<div class="bn-dialt"><b>'+zone+'</b> · '+h.toFixed(1)+' h</div></div>';
  }
  function bnSleep(d){
    const tg=+C().sleepTarget>0?+C().sleepTarget:8,nights=[];
    for(let i=6;i>=0;i--){const x=addDays(d,-i);nights.push({x,h:bnSleepH(x)})}
    const got=nights.filter(n=>n.h!=null),last=nights[6].h;
    const head=bnEye('moon','Sleep','bn-h-sleep');
    if(!got.length)return '<section class="card bn-card bn-sleep" data-bn="sleep" aria-labelledby="bn-h-sleep">'+head+'<p class="bn-empty">No sleep logged yet. It appears here once you log it or Fitbit syncs.</p></section>';
    const avg=got.reduce((a,n)=>a+n.h,0)/got.length,sc=Math.max(tg,...got.map(n=>n.h))*1.08;
    const bars=nights.map((n,i)=>{
      const hh=n.h==null?0:n.h/sc*100,c=n.h==null?'bn-b none':'bn-b'+(n.h<6?' low':'')+(i===6?' last':'');
      return '<div class="bn-bc"><div class="'+c+'" style="height:'+(n.h==null?3:Math.max(4,hh))+'%"></div></div>';
    }).join('');
    const dial=last!=null?bnDial(last,tg):'';
    const labs=nights.map(n=>'<div><b>'+(n.h==null?'–':n.h.toFixed(1))+'</b>'+DOW[parse(n.x).getDay()]+'</div>').join('');
    return '<section class="card bn-card bn-sleep" data-bn="sleep" aria-labelledby="bn-h-sleep">'+head+
      (last!=null?'<div class="bn-big" data-td="sleep-n">'+last.toFixed(1)+'<span> h last night</span></div>':'<div class="bn-big bn-dim" data-td="sleep-n">–<span> last night not logged</span></div>')+dial+
      (got.length>=2?'<div class="bn-small">Avg '+avg.toFixed(1)+' h over '+got.length+' nights</div>':'')+
      '<div class="bn-chart" role="img" aria-label="Sleep, last 7 nights, target '+tg+' hours"><div class="bn-bars">'+bars+'<div class="bn-tline" style="bottom:'+(tg/sc*100).toFixed(1)+'%"><span>'+tg+' h target</span></div></div></div>'+
      '<div class="bn-days">'+labs+'</div></section>';
  }

  function bnMoney(d){
    const cfg=C(),t=todayStr(),s=safeSpend(),ym=t.slice(0,7),ms=monthSpend(ym),lim=+cfg.limit;
    const over=s.leftToday<0,dt=parse(t),dim=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate(),mf=dt.getDate()/dim;
    let bar='',pace='';
    if(lim>0){
      const sp=ms.total/lim,bad=ms.total>lim;
      bar='<div class="bn-mbar'+(bad?' bad':'')+'" role="img" aria-label="'+Math.round(sp*100)+' percent of the monthly budget spent, '+Math.round(mf*100)+' percent of the month gone"><i style="width:'+clamp(sp*100,0,100)+'%"></i><u style="left:'+(mf*100).toFixed(1)+'%"></u><em style="left:'+clamp(mf*100,12,88).toFixed(1)+'%">Today</em></div>'+
        '<div class="bn-small"><b>'+inr(ms.total)+'</b> of '+inr(lim)+' this month</div>';
      pace=sp>mf+.05?'<div class="bn-pace warn">'+bnIco('clock')+'Ahead of pace</div>':'<div class="bn-pace good">'+bnIco('clock')+'On pace</div>';
    }
    return '<section class="card bn-card bn-money" data-bn="money"><button type="button" class="bn-tile" data-act="tab" data-v="money" aria-label="Money: '+(s.pool<=0?'over this month’s limit':over?'over today by '+inr(-s.leftToday):inr(s.leftToday)+' safe to spend today')+'. Open Money">'+
      bnEye('money','Money')+'<span class="bn-safe" data-td="safe">'+inr(Math.abs(s.leftToday))+'</span>'+
      '<span class="bn-small">'+(s.pool<=0?'over this month’s limit':over?'over today':'safe to spend today')+'</span>'+bar+pace+'</button></section>';
  }

  /* ---- week and month ---- */
  const bnHm=m=>m>=60?String(Math.round(m/6)/10).replace(/\.0$/,'')+'h':Math.round(m)+'m';
  const BN_CAT={Study:'dl',Writing:'dl',Semester:'hol',Career:'ev',Renewals:'ev',People:'ev'};
  function bnCtx(){let items=[];try{if(typeof calItems==='function')items=calItems().filter(i=>!i.done)}catch(e){}return {items,t:todayStr(),todos:state.todos.filter(x=>!x.done&&x.due)}}
  function bnDayItems(x,c){
    const out=[],ord={dl:0,ev:1,hol:2,gym:3,gymp:3,cfa:4};
    const wt=(t,tm)=>tkTm(tm)?t+' · '+bnT12(tm):t;
    c.items.forEach(i=>{if(i.every==='year'?i.d.slice(5)===x.slice(5):i.d===x)out.push({t:wt(i.t,i.time),k:BN_CAT[i.cat]||'ev',a:(BN_CAT[i.cat]==='dl'?'Deadline: ':'')+wt(i.t,i.time)})});
    c.todos.forEach(o=>{if(o.due===x)out.push({t:wt(o.title,o.time),k:'ev',a:'To-do: '+wt(o.title,o.time)})});
    const dd=day(x);
    if((dd.habits||{}).gym)out.push({t:'Gym',k:'gym',a:'Gym done'});
    else if(x>=c.t&&PLAN[DOW[parse(x).getDay()]].name!=='Rest'&&!examOn(x))out.push({t:'Gym',k:'gymp',a:'Gym planned',plan:1});
    if((dd.cfaMin||0)>0)out.push({t:'CFA '+bnHm(dd.cfaMin),k:'cfa',a:'CFA '+bnHm(dd.cfaMin)});
    if(parse(x).getDay()===0)out.push({t:'Weekly review',k:'ev',a:'Weekly review',plan:1});
    return out.map((o,i)=>[o,i]).sort((a,b)=>(ord[a[0].k]-ord[b[0].k])||(a[1]-b[1])).map(z=>z[0]);
  }
  const bnT12=t=>{const m=tkMin(t),h=Math.floor(m/60);return ((h+11)%12+1)+':'+String(m%60).padStart(2,'0')+(h>=12?' PM':' AM')};
  const bnChip=o=>'<span class="bn-chip k-'+o.k+'" title="'+esc(o.a)+'">'+esc(o.t)+'</span>';
  const BN_MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function bnWeekBody(d,c){
    const mon=mondayOf(d),cells=[];
    for(let i=0;i<7;i++){
      const x=addDays(mon,i),it=bnDayItems(x,c),dt=parse(x);
      cells.push('<div class="bn-dc'+(x===d?' today':'')+'" data-d="'+x+'"'+(x===d?' aria-current="date"':'')+'><div class="bn-dn"><span>'+DOW[dt.getDay()]+'</span><b>'+dt.getDate()+'</b></div><div class="bn-chips">'+(it.length?it.map(bnChip).join(''):'<span class="bn-none">Nothing</span>')+'</div></div>');
    }
    return '<div class="bn-week" data-td="weekgrid">'+cells.join('')+'</div>';
  }
  function bnMonthBody(d,c,cal){
    const first=parse(d.slice(0,7)+'-01');
    const y=first.getFullYear(),m=first.getMonth()+bnMem.off,fm=new Date(y,m,1),ym=fm.getFullYear()+'-'+String(fm.getMonth()+1).padStart(2,'0'),dim=new Date(fm.getFullYear(),fm.getMonth()+1,0).getDate();
    const ymd=n=>ym+'-'+String(n).padStart(2,'0'),start=mondayOf(ymd(1)),endD=ymd(dim),cells=[];
    let sel=bnMem.sel&&bnMem.sel.slice(0,7)===ym?bnMem.sel:(d.slice(0,7)===ym?d:ymd(1));
    for(let x=start,g=0;(x<=endD||parse(x).getDay()!==1)&&g<42;x=addDays(x,1),g++){
      const it=bnDayItems(x,c).filter(o=>!(cal&&o.plan)),out=x.slice(0,7)!==ym,dt=parse(x),mx=it.slice(0,2);
      /* Calendar tab only: faint sage tint = how much of that day was closed (today and past days with something logged) */
      let tint=-1;if(cal&&x<=c.t){try{const sc=habits(x).score;if(sc>0)tint=Math.round(clamp(sc,0,1)*100)}catch(e){}}
      const lab=DOW[dt.getDay()]+' '+dt.getDate()+' '+BN_MON[dt.getMonth()]+(tint>=0?', '+tint+' percent closed':'')+(it.length?': '+it.map(o=>o.a).join(', '):'');
      cells.push('<button type="button" class="bn-md'+(out?' out':'')+(tint>=0?' tint':'')+(x===d?' today':'')+(x===sel?' sel':'')+'"'+(tint>=0?' style="--tint:'+tint+'"':'')+' data-bn="sel" data-d="'+x+'" aria-label="'+esc(lab)+'"'+(x===d?' aria-current="date"':'')+'><span class="bn-mn">'+dt.getDate()+'</span>'+
        '<span class="bn-chips">'+mx.map(bnChip).join('')+(it.length>2?'<span class="bn-plus">+'+(it.length-2)+'</span>':'')+'</span>'+
        '<span class="bn-mdots" aria-hidden="true">'+it.slice(0,4).map(o=>'<i class="k-'+o.k+'"></i>').join('')+'</span></button>');
    }
    const selIt=bnDayItems(sel,c),sdt=parse(sel);
    const list='<div class="bn-daylist" data-td="daylist"><h3>'+DOW[sdt.getDay()]+' '+sdt.getDate()+' '+BN_MON[sdt.getMonth()]+'</h3>'+(selIt.length?'<ul>'+selIt.map(o=>'<li class="k-'+o.k+'"><i></i>'+esc(o.t)+'</li>').join('')+'</ul>':'<p class="bn-small">Nothing planned.</p>')+'</div>';
    const sl=DOW[sdt.getDay()]+' '+sdt.getDate()+' '+BN_MON[sdt.getMonth()];
    const addRow=cal?'<form class="cal-add" data-bn-form="add" data-d="'+sel+'" autocomplete="off"><label for="cal-add" style="position:absolute;left:-9999px">Add to '+esc(sl)+'</label><input id="cal-add" type="text" maxlength="140" enterkeyhint="done" placeholder="Add to '+esc(sl)+', e.g. dentist 4pm"><button type="submit" class="btn pri" data-bn="add">Add</button></form><p class="bn-small cal-msg" id="cal-msg" role="status" hidden></p>':'';
    /* highlights: only numbers the app can compute */
    let gym=0,cfa=0,dl=0;
    for(let n=1;n<=dim;n++){const x=ymd(n),dd=day(x);if((dd.habits||{}).gym)gym++;cfa+=+dd.cfaMin||0;dl+=c.items.filter(i=>i.cat==='Study'&&i.d===x).length}
    const ms=monthSpend(ym),lim=+C().limit,hl=[
      '<div class="bn-hl k-gym"><div class="bn-hll">Gym</div><div class="bn-hlv">'+gym+'</div><div class="bn-small">'+(gym===1?'session':'sessions')+'</div></div>',
      '<div class="bn-hl k-cfa"><div class="bn-hll">CFA</div><div class="bn-hlv">'+(Math.round(cfa/6)/10)+' h</div><div class="bn-small">logged</div></div>',
      '<div class="bn-hl k-dl"><div class="bn-hll">Deadlines</div><div class="bn-hlv">'+dl+'</div><div class="bn-small">open</div></div>',
      '<div class="bn-hl k-ev"><div class="bn-hll">Spent</div><div class="bn-hlv">'+inr(ms.total)+'</div><div class="bn-small">'+(lim>0?'of '+inr(lim):'this month')+'</div></div>'].join('');
    return {title:BN_MON[fm.getMonth()]+' '+fm.getFullYear(),
      html:'<div class="bn-dow" aria-hidden="true">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(s=>'<span><span class="bn-dl">'+s+'</span><span class="bn-ds">'+s[0]+'</span></span>').join('')+'</div><div class="bn-month" role="group" aria-label="'+BN_MON[fm.getMonth()]+' '+fm.getFullYear()+'" data-td="monthgrid">'+cells.join('')+'</div>'+list+addRow+
        '<div class="bn-hls" data-td="highlights"><div class="bn-hlh">This month</div>'+hl+'</div>'};
  }
  function bnWeek(d){
    const c=bnCtx();
    return '<section class="card bn-card bn-weekc" data-bn="week" aria-labelledby="bn-h-week"><div class="bn-wkrow">'+bnEye('cal','This week','bn-h-week')+'<button type="button" class="bn-mlink" data-act="tab" data-v="cal">Month ›</button></div>'+
      '<div class="bn-pills" data-td="weekline">'+bnPills(d)+'</div>'+bnWeekBody(d,c)+'</section>';
  }

  /* ---- Coming up: the next open deadline as a big number, then the next three dated items ---- */
  function bnNextDeadline(t){return acadList().filter(a=>a.d&&!a.done&&diff(a.d,t)>=0).sort((a,b)=>a.d<b.d?-1:1)[0]}
  function bnComing(d){
    const t=todayStr(),nx=bnNextDeadline(t),c=bnCtx(),L=[];
    c.items.forEach(i=>{
      let dt=i.d;if(i.every==='year'){dt=t.slice(0,4)+'-'+i.d.slice(5);if(dt<t)dt=(+t.slice(0,4)+1)+'-'+i.d.slice(5)}
      if(dt<t||(nx&&i.id==='acad-'+nx.id))return;
      L.push({d:dt,tm:tkTm(i.time)?i.time:'',t:i.t})});
    c.todos.forEach(o=>{if(o.due>=t)L.push({d:o.due,tm:tkTm(o.time)?o.time:'',t:o.title})});
    L.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.tm<b.tm?-1:a.tm>b.tm?1:0);
    const rows=L.slice(0,3).map(o=>{const dt=parse(o.d);
      return '<li><span class="bn-cd">'+DOW[dt.getDay()]+' '+dt.getDate()+'</span><span class="bn-ct">'+esc(short(o.t,48))+(o.tm?' · '+esc(bnT12(o.tm)):'')+'</span></li>'}).join('');
    let hero='';
    if(nx){const n=diff(nx.d,t);
      hero='<div class="bn-chero" data-td="coming-next"><div class="bn-big '+(n<=1?'now':'')+'">'+(n===0?'Today':n===1?'Tomorrow':n+' <span>days</span>')+'</div><div class="bn-cht">'+esc(short(nx.t,60))+'</div></div>'}
    return '<section class="card bn-card bn-coming" data-bn="coming" aria-labelledby="bn-h-coming">'+bnEye('clock','Coming up','bn-h-coming')+
      (hero||rows?hero+(rows?'<ul class="bn-clist">'+rows+'</ul>':''):'<p class="bn-empty">Nothing coming up.</p>')+'</section>';
  }

  /* own clicks: Week or Month, month arrows, day select, "+N more", and the Clear your head Send button (calls the existing vxSend on this textarea) */
  document.addEventListener('click',ev=>{
    const s=ev.target.closest&&ev.target.closest('[data-bn="send"]');
    if(s){ev.preventDefault();ev.stopPropagation();const ta=document.getElementById('bn-vx');if(ta&&typeof vxSend==='function'){ta.id='vx-text';try{vxSend()}finally{setTimeout(()=>{ta.id='bn-vx'},0)}}return}
  },true);
  document.addEventListener('click',ev=>{
    const b=ev.target.closest&&ev.target.closest('[data-bn]');if(!b)return;const a=b.dataset.bn;
    if(a==='more'){state.det.bnclose=!state.det.bnclose;render();return}
    if(a==='mon'){bnMem.off=+b.dataset.n?bnMem.off+ +b.dataset.n:0;bnMem.sel=null;render();return}
    if(a==='sel'){bnMem.sel=b.dataset.d;render();return}
  });
  document.addEventListener('input',ev=>{
    const t=ev.target;if(!t||!t.classList||!t.classList.contains('bn-cap'))return;
    try{if(typeof vxSet==='function')vxSet('ld.voice.draft',t.value)}catch(e){}
  });

  /* A new Today card must name the card it replaces. */
  vToday=function(){
    const d=state.date,cfg=C(),T=cfg.targets,H=habits(d),dd=day(d),tot=totals(d),t=todayStr();
    const plan=PLAN[DOW[parse(d).getDay()]];
    const per=dayPeriod(),ex=examOn(d),sun=parse(d).getDay()===0,ritual=sun&&d===t;
    const ne=ex?examsFrom(d)[0]:null,si=streakInfo(),run=si.run,left=H.total-H.done;

    /* ---- hero: greeting, date once, ONE line, three quick-log buttons ---- */
    const mode=ex&&ritual?'Exam week · Sunday review':ex?'Exam week':sun?'Sunday review':PERL[per];
    let line;
    const rw=ex?runway(d):'';
    if(rw)line=rw;
    else if(ne){const n=diff(ne.d,d);line=cshort(ne.c)+' '+ne.k.toLowerCase()+(n===0?' today':n===1?' tomorrow':' in '+n+' days')}
    else if(per==='night')line=dd.bed?'In bed. Sleep well.':'Wind down · bed by '+cfg.bed;
    else if(ritual)line='Sunday review today';
    else if(per==='morning')line=plan.name==='Rest'?'Rest day':(prog(d)?PROGRAM.label(d,plan):plan.name)+' · '+h12(cfg.gymTime);
    else line=left?left+(left===1?' habit left':' habits left'):'All habits done';
    {const f=[];if(H.total>0)f.push(H.done+' of '+H.total+' done');
      const wl=Math.round(T.waterMl-tot.water);if(T.waterMl>0&&wl>0&&tot.water>=0)f.push('water '+wl+' ml to go');
      if(f.length)line+=' · '+f.join(' · ')}
    const nav='<div class="td-nav"><button class="btn sm icon-btn" data-act="day" data-n="-1" aria-label="Previous day">‹</button>'+(d!==t?'<button class="btn sm" data-act="day" data-n="0">Today</button>':'')+'<button class="btn sm icon-btn" data-act="day" data-n="1" aria-label="Next day">›</button></div>';
    const hero=bnHead(d,{mode,line,nav});

    /* ---- card registry (same keys as LOOK_CARDS) ---- */
    const reg={
      wake:()=>wakeCard(d),plan:()=>per==='night'?onDate(addDays(d,1),planToday):planToday(),mob:()=>mobBlock(d),rate:()=>rateCard().replace(/<small>slept about [\d.]+ h<\/small>/,'<small>tap one for each</small>'),weigh:()=>weighCard(d),gym:()=>gymCard(d),
      next:()=>'',creatine:()=>creatineCard(d),close:()=>reviewDayCard(d),week:()=>ritual?ritualCard(d):weekCard(),
      top3:()=>top3Card(),trackers:()=>trackersCard(d),habits:()=>habitsCard(d,H),body:()=>bodyCard(d),coming:()=>comingCard(),note:()=>noteCard(dd),life:()=>lifeTile()
    };
    /* How are you? only at night, after 8 PM, or when looking at another day */
    const nowH=new Date().getHours(),rateOk=per==='night'||d!==t||(nowH>=20&&nowH<24);
    let top=per==='morning'?(ex?['plan','wake','gym']:['wake','plan','gym'])
      :per==='night'?['close']:['plan','gym','creatine'];
    if(rateOk)top.push('rate');
    if(sun)top.unshift('week');
    /* not logged waking yet (today, not at night): one slim strip under the header, and nowhere else on the page */
    const wake=d===t&&per!=='night'&&!dd.wake&&!LOOK.hidden.includes('wake');
    if(wake)top=top.filter(k=>k!=='wake');
    const strip=wake?'<div class="bn-wake bn-span" data-bn="wake">'+wakeCard(d)+'</div>':'';
    const ALL=['trackers','rate','body','mob','plan','life','note','week','wake','weigh','gym','creatine','close'];
    const rest=ALL.filter(k=>!top.includes(k)&&!(wake&&k==='wake')&&!(per==='night'&&k==='plan'));
    const html=a=>lookSort(a).map(k=>reg[k]()).filter(Boolean).join('');

    const more=moreRow(d,t,si,run).replace('@@REST@@','<details class="td-sub" data-det="alltoday"'+(state.det.alltoday?' open':'')+'><summary>All of today</summary><div class="grid w2" style="margin-top:0">'+html(rest)+'</div></details>');
    const nd=needsCard(d,t),H1=!LOOK.hidden.includes('habits');
    const bento='<i class="td-hero" hidden aria-hidden="true"></i><div class="bn-grid" data-bn="grid">'+hero+strip+bnWeek(d)+bnComing(d)+bnWater(d,tot,T)+bnProtein(d,tot,T,cfg)+bnClear(d,per,cfg)+(H1?bnClose(d,t,H):'')+bnSleep(d)+'<!--td:paper-->'+(nd?'<div class="bn-needs bn-span">'+nd+'</div>':'')+'</div>';
    return bento+(window.NIGHT&&NIGHT.card?NIGHT.card(per,d):'')+
      (window.PROGRAM&&PROGRAM.photoDue(d)?'<div class="grid">'+PROGRAM.photoCard(d)+'</div>':'')+
      '<div class="grid w2">'+html(top)+'</div>'+
      more;
  };

  /* ---------- Progress ---------- */
  const PV=[['week','Week'],['body','Body'],['habits','Habits'],['money','Money'],['more','More']];
  vProgress=function(){
    const cfg=C(),t=todayStr(),lw=lastWeight();
    const cur=lw?lw.w:cfg.startWeight,lost=cfg.startWeight-cur,togo=cur-cfg.goalWeight;
    const pv=PV.some(x=>x[0]===state.progView)?state.progView:(state.progView='week');
    const hero=secHero({scene:'ridge',eyebrow:'Progress · '+dlabel(t),title:'Weight',number:String(cur),unit:'kg',
      sub:(togo<=0?'Goal of '+cfg.goalWeight+' kg reached':togo.toFixed(1)+' kg to go')+', started at '+cfg.startWeight+' kg'+(lw?'':'. Weigh in each morning')+'.',
      chips:lost>0?[{text:lost.toFixed(1)+' kg down',tone:'good'}]:[]});
    let body='';
    if(pv==='week')body='<div class="grid">'+weekCard()+insightsCard()+patternsCard()+'</div>';
    else if(pv==='body'){
      const wd=state.date,wc=day(wd).waist;
      body='<div class="grid w2"><section class="card"><h2>Weight against plan</h2>'+chart()+'<p class="faint" style="font-size:12px;margin:10px 0 0">'+(prog(t)?'The line is your 7-day average weight; the dashed line runs through the plan checkpoints (68.5 kg at the end of week 4, '+cfg.goalWeight+' kg at the end of week 8).':'The dashed line is the pace to '+cfg.goalWeight+' kg.')+'</p></section>'+
        (prog(t)?'<section class="card"><h2>Weekly check-in<small>'+dlabel(wd)+'</small></h2>'+PROGRAM.checkinHtml(wd)+'<p class="muted" style="font-size:12px;margin:10px 0 0">Take photos on Sundays ending weeks 2, 4, 6 and 8: front, side, back, same light.</p></section>':'<section class="card"><h2>Weekly check-in<small>'+dlabel(wd)+'</small></h2><div class="fgrid"><label class="fld"><span>Waist at navel (cm)</span><input type="number" step="0.1" inputmode="decimal" id="waist" value="'+(wc??'')+'" data-change="waist"></label></div><p class="muted" style="font-size:12px;margin:10px 0 0">Measure once a week, same time and conditions. Take photos on weeks 0, 2, 4, 6 and 8.</p></section>')+
        bmiCard()+sleepCard()+'</div><div class="grid">'+picsCard()+'</div>';
    }else if(pv==='habits'){
      const last7=[];for(let i=6;i>=0;i--)last7.push(addDays(t,-i));
      const lg7=last7.filter(d=>habits(d).done>0),wkpct=lg7.length?sum(lg7,d=>score(d))/lg7.length:0;
      const gymWk=last7.filter(d=>(day(d).habits||{}).gym).length;
      const bars=last7.map(d=>{const s=score(d);return '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:0"><div style="height:90px;width:100%;display:flex;align-items:flex-end;justify-content:center"><div style="width:70%;max-width:34px;height:'+Math.max(4,s*100)+'%;border-radius:8px 8px 3px 3px;background:'+(s>=.7?'var(--accent)':'var(--line2)')+'"></div></div><span class="mono faint" style="font-size:11px">'+DOW[parse(d).getDay()]+'</span></div>'}).join('');
      body='<div class="grid"><section class="card"><h2>Consistency</h2>'+statRow([{label:'Streak',value:streak()+' d'},{label:'7-day score',value:Math.round(wkpct*100)+'%'},{label:'Gym this week',value:String(gymWk)}])+
        '<div class="row" style="gap:6px;margin-top:16px;align-items:flex-end">'+bars+'</div><p class="faint" style="font-size:12px;margin:10px 0 0">A day counts toward the streak at 70% or higher.</p>'+(()=>{try{const sw=window.ACT&&ACT.swaps(last7);return sw?'<p class="muted" data-td="swaps" style="font-size:13px;margin:6px 0 0">'+esc(sw)+'</p>':''}catch(e){return ''}})()+'</section></div>'+'<div class="grid">'+weeklyCard()+'</div>'+heatCard()+'<div class="grid">'+moodCard()+'</div>';
    }else if(pv==='money'){
      const ms=monthSpend(t.slice(0,7));
      body='<div class="grid"><section class="card"><h2>Money this month</h2><div class="row sp"><span class="mono mid">'+inr(ms.total)+'</span><span class="muted" style="font-size:13px">of '+inr(cfg.limit)+'</span></div><div class="bar '+(ms.total>cfg.limit?'bad':'')+'" style="margin-top:10px"><i style="width:'+clamp(ms.total/cfg.limit*100,0,100)+'%"></i></div></section>'+monthCard()+'</div>';
    }else{
      const si=streakInfo(),wk=weekIndex(t),plan=PLAN[DOW[parse(t).getDay()]];
      const planTxt=prog(t)?PROGRAM.label(t,plan):wk<1?('Starts '+dlabel(cfg.planStart)):(wk>cfg.planWeeks?'Complete':('Week '+wk+' of '+cfg.planWeeks+' · '+plan.name));
      body='<div class="grid"><section class="card quiet"><h2>Streak and plan</h2>'+statRow([{label:'Streak',value:si.run+' d'},{label:'Best',value:si.best+' d'},{label:'Freezes',value:String(si.tok),sub:si.used?si.used+' used':'none used'}])+
        '<p class="muted" style="font-size:13px;margin:12px 0 0">'+(prog(t)?'8-week programme: ':'8-week plan: ')+esc(planTxt)+'. A freeze covers one missed day automatically; you earn one for every 7 good days, up to 2.</p></section></div>';
    }
    return '<div class="row td-back"><button class="btn sm ghost" data-act="tab" data-v="today">‹ Back to Today</button></div>'+hero+subNav(PV,pv,'progview')+body;
  };

  /* own delegation: Progress sub-nav and the Sunday questions */
  document.addEventListener('click',ev=>{
    const b=ev.target.closest&&ev.target.closest('[data-act="progview"]');if(!b)return;
    state.progView=b.dataset.v;render();
  });
  /* settle-up button: pick Money > People before the shared tab handler navigates */
  document.addEventListener('click',ev=>{
    if(ev.target.closest&&ev.target.closest('[data-td="settle-go"]'))state.mm='people';
  },true);
  document.addEventListener('change',ev=>{
    const w=ev.target.closest&&ev.target.closest('[data-change="wkt"]');
    if(w){
      const n=Math.round(+w.value),k=w.dataset.k;
      if(WK_ORD.includes(k)&&n>=1&&n<=7)saveCfg({weekly:{...weeklyCfg(),[k]:n}});else scheduleRender();
      return;
    }
  });
  /* Sunday review: pick a focus idea, accept or skip the lighter week (both with Undo) */
  document.addEventListener('click',ev=>{
    const b=ev.target.closest&&ev.target.closest('[data-x="pickfocus"],[data-x="deloadok"],[data-x="deloadno"]');if(!b)return;
    ev.preventDefault();ev.stopPropagation();
    const t=todayStr(),x=b.dataset.x;
    if(x==='pickfocus'){
      const old=day(t).focus||'',v=String(b.dataset.v||'').slice(0,160);
      dbSetDay(t,{focus:v});toast('Next week’s focus: '+v,{undo:()=>dbSetDay(t,{focus:old})});return;
    }
    if(x==='deloadok'){
      const w=+b.dataset.w;if(!(w>=2&&w<=9))return;
      const prev=C().program,keep=prev?JSON.parse(JSON.stringify(prev)):{};
      saveCfg({program:{...keep,deload:[w]}});
      toast('Next week is a lighter week',{undo:()=>saveCfg({program:keep})});return;
    }
    dbSetDay(t,{deloadNo:true});toast('Okay, not this week',{undo:()=>dbSetDay(t,{deloadNo:false})});
  },true);
  /* the Sunday push opens #sunday: Today, scrolled to the review */
  function openSunday(){
    try{
      state.view='today';state.date=todayStr();render();
      setTimeout(()=>{const r=document.querySelector('[data-td=ritual]');if(r&&r.scrollIntoView)r.scrollIntoView({block:'start'})},60);
    }catch(e){}
  }
  try{if(/sunday/i.test(location.hash||'')||/[?&]sunday\b/.test(location.search||'')){let g=0;const w=()=>{if(window.LD&&LD.ready)openSunday();else if(g++<100)setTimeout(w,100)};setTimeout(w,0)}}catch(e){}
  window.addEventListener('hashchange',()=>{if(/sunday/i.test(location.hash||''))openSunday()});
  window.TODAY={weekLine,proteinPace,runway,finished,openSunday};

  /* ---------- Release 3: Calendar tab ----------
     A page of its own: month grid (day tint = how much of that day was closed), the selected day's list, and a one-line add box. */
  window.vCalendar=function(){
    const t=todayStr(),m=bnMonthBody(t,bnCtx(),true);
    return '<div class="cal-page"><section class="card bn-card bn-cal" data-bn="cal" aria-labelledby="cal-h"><div class="cal-top"><h2 id="cal-h">'+m.title+'</h2><div class="cal-nav">'+
      '<button type="button" class="btn icon-btn" data-bn="mon" data-n="-1" aria-label="Previous month">‹</button>'+
      '<button type="button" class="btn" data-bn="mon" data-n="0">Today</button>'+
      '<button type="button" class="btn icon-btn" data-bn="mon" data-n="1" aria-label="Next month">›</button></div></div>'+m.html+'</section></div>';
  };
  /* render() in index.html has a fixed view map and cannot be hand-edited (build.py needs a missing source), so wrap it:
     the Calendar view does the same steps render() does; every other view goes to the original. */
  try{
    const _render=render;
    render=function(){
      if(state.view!=='cal')return _render.apply(this,arguments);
      pendingRender=false;EXC={};renderTabs();
      $('#ttl').textContent='Calendar';
      document.body.dataset.view='cal';applyHues();try{wallApply()}catch(e){}try{document.body.dataset.period=dayPeriod()}catch(e){}
      $('#eyebrow').textContent=dlabel(state.date)+(state.date===todayStr()?' · today':'');
      document.body.classList.remove('wmode');
      try{localStorage.removeItem('lifeDash.mode')}catch(e){}
      $('#app').innerHTML=vCalendar();
      if(!$('#dock').contains(document.activeElement))renderDock();
      setSync(state.sync);updateStill();checkWins();
    };
  }catch(e){}
  /* the add box: the existing capture does the work (to-do with due date and time, Undo toast); money is not taken from here */
  async function calAdd(form){
    const inp=form.querySelector('input'),text=(inp.value||'').trim(),msg=document.getElementById('cal-msg');if(!text)return;
    const say=m=>{if(msg){msg.textContent=m;msg.hidden=!m}};
    const ts=Date.now();let money=false;
    try{money=vxItems(text,ts).items.some(it=>it.kind!=='ask'&&it.kind!=='todo'&&wlIsMoney(it))}catch(e){}
    if(money){say('Use Clear your head for money');return}
    const w=vxWhen(text),title=wlUp(w.title.replace(/^to\s+/i,'')).slice(0,140);if(!title){say('Type what to add');return}
    const it={kind:'todo',title,due:form.dataset.d,date:todayStr(),auto:true,src:'voice-'+ts+'#0'};
    if(w.time){it.time=w.time;it.remind='at'}
    inp.value='';say('');
    const r=await vxApply([it],ts);vxToast(r,0);render();
  }
  document.addEventListener('submit',ev=>{const f=ev.target.closest&&ev.target.closest('[data-bn-form="add"]');if(!f)return;ev.preventDefault();calAdd(f)});

  document.addEventListener('change',ev=>{
    const el=ev.target.closest&&ev.target.closest('[data-change="revfix"],[data-change="revfocus"]');if(!el)return;
    const v=String(el.value||'').trim().slice(0,160);
    /* nothing else on screen shows these; skip the re-render, which would replace the field being tabbed into */
    const sr=scheduleRender;scheduleRender=function(){};
    try{dbSetDay(todayStr(),el.dataset.change==='revfix'?{fix:v}:{focus:v})}finally{scheduleRender=sr}
  });
})();
