/* ---------- Today and Progress (design layer B1) ----------
   Overrides vToday, vProgress and dayPeriod by reassignment. Composes the existing card functions;
   keeps the reg card registry and LOOK.order / LOOK.hidden semantics. No top-level names. */
(function(){
  if(typeof vToday!=='function'||typeof secHero!=='function')return;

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
        '.td-prog{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--s2)}'+
        '.td-pi{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;min-width:0}'+
        '.td-pl{font-size:11px;color:var(--mute);letter-spacing:.06em;text-transform:uppercase}.td-pv{font-size:13px;white-space:nowrap}'+
        '.td-exam{margin-top:var(--s4);padding:var(--s3) var(--s4)!important}'+
        '.td-exam__row{display:flex;flex-wrap:wrap;gap:var(--s2) var(--s5);margin-top:var(--s2)}'+
        '.td-ex{display:flex;align-items:baseline;gap:var(--s2);min-width:0;font-size:13px}'+
        '.td-ex b{font:500 22px/1 var(--font-display);color:var(--accent2)}'+
        '.td-ex span{color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:22ch}'+
        '.td-exam p{margin:var(--s2) 0 0;font-size:12px}'+
        '.td-glance{margin-top:var(--s4)}#app>.card,#app>.grid,#app>details{margin-top:var(--s4)}'+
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
        '.td-ritual{grid-column:1/-1}'+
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
  const examsFrom=d=>acadList().filter(a=>a.d&&!a.done&&(a.k==='Exam'||a.k==='Test'||a.k==='Submission')&&diff(a.d,d)>=0).sort((a,b)=>a.d<b.d?-1:1);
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
  /* the one target furthest behind that can still be reached this week */
  function weeklyChip(){
    const c=weeklyStreaks().filter(r=>r.need>0&&r.need<=r.left).sort((a,b)=>b.need-a.need)[0];
    return c?'<span class="pill warn" data-td="wkchip">'+c.label+' '+c.count+' of '+c.target+' this week</span>':'';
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

  function examBanner(d){
    const ups=examsFrom(d).slice(0,3);
    return '<section class="card quiet td-exam" data-td="exam"><div class="lbl">Exam week</div>'+
      (ups.length?'<div class="td-exam__row">'+ups.map(a=>{const n=diff(a.d,d);return '<div class="td-ex"><b class="mono">'+(n===0?'Today':n+' d')+'</b><span>'+cdot(a.c)+esc(cshort(a.c))+' · '+esc(a.k)+'</span></div>'}).join('')+'</div>':'')+
      '<p class="faint">CFA eases to 30 min, the gym is optional and the streak bar drops to 60%.</p></section>';
  }

  function ritualCard(d){
    const dd=day(d),prev=day(addDays(d,-7)).focus;
    let w=weekCard().replace(/^<section class="card">/,'').replace(/<\/section>$/,'')
      .replace('<h2>Weekly review','<h2>Sunday review')
      .replace('<span>Your reflection</span>','<span>What worked this week?</span>')
      .replace('placeholder="What worked this week? One thing to change next week."','placeholder="The habit, routine or choice that paid off"');
    try{const sw=window.ACT&&ACT.swaps([0,1,2,3,4,5,6].map(i=>addDays(d,-i)));if(sw)w=w.replace('<div class="rgrid">','<p class="muted" data-td="swaps" style="font-size:13px;margin:0 0 var(--s3)">'+esc(sw)+'</p><div class="rgrid">')}catch(e){}
    return '<section class="card td-ritual" data-td="ritual">'+
      (prev?'<p class="td-last">Last week you chose: <b>'+esc(prev)+'</b></p>':'')+w+
      (prog(d)?'<div class="sep"></div><h2 style="font-size:18px;margin:0 0 var(--s3)">Check-in</h2>'+PROGRAM.checkinHtml(d)+'<div class="sep"></div>':'')+
      '<div class="td-q"><label class="fld"><span>One thing to change</span><input type="text" id="revfix" data-change="revfix" maxlength="160" value="'+esc(dd.fix||'')+'" placeholder="Small and specific"></label>'+
      '<label class="fld"><span>Next week’s single focus</span><input type="text" id="revfocus" data-change="revfocus" maxlength="160" value="'+esc(dd.focus||'')+'" placeholder="One thing, said plainly"></label></div></section>';
  }

  /* ---------- Today (calm layout): hero, one progress strip, Needs you, habits, Top 3 + next, paper, More ---------- */
  const h12=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(String(t||''));if(!m)return String(t||'');const h=+m[1];return ((h+11)%12+1)+':'+m[2]+(h>=12?' PM':' AM')};
  const ringSvg=(f,tone)=>{const r=15,c=2*Math.PI*r,v=Math.max(0,Math.min(1,f||0));return '<svg class="td-ring" viewBox="0 0 38 38" width="38" height="38" aria-hidden="true"><circle cx="19" cy="19" r="'+r+'" fill="none" stroke="var(--hair2)" stroke-width="4"/><circle cx="19" cy="19" r="'+r+'" fill="none" stroke="'+(tone||'var(--accent)')+'" stroke-width="4" stroke-linecap="round" stroke-dasharray="'+(c*v).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 19 19)"/></svg>'};
  function progressStrip(d,H,tot,dd,T){
    const kf=Math.max(0,tot.kcal||0),st=+dd.steps||0;
    const it=[
      {k:'habits',l:'Habits',f:H.total?H.done/H.total:0,v:H.done+'/'+H.total},
      {k:'water',l:'Water',f:tot.water/T.waterMl,v:L1(tot.water)+'/'+L1(T.waterMl)+' L'},
      {k:'protein',l:'Protein',f:tot.p/T.protein,v:Math.round(tot.p)+'/'+T.protein+' g'},
      st>0||!(kf>0)?{k:'steps',l:'Steps',f:st/(T.steps||9000),v:st>=1000?(st/1000).toFixed(1).replace(/\.0$/,'')+'k':String(st)}
        :{k:'kcal',l:'Calories',f:kf/T.kcal,v:Math.round(kf)+' kcal'}
    ];
    return '<section class="card td-glance" data-td="progress"><div class="td-h">Today</div><div class="td-prog">'+it.map(x=>
      '<div class="td-pi" data-td="ring" data-k="'+x.k+'">'+ringSvg(x.f,x.f>=1?'var(--good)':'')+'<span class="td-pl">'+x.l+'</span><b class="td-pv mono">'+x.v+'</b></div>').join('')+'</div>'+(window.FIT?FIT.sleepLine(d):'')+'</section>';
  }
  /* Needs you: one list. Money, questions, setup choices, deadlines, nudges, suggestions. Three rows show; the rest open with "Show all". */
  function needsCard(d,t){
    const R=[];
    wlConfirmRows().forEach(h=>R.push(h));
    const cr=cutRow();if(cr)R.push(cr);
    if(d===t){
      acadList().filter(a=>a.d&&!a.done&&diff(a.d,t)<=0&&diff(a.d,t)>=-7).sort((a,b)=>a.d<b.d?-1:1).slice(0,3).forEach(a=>{const n=diff(a.d,t);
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
    propRows().forEach(h=>R.push(h));
    const wl=wisprLine();
    if(!R.length&&!wl)return '';
    const all=!!state.det.needs,show=all?R.length:3;
    const body=R.length?'<div class="list nd-list">'+R.map((h,i)=>i<show?h:h.replace('<div class="li ','<div hidden class="li ')).join('')+'</div>'+
      (R.length>3?'<button class="btn sm ghost nd-more" data-x="needsall" aria-expanded="'+all+'">'+(all?'Show fewer':'Show all '+R.length)+'</button>':''):'';
    return '<section class="card" id="needs" data-td="needs"><div class="td-h">Needs you'+(R.length?'<b class="nd-count" data-td="needs-n">'+R.length+'</b>':'')+'</div>'+body+propBulk()+wl+'</section>';
  }
  function moreRow(d,t,planTxt,si,run,H){
    const steps=setupSteps();
    const line=[run+' day streak'+(si.best>run?' · best '+si.best:''),si.tok?si.tok+' freeze'+(si.tok>1?'s':''):'',planTxt,
      [3,7,14,30].includes(run)?'★ '+run+'-day milestone':'',H.score>=barOf(d)&&H.score<1?'Streak safe':''].filter(Boolean).join(' · ');
    return '<details class="fold td-more" data-det="more"'+(state.det.more?' open':'')+'><summary>More</summary><div class="td-morebody">'+
      '<a class="td-link" href="#" data-act="tab" data-v="progress">Progress and weekly review<span>›</span></a>'+
      '<div class="td-meta" data-td="streak">'+esc(line)+(d===t?weeklyChip():'')+'</div>'+
      (steps.length?'<details class="td-sub" data-det="setup"'+(state.det.setup?' open':'')+'><summary>Finish setting up<span>'+steps.length+' left</span></summary><div class="list">'+steps.map(x=>'<div class="li"><div class="m"><b>'+x[0]+'</b><span>'+x[1]+'</span></div></div>').join('')+'</div><button class="btn sm ghost" data-x="setuphide">Hide</button></details>':'')+
      '@@REST@@</div></details>';
  }

  vToday=function(){
    const d=state.date,cfg=C(),T=cfg.targets,H=habits(d),dd=day(d),tot=totals(d),t=todayStr();
    const wk=weekIndex(d),plan=PLAN[DOW[parse(d).getDay()]];
    const planTxt=prog(d)?PROGRAM.label(d,plan):wk<1?('Plan starts '+dlabel(cfg.planStart)):(wk>cfg.planWeeks?'Plan complete':('Week '+wk+' · '+plan.name));
    const nx=acadList().filter(a=>a.d&&!a.done&&diff(a.d,t)>=0).sort((a,b)=>a.d<b.d?-1:1)[0];
    const per=dayPeriod(),ex=examOn(d),sun=parse(d).getDay()===0,ritual=sun&&d===t;
    const ne=ex?examsFrom(d)[0]:null,si=streakInfo(),run=si.run,left=H.total-H.done;

    /* ---- hero: greeting, date once, ONE line, three quick-log buttons ---- */
    const mode=ex&&ritual?'Exam week · Sunday review':ex?'Exam week':sun?'Sunday review':PERL[per];
    let line;
    if(ne){const n=diff(ne.d,d);line=cshort(ne.c)+' '+ne.k.toLowerCase()+(n===0?' today':n===1?' tomorrow':' in '+n+' days')}
    else if(per==='night')line=dd.bed?'In bed. Sleep well.':'Wind down · bed by '+cfg.bed;
    else if(ritual)line='Sunday review today';
    else if(per==='morning')line=plan.name==='Rest'?'Rest day':(prog(d)?PROGRAM.label(d,plan):plan.name)+' · '+h12(cfg.gymTime);
    else line=left?left+(left===1?' habit left':' habits left'):'All habits done';
    const nav='<div class="td-nav"><button class="btn sm icon-btn" data-act="day" data-n="-1" aria-label="Previous day">‹</button>'+(d!==t?'<button class="btn sm" data-act="day" data-n="0">Today</button>':'')+'<button class="btn sm icon-btn" data-act="day" data-n="1" aria-label="Next day">›</button></div>';
    const quick='<div class="sec-hero__chips td-quick">'+
      '<button class="pill'+(tot.water>=T.waterMl?' good':'')+'" data-act="nudge" data-key="water" data-n="250" aria-label="Add 250 ml of water"><span>Water +250</span></button>'+
      '<button class="pill'+(tot.p>=T.protein?' good':'')+'" data-act="prot" data-g="20" aria-label="Add 20 g protein"><span>Protein +20 g</span></button>'+
      '<button class="pill" data-act="qadd" aria-label="Log something"><span>Log …</span></button></div>';
    const hero='<section class="sec-hero td-hero" data-scene="coast"><div class="sec-hero__shade" aria-hidden="true"></div><div class="sec-hero__in">'+
      '<div class="td-top"><div class="sec-hero__eyebrow">'+esc(dlabel(d)+' · '+mode)+'</div>'+nav+'</div>'+
      '<h2 class="sec-hero__title">'+esc(greet()+', Pratham')+'</h2><p class="td-line" data-td="heroline">'+esc(line)+'</p>'+quick+'</div></section>';

    /* ---- card registry (same keys as LOOK_CARDS) ---- */
    const reg={
      wake:()=>wakeCard(d),plan:()=>per==='night'?onDate(addDays(d,1),planToday):planToday(),mob:()=>mobBlock(d),rate:()=>rateCard(),weigh:()=>weighCard(d),gym:()=>gymCard(d),
      next:()=>'',creatine:()=>creatineCard(d),close:()=>closeCard(d),week:()=>ritual?ritualCard(d):weekCard(),
      top3:()=>top3Card(),trackers:()=>trackersCard(d),habits:()=>habitsCard(d,H),body:()=>bodyCard(d),coming:()=>comingCard(),note:()=>noteCard(dd),life:()=>lifeTile()
    };
    /* How are you? only at night, after 8 PM, or when looking at another day */
    const nowH=new Date().getHours(),rateOk=per==='night'||d!==t||(nowH>=20&&nowH<24);
    let top=per==='morning'?(ex?['plan','wake','habits','mob','weigh','gym']:['wake','habits','plan','mob','weigh','gym'])
      :per==='night'?['close','plan']:['habits','plan','gym','creatine'];
    if(rateOk)top.push('rate');
    if(sun)top.unshift('week');
    const ALL=['trackers','habits','rate','body','mob','plan','coming','life','note','week','wake','weigh','gym','creatine','close'];
    const rest=ALL.filter(k=>!top.includes(k));
    const html=a=>lookSort(a).map(k=>reg[k]()).filter(Boolean).join('');

    /* Top 3 and the next deadline share one small card */
    let nextLine='';
    if(nx&&!LOOK.hidden.includes('next')){const n=diff(nx.d,t);nextLine='<div class="td-next" data-td="next"><span class="td-h">Next deadline</span><b>'+esc(short(nx.t,40))+'</b><span class="days '+(n<=1?'now':n<=4?'soon':'')+'">'+(n===0?'Today':n+' d')+'</span></div>'}
    let t3=!LOOK.hidden.includes('top3')?top3Card():'';
    if(t3)t3=t3.replace(/<\/section>$/,nextLine+'</section>');
    else if(nextLine)t3='<section class="card">'+nextLine+'</section>';

    const more=moreRow(d,t,planTxt,si,run,H).replace('@@REST@@','<details class="td-sub" data-det="alltoday"'+(state.det.alltoday?' open':'')+'><summary>All of today</summary><div class="grid w2" style="margin-top:0">'+html(rest)+'</div></details>');
    const nd=needsCard(d,t);
    return hero+(ex?examBanner(d):'')+progressStrip(d,H,tot,dd,T)+nd+
      (window.PROGRAM&&PROGRAM.photoDue(d)?'<div class="grid">'+PROGRAM.photoCard(d)+'</div>':'')+
      '<div class="grid w2">'+html(top)+'</div>'+
      (t3?'<div class="grid">'+t3+'</div>':'')+'<!--td:paper-->'+more;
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
  document.addEventListener('change',ev=>{
    const el=ev.target.closest&&ev.target.closest('[data-change="revfix"],[data-change="revfocus"]');if(!el)return;
    const v=String(el.value||'').trim().slice(0,160);
    /* nothing else on screen shows these; skip the re-render, which would replace the field being tabbed into */
    const sr=scheduleRender;scheduleRender=function(){};
    try{dbSetDay(todayStr(),el.dataset.change==='revfix'?{fix:v}:{focus:v})}finally{scheduleRender=sr}
  });
})();
