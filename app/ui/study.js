/* Study section: hero, sub-nav (Plan | Exams | CFA | Tasks | Revise), planned vs actual. Composes the existing cards; no maths is re-implemented here. */
(function(){
  if(typeof vStudy!=='function'||typeof secHero!=='function')return;
  var VIEWS=[['plan','Plan'],['exams','Exams'],['cfa','CFA'],['tasks','Tasks'],['revise','Revise'],['notes','Notes']];
  var DOW=['S','M','T','W','T','F','S'];

  var css=document.createElement('style');css.id='study-css';
  css.textContent=
    '.st-pva{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;align-items:end;height:132px;margin:var(--s3) 0 var(--s2)}'+
    '.st-pva .pd{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}'+
    '.st-pva .pb2{display:flex;align-items:flex-end;gap:3px;height:100px;width:100%;justify-content:center}'+
    '.st-pva .pb2 i{display:block;width:34%;max-width:16px;border-radius:4px 4px 0 0;min-height:2px}'+
    '.st-pva .pl{background:var(--hair2)}.st-pva .ac{background:var(--accent)}.st-pva .ac.over{background:var(--emerald)}'+
    '.st-pva .dl{font-size:11px;color:var(--mute);margin-top:6px}.st-pva .pd.today .dl{color:var(--fg);font-weight:700}'+
    '.st-key{display:flex;gap:var(--s4);font-size:12px;color:var(--mute);flex-wrap:wrap}'+
    '.st-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}'+
    '.st-disc{margin-top:var(--s4)}.st-more>summary{list-style:none;display:inline-flex;align-items:center}.st-more>summary::-webkit-details-marker{display:none}'+
    '.st-disc>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 var(--s4);border:1px solid var(--hair);border-radius:var(--r1);color:var(--fg);font-weight:600}'+
    '.st-disc>summary::-webkit-details-marker{display:none}.st-disc>summary:after{content:"+";font-size:20px;color:var(--mute)}.st-disc[open]>summary:after{content:"\\2212"}'+
    '.st-disc[open]>summary{margin-bottom:var(--s4)}'+
    '.st-stack{display:flex;flex-direction:column;gap:var(--s4)}@media(min-width:860px){.st-stack{gap:var(--s5)}}'+
    '.st-tasks{display:flex;flex-direction:column;gap:var(--s4);margin-top:var(--s4)}.st-tasks .st-todo{order:-1}'+
    '@media(min-width:860px){.st-tasks{display:grid;grid-template-columns:3fr 2fr;gap:var(--s5);align-items:start;margin-top:var(--s5)}.st-tasks .st-todo{order:0}}'+
    '@media(max-width:600px){.matrix{grid-template-columns:1fr!important}}'+
    '.nt-q{width:100%;box-sizing:border-box;min-height:44px}'+
    '.nt-row{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:44px;padding:10px 0;border:0;border-bottom:1px solid var(--hair);background:transparent;color:var(--fg);text-align:left;font:inherit;overflow-wrap:anywhere}'+
    '.nt-row b{font-weight:600}.nt-row span,.nt-row em{font-size:13px;color:var(--mute);font-style:normal}'+
    '.nt-path{margin:var(--s2) 0 var(--s3);font-size:13px;color:var(--mute);overflow-wrap:anywhere}.nt-path span{color:var(--fg)}'+
    '.nt-legrow{display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--mute)}.nt-legrow i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;vertical-align:-1px}'+
    '.nt-md{min-width:0;max-width:100%;overflow-wrap:anywhere;line-height:1.55}.nt-md p{margin:0 0 var(--s3)}.nt-md h2,.nt-md h3,.nt-md h4,.nt-md h5,.nt-md h6{margin:var(--s4) 0 var(--s2);font-family:var(--font-display);line-height:1.2}'+
    '.nt-md h2{font-size:24px}.nt-md h3{font-size:20px}.nt-md h4,.nt-md h5,.nt-md h6{font-size:17px}'+
    '.nt-md ul,.nt-md ol{margin:0 0 var(--s3);padding-left:22px}.nt-md blockquote{margin:0 0 var(--s3);padding:0 0 0 var(--s3);border-left:2px solid var(--hair2);color:var(--mute)}'+
    '.nt-md code{font-size:13px;background:var(--tint);padding:1px 5px;border-radius:5px}.nt-md pre{overflow-x:auto;max-width:100%;background:var(--tint);padding:var(--s3);border-radius:10px;margin:0 0 var(--s3)}.nt-md pre code{background:none;padding:0}'+
    '.nt-tw{overflow-x:auto;max-width:100%;margin:0 0 var(--s3);-webkit-overflow-scrolling:touch}.nt-tw table{border-collapse:collapse;font-size:14px;min-width:100%}.nt-tw th,.nt-tw td{border:1px solid var(--hair);padding:6px 10px;text-align:left;vertical-align:top;min-width:90px}.nt-tw th{background:var(--tint)}'+
    '.nt-md a{color:var(--accent2)}.nt-md a.nt-wl,.nt-md a.nt-att{text-decoration:underline;text-underline-offset:3px}.nt-md hr{border:0;border-top:1px solid var(--hair);margin:var(--s4) 0}'+
    '.nt-math-d{display:block;max-width:100%;overflow-x:auto;overflow-y:hidden;margin:0 0 var(--s3);padding:2px 0}.nt-math-d .katex-display{margin:0}code.nt-math-d{white-space:pre-wrap}'+
    '.nt-co{--co:#7ea8d8;margin:0 0 var(--s3);padding:var(--s2) var(--s3);border-left:3px solid var(--co);border-radius:10px;background:var(--tint);min-width:0}'+
    '.nt-co-t{color:var(--co);font-weight:700}div.nt-co>.nt-co-t{margin-bottom:var(--s2)}summary.nt-co-t{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:var(--s2);list-style:none}summary.nt-co-t::-webkit-details-marker{display:none}'+
    'summary.nt-co-t:after{content:"+";margin-left:auto;font-size:20px}.nt-co[open]>summary.nt-co-t:after{content:"\\2212"}.nt-co-b>:last-child{margin-bottom:0}'+
    '.nt-co-tip,.nt-co-success,.nt-co-check,.nt-co-done{--co:var(--good)}.nt-co-question,.nt-co-help,.nt-co-faq{--co:var(--warn)}.nt-co-warning,.nt-co-caution,.nt-co-attention{--co:#e0955a}'+
    '.nt-co-failure,.nt-co-danger,.nt-co-error,.nt-co-bug{--co:var(--bad)}.nt-co-example{--co:#b49ae0}.nt-co-quote,.nt-co-cite{--co:var(--mute)}'+
    '.nt-obs{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3);margin:var(--s2) 0 var(--s3)}.nt-obs a{min-height:44px;display:inline-flex;align-items:center;text-decoration:none}.nt-obs span{font-size:13px;color:var(--mute)}'+
    /* CFA reader only: whole words in wide tables, edge fades while there is more to scroll to */
    '.nt-cfa .nt-tw th,.nt-cfa .nt-tw td{word-break:normal;overflow-wrap:normal;hyphens:manual;min-width:0}.nt-cfa .nt-c{min-width:7.5em}.nt-cfa .nt-tw tbody td:first-child{font-weight:600}'+
    '.nt-cfa .nt-more-r{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent)}'+
    '.nt-cfa .nt-more-l{-webkit-mask-image:linear-gradient(to left,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to left,#000 calc(100% - 32px),transparent)}'+
    '.nt-cfa .nt-more-l.nt-more-r{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent)}'+
    '.nt-rd{margin:var(--s3) 0 2px;font-size:13px;font-weight:600;color:var(--mute)}.nt-rd+h2{margin-top:0}.nt-cfa-page{padding-bottom:96px}'+
    '.dbt-row{display:flex;flex-wrap:wrap;gap:var(--s2)}.dbt-row .btn,.dbt-study .btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}'+
    '.dbt-note{margin:var(--s2) 0 0;font-size:12px;color:var(--mute)}#nt-reader .dbt{margin:var(--s3) 0}'+
    '.dbt-study{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3);margin-top:var(--s3)}.dbt-study .dbt-note{margin:0;text-shadow:0 1px 8px rgba(0,0,0,.85)}'+
    '.dbt-web{display:inline-flex;align-items:center;min-height:44px;font-size:12px;color:var(--mute);text-decoration:underline;text-underline-offset:3px}'+
    '.dbt-foot{display:flex;flex-wrap:wrap;align-items:center;column-gap:var(--s3);min-width:0}#nt-reader .dbt-foot .dbt-web{margin:-4px 0 -12px}.dbt-study .dbt-foot{flex-direction:column;align-items:flex-start}.dbt-study .dbt-foot .dbt-web{margin:-8px 0 -10px}'+
    '.dbt-opt{display:flex;flex-direction:column;align-items:stretch}.dbt-opt .dbt-web{align-self:flex-start;padding:0 14px;margin-bottom:-8px}'+
    '.dbt-err{color:var(--bad);font-size:13px;margin:0}.dbt-err:empty{display:none}body:has(#layer [data-dbt-list]) #toast{z-index:80;width:max-content;max-width:calc(100vw - 32px)}'+
    '#layer a.dbt-pick{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:56px;padding:10px 14px;text-align:left;text-decoration:none;overflow-wrap:anywhere}#layer a.dbt-pick b{font-size:15px}#layer a.dbt-pick span{font-size:12px;font-weight:400;color:var(--mute)}'+
    '.dbt-item{display:flex;flex-direction:column;gap:2px;padding:var(--s3) 0;border-bottom:1px solid var(--hair);overflow-wrap:anywhere}.dbt-item>span{font-size:13px;color:var(--mute)}.dbt-item>.dbt-err{color:var(--bad)}.dbt-item .dbt-row{margin-top:var(--s2)}.dbt-item .btn{min-width:84px}'+
    '#layer .stack[data-dbt-none] .btn,#layer .stack[data-dbt-list]>.btn,#layer form[data-form=dbtchat] .btn{min-height:44px}'+
    '#layer form[data-form=dbtchat] input[type=text],#layer form[data-form=dbtchat] input[type=url]{min-height:44px;box-sizing:border-box;width:100%;min-width:0;padding:8px 12px;background:rgba(241,236,226,.05);border:1px solid var(--edge,var(--line));border-radius:12px;color:var(--fg)}'+
    '.dbt-set{border:0;margin:0;padding:0;min-width:0}.dbt-set legend{padding:0;margin-bottom:4px;font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}'+
    '.dbt-ck{display:flex;align-items:center;gap:var(--s3);min-height:44px;border-bottom:1px solid var(--hair);overflow-wrap:anywhere}.dbt-ck input{width:20px;height:20px;flex:none;margin:0;accent-color:var(--accent)}.dbt-ck span{min-width:0}'+
    '.st-pad{margin-top:var(--s4)}@media(min-width:860px){.st-pad{margin-top:var(--s5)}}'+
    '.st-pad>.card{margin-top:0}.st-stack>.card{margin:0}';
  css.textContent+=
    '.rv-grid{display:flex;flex-direction:column;gap:var(--s4)}@media(min-width:860px){.rv-grid{display:grid;grid-template-columns:1fr 1fr;gap:var(--s5);align-items:start}.st-stack>.rv-grid>.card{margin:0}}'+
    '.rv-dot{width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;padding:0}'+
    '.rv-dot i{display:block;width:18px;height:18px;border-radius:50%;border:2px solid var(--mute);box-sizing:border-box}'+
    '.rv-dot i.c1{background:var(--bad);border-color:var(--bad)}.rv-dot i.c2{background:var(--warn);border-color:var(--warn)}.rv-dot i.c3{background:var(--good);border-color:var(--good)}'+
    '.rv-li .x,.rv-li .rv-tog{min-width:44px;min-height:44px}.rv-li .m{overflow-wrap:anywhere}'+
    '.rv-name{background:transparent;border:0;padding:0;text-align:left;font:inherit;font-weight:600;color:var(--fg);min-height:44px;width:100%;overflow-wrap:anywhere}'+
    '.rv-pt{display:block;font-size:14px;color:var(--mute);margin:0 0 8px;overflow-wrap:anywhere}'+
    '.rv-add{display:flex;flex-direction:column;gap:var(--s2);margin-top:var(--s3)}.rv-add input,.rv-add select,.rv-add .btn{min-height:44px;width:100%;box-sizing:border-box}'+
    '@media(min-width:860px){.rv-add.one{flex-direction:row}.rv-add.one .btn{width:auto}}'+
    '.rv-q{text-align:center;padding:var(--s4) 0}.rv-q h3{margin:0 0 var(--s3);font-size:22px;overflow-wrap:anywhere}.rv-q .btn{min-height:44px}'+
    '.rv-q .row{justify-content:center;gap:var(--s3);margin-top:var(--s4)}';
  css.textContent+=
    '.st-sp{width:44px;flex:none}.st-ms{margin:0 0 var(--s2) var(--s3);padding:var(--s2) var(--s3);border-left:2px solid var(--hair2);display:flex;flex-direction:column;gap:2px}'+
    '.st-msr{display:flex;align-items:center;gap:var(--s2);min-height:44px}.st-msr.dn .st-msl{text-decoration:line-through;color:var(--faint)}'+
    '.st-msl{font-weight:600;min-width:62px}.st-msd{margin-left:auto;font-size:14px;color:var(--mute);min-height:44px;box-sizing:border-box}span.st-msd{line-height:44px}input.st-msd{flex:1;min-width:0;max-width:170px;color:var(--fg)}'+
    '.st-mst,.st-msr .x{min-width:44px;min-height:44px}.st-ms>.btn{min-height:44px;align-self:flex-start}.st-msr .btn{min-height:44px}';
  document.head.appendChild(css);

  function t0(){return todayStr()}
  function sumMin(arr){return arr.reduce(function(s,x){return s+(+x.min||0)},0)}
  function actualOf(d){
    var dd=day(d)||{},cm=0,o=dd.courseMin||{};
    Object.keys(o).forEach(function(k){cm+=+o[k]||0});
    /* focus sessions log to studyMin and courseMin together, so take the larger rather than double count */
    return Math.max(+dd.studyMin||0,cm)+(+dd.cfaMin||0);
  }
  function semName(){
    try{var s=(typeof semNow==='function'?semNow():C().sem)||C().sem;if(s&&s.name)return s.name}catch(e){}
    return 'This semester';
  }
  function cfaDate(){return (C().cfaDate)||'2027-08-15'}
  function nextItem(){
    var t=t0(),L=acadList().filter(function(a){return a.d&&!a.done&&diff(a.d,t)>=0}).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
    return L[0]||null;
  }

  function hero(){
    var t=t0(),a=nextItem(),n=a?diff(a.d,t):null;
    var planned=sumMin(planFor(t)),done=actualOf(t);
    var chips=[];
    if(a){chips.push(cshort(a.c));chips.push(a.k)}
    var cd=diff(cfaDate(),t);
    chips.push('CFA: '+(cd>0?cd+' days to exam':cd===0?'exam today':'exam passed'));
    var sub='Planned today: '+planned+' min · done '+done+' min';
    if(state.studyView==='revise'){var rc=rvCourse(),rt=rvData(rc).topics;sub=rt.filter(function(x){return x.done}).length+' of '+rt.length+' topics revised for '+(COURSES[rc]||rc)}
    if(state.studyView==='notes'){var nm=nMine();sub=nm.length&&nm[0].cid==='_cfa'?nm.length+' note'+(nm.length===1?'':'s')+' in CFA, read-only.':nm.length+' note'+(nm.length===1?'':'s')+' in this course, read-only. The Scribe sends them after saving on your Mac.'}
    return secHero({scene:'study',eyebrow:'Study · '+semName(),
      title:a?a.t:'No deadlines set',
      number:a?(n===0?'Today':String(n)):'',unit:a&&n>0?(n===1?'day':'days'):'',
      sub:sub,chips:chips});
  }

  function courseChips(){
    var f=state.course||'all';
    return '<div class="chips" style="margin-top:var(--s4)" role="group" aria-label="Course"><button class="chip" aria-pressed="'+(f==='all')+'" data-act="course" data-v="all">All courses</button>'+
      Object.keys(COURSES).map(function(k){return '<button class="chip" aria-pressed="'+(f===k)+'" data-act="course" data-v="'+esc(k)+'">'+esc(COURSES[k])+'</button>'}).join('')+'</div>';
  }

  /* Planned vs actual: the plan only exists for today (planFor applies today's plan to any date), so past days show what was logged and only today carries a planned bar. */
  function pva(){
    var t=t0(),days=[],i;for(i=6;i>=0;i--)days.push(addDays(t,-i));
    var rows=days.map(function(d){return {d:d,p:d>=t?sumMin(planFor(d)):0,a:actualOf(d)}});
    var mx=Math.max.apply(null,rows.map(function(r){return Math.max(r.p,r.a)}).concat([30]));
    var ta=rows.reduce(function(s,r){return s+r.a},0),pt=rows[rows.length-1].p;
    var verdict=ta+' min logged this week · '+(pt?pt+' min planned today':'nothing planned today');
    var bars=rows.map(function(r){
      var dow=DOW[parse(r.d).getDay()];
      return '<div class="pd'+(r.d===t?' today':'')+'" data-d="'+r.d+'" data-planned="'+r.p+'" data-actual="'+r.a+'" role="img" aria-label="'+esc(dlabel(r.d))+': '+(r.d>=t?'planned '+r.p+' min, ':'')+'done '+r.a+' min">'+
        '<div class="pb2">'+(r.d>=t?'<i class="pl" style="height:'+Math.round(r.p/mx*100)+'%"></i>':'')+'<i class="ac'+(r.p>0&&r.a>=r.p?' over':'')+'" style="height:'+Math.round(r.a/mx*100)+'%"></i></div><span class="dl">'+dow+'</span></div>';
    }).join('');
    return '<section class="card" id="st-pva"><h2>Planned vs actual<small>last 7 days · '+ta+' min logged</small></h2>'+
      '<div class="st-pva">'+bars+'</div>'+
      '<div class="st-key"><span><i style="background:var(--hair2)"></i>Planned (today)</span><span><i style="background:var(--accent)"></i>Done (study + CFA)</span></div>'+
      '<p style="margin:var(--s3) 0 0;font-size:14px" class="muted">'+esc(verdict)+'</p></section>';
  }

  function plainHero(h){return h.replace(' class="card hero" style="margin-top:14px"',' class="card"')}

  function viewPlan(){
    var top='';try{top=plainHero(planTop())}catch(e){}
    var pc='';try{pc=planCard()}catch(e){}
    var cap=top||'<section class="card"><h2>Study plan<small>today and tomorrow</small></h2>'+emptyState('No plan yet. Add a deadline on the Exams tab and the planner fills in.')+'</section>';
    return courseChips()+'<div class="st-stack st-pad">'+cap+pva()+focusCard()+
      (pc?'<details class="st-disc" id="st-60"'+(state.studyPlanOpen?' open':'')+'><summary>Next 60 days</summary>'+pc+'</details>':'')+'</div>';
  }


  /* ===== Exam runway: milestones for papers, finished exams, and the helpers the Today builder reads ===== */
  var MSK=[['outline','Outline'],['draft','Draft'],['final','Final']];
  function isExamKind(a){return a&&(a.k==='Exam'||a.k==='Test')}
  function isPaper(a){
    if(!a)return false;
    if(a.k==='Submission')return true;
    return (a.k==='Task'||a.k==='Presentation')&&/\b(paper|essay|dissertation|thesis|memo|article|draft|report)\b/i.test(a.t||'');
  }
  function aOf(a){return (a&&a.id&&state.acad&&state.acad[a.id])||{}}
  function msOf(a){var o=aOf(a);return {ms:o.ms||null,done:o.msDone||{}}}
  /* a finished exam: ticked done, or its date passed by a day (unless he marked it not done). Records are never rewritten. */
  function isFinished(a,today){
    if(!a)return false;
    if(a.done)return true;
    if(!isExamKind(a)||!a.d)return false;
    if(aOf(a).notDone)return false;
    return diff(a.d,today||t0())<=-1;
  }
  window.STUDY_isFinished=isFinished;
  /* Outline at 40 % of the time left, Draft at 75 %, Final = due date */
  function msDefaults(due,today){
    var n=diff(due,today);if(!due||n<3)return null;
    return {outline:addDays(today,Math.round(n*0.4)),draft:addDays(today,Math.round(n*0.75))};
  }
  function msTopicsLeft(c){
    var ts=((C().revise||{})[c]||{}).topics||[];
    return {total:ts.length,left:ts.filter(function(x){var cf=+x.conf||0;return cf<3&&(!x.done||cf===1)}).length};
  }
  function plural(n,w){return n+' '+w+(n===1?'':'s')}
  function inDays(n){return n===0?'today':n===1?'tomorrow':'in '+n+' days'}
  window.STUDY_RUNWAY={next:function(d){
    d=d||t0();
    var best=null,L=acadList(),i,a,n,ex,pm;
    for(i=0;i<L.length;i++){
      a=L[i];if(!a.d||a.done)continue;n=diff(a.d,d);
      if(n<0)continue;
      if(isExamKind(a)&&n<=14&&!isFinished(a,d)){
        if(!best||n<best.daysLeft){
          var tp=msTopicsLeft(a.c),txt=cshort(a.c)+(n===0?' today':' in '+plural(n,'day'))+': ';
          if(!tp.total)txt+='revise today';
          else if(!tp.left)txt+='all topics confident';
          else txt+=plural(Math.ceil(tp.left/Math.max(1,n)),'topic')+' today';
          best={title:cshort(a.c),daysLeft:n,kind:a.k,todayText:txt};
        }
      }
    }
    for(i=0;i<L.length;i++){
      a=L[i];if(!a.d||a.done||!isPaper(a))continue;
      pm=msOf(a);if(!pm.ms)continue;
      var cand=[];
      MSK.forEach(function(k){
        var date=k[0]==='final'?a.d:pm.ms[k[0]];if(!date||pm.done[k[0]])return;
        var m=diff(date,d);if(m>=0&&m<=7)cand.push({m:m,l:k[1].toLowerCase()});
      });
      cand.sort(function(x,y){return x.m-y.m});
      if(cand.length&&(!best||cand[0].m<best.daysLeft)){
        best={title:a.t,daysLeft:cand[0].m,kind:a.k,todayText:a.t+': '+cand[0].l+' due '+inDays(cand[0].m).replace('in 1 days','in 1 day')};
      }
    }
    return best;
  }};

  function msBlock(a,t){
    var pm=msOf(a);
    if(!isPaper(a)||a.done||(a.d&&diff(a.d,t)<0&&!pm.ms))return '';
    if(!pm.ms){
      if(!a.d)return '';
      return '<div class="st-ms"><button class="btn sm ghost" data-act="msadd" data-id="'+esc(a.id)+'">Add outline, draft and final dates</button></div>';
    }
    var rows=MSK.map(function(k){
      var key=k[0],date=key==='final'?a.d:pm.ms[key],dn=key==='final'?!!a.done:!!pm.done[key];
      if(key!=='final'&&!date)return '<div class="st-msr" data-ms="'+key+'"><span class="st-sp"></span><span class="st-msl">'+k[1]+'</span><button class="btn sm ghost" data-act="msset" data-id="'+esc(a.id)+'" data-k="'+key+'">Set a date</button></div>';
      return '<div class="st-msr'+(dn?' dn':'')+'" data-ms="'+key+'"><button class="x st-mst" data-act="msdone" data-id="'+esc(a.id)+'" data-k="'+key+'" aria-label="Tick off '+k[1]+'" style="color:'+(dn?'var(--good)':'var(--mute)')+'">'+(dn?'●':'○')+'</button><span class="st-msl">'+k[1]+'</span>'+
        (key==='final'?'<span class="st-msd">'+(date?dlabel(date):'')+'</span><span class="st-sp"></span>':'<input type="date" class="st-msd" value="'+esc(date||'')+'" data-msd="'+key+'" data-id="'+esc(a.id)+'" aria-label="'+k[1]+' date"><button class="x" data-act="msclear" data-id="'+esc(a.id)+'" data-k="'+key+'" aria-label="Clear '+k[1]+' date">×</button>')+'</div>';
    }).join('');
    return '<div class="st-ms" data-for="'+esc(a.id)+'">'+rows+'</div>';
  }
  function msSave(id,ms,done,msg){
    var o=state.acad[id]||{},prev={ms:o.ms||null,msDone:o.msDone||null};
    setAcad(id,{ms:ms,msDone:done});
    if(msg)toast(msg,{undo:function(){setAcad(id,{ms:prev.ms,msDone:prev.msDone})}});
  }
  function msFind(id){var L=acadList();for(var i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act^="ms"],[data-act="stnotdone"]');if(!b)return;
    var a=b.dataset.act,id=b.dataset.id,k=b.dataset.k,it=msFind(id),o=state.acad[id]||{},t=t0();
    if(!it)return;
    if(a==='stnotdone'){setAcad(id,{notDone:true});toast('Marked not done',{undo:function(){setAcad(id,{notDone:false})}});return}
    var ms=Object.assign({},o.ms||{}),dn=Object.assign({},o.msDone||{});
    if(a==='msadd'){
      var df=msDefaults(it.d,t);
      if(!df){toast('Too close to the due date to split. Set dates by hand if you want them.');ms={};}else ms=df;
      msSave(id,ms,dn,df?'Outline and draft dates added':null);
      if(df)return;
    }else if(a==='msset'){ms[k]=addDays(t,Math.max(1,Math.round(Math.max(1,diff(it.d,t))*(k==='outline'?0.4:0.75))));msSave(id,ms,dn,null)}
    else if(a==='msclear'){delete ms[k];delete dn[k];msSave(id,ms,dn,'Cleared the '+k+' date')}
    else if(a==='msdone'){
      if(k==='final'){setAcad(id,{done:!it.done});toast(it.done?'Marked not done':'Paper marked done',{undo:function(){setAcad(id,{done:!!it.done})}});return}
      if(dn[k])delete dn[k];else dn[k]=true;
      var prevDn=o.msDone||null,prevMs=o.ms||null;
      setAcad(id,{ms:ms,msDone:dn});
      toast(dn[k]?(k==='outline'?'Outline':'Draft')+' ticked off':'Un-ticked',{undo:function(){setAcad(id,{ms:prevMs,msDone:prevDn})}});
    }
  });
  document.addEventListener('change',function(e){
    var i=e.target;if(!i||!i.dataset||!i.dataset.msd)return;
    var id=i.dataset.id,o=state.acad[id]||{},ms=Object.assign({},o.ms||{});
    if(i.value)ms[i.dataset.msd]=i.value;else delete ms[i.dataset.msd];
    msSave(id,ms,o.msDone||{},null);
  });
  /* adding a deadline here carries a kind; a paper gets suggested milestones he can edit or clear */
  document.addEventListener('submit',function(e){
    var f=e.target.closest&&e.target.closest('form[data-form="acad"]');if(!f||!f.querySelector('select[name=k]'))return;
    e.preventDefault();e.stopPropagation();
    var fd=new FormData(f),title=String(fd.get('t')||'').trim(),date=String(fd.get('date')||'')||null,kind=String(fd.get('k')||'Task');
    if(!title)return;
    var id='c-'+uid(),rec={custom:true,c:String(fd.get('c')),t:title,date:date,k:kind};
    var df=kind==='Submission'&&date?msDefaults(date,t0()):null;
    if(df){rec.ms=df}
    setAcad(id,rec);f.reset();
    toast(df?'Added. Outline and draft dates are suggested; change or clear them under the paper.':'Added',{undo:function(){delAcad(id)}});
  },true);

  function deadlines(){
    var all=acadList(),f=state.course||'all',t=t0();
    var list=all.filter(function(a){return f==='all'||a.c===f});
    var dated=list.filter(function(a){return a.d}).sort(function(a,b){return a.d<b.d?-1:1}),undated=list.filter(function(a){return !a.d});
    var row=function(a){var n=a.d?diff(a.d,t):null,fin=isFinished(a,t)&&!a.done,cls=a.done?'done':n==null?'':n<0?'':n<=1?'now':n<=4?'soon':'';
      return '<div class="li"><button class="x" style="font-size:18px;color:'+(a.done?'var(--good)':'var(--mute)')+'" data-act="acaddone" data-id="'+esc(a.id)+'" aria-label="Toggle done">'+(a.done?'●':'○')+'</button><div class="m"><b style="'+(a.done?'text-decoration:line-through;color:var(--faint)':'')+'">'+esc(a.t)+'</b><span>'+cdot(a.c)+esc(COURSES[a.c]||'')+' · '+esc(a.k)+(a.d?' · '+dlabel(a.d):' · date to be confirmed')+(a.tbc?' · confirm date':'')+'</span></div>'+
        (!fin&&(a.tbc||!a.d)?(state.dateEdit===a.id?'<input type="date" style="width:132px" value="'+esc(a.d||'')+'" data-change="acaddate" data-id="'+esc(a.id)+'" aria-label="Set date">':'<button class="btn sm ghost" data-act="dateedit" data-id="'+esc(a.id)+'">'+(a.d?'Tentative':'Date TBC')+' · Set</button>'):'')+
        '<span class="days '+cls+'">'+(a.done?'Done':fin?'Finished':n==null?'TBC':n<0?'Past':n===0?'Today':n+' d')+'</span>'+(a.custom?'<button class="x" data-act="acaddel" data-id="'+esc(a.id)+'" aria-label="Delete">×</button>':'')+'</div>'+(fin?'<div class="st-ms"><button class="btn sm ghost" data-act="stnotdone" data-id="'+esc(a.id)+'">Mark not done</button></div>':msBlock(a,t))};
    var ahead=dated.filter(function(a){return !a.done&&diff(a.d,t)>=0}).length;
    var live=function(a){return !a.done&&!isFinished(a,t)&&(!a.d||diff(a.d,t)>=0)},up=dated.filter(live).concat(undated.filter(live)),gone=dated.concat(undated).filter(function(a){return !live(a)});
    var body=up.map(row).join('');
    return '<section class="card" id="st-deadlines"><h2>Deadlines and exams<small>'+ahead+' ahead</small></h2>'+(body?'<div class="list">'+body+'</div>':emptyState(gone.length?'Nothing ahead for this course.':'No deadlines for this course.'))+
      (gone.length?'<details class="st-more" style="margin-top:var(--s3)"><summary class="btn ghost sm">Past and done ('+gone.length+')</summary><div class="list" style="margin-top:var(--s2)">'+gone.map(row).join('')+'</div></details>':'')+'</section>'+
      '<section class="card"><h2>Add a deadline</h2><form class="stack" data-form="acad"><div class="fgrid"><label class="fld"><span>Course</span><select name="c">'+Object.keys(COURSES).map(function(k){return '<option value="'+esc(k)+'">'+esc(COURSES[k])+'</option>'}).join('')+'</select></label><label class="fld"><span>Date</span><input type="date" name="date"></label></div><label class="fld"><span>Kind</span><select name="k"><option value="Task">Task</option><option value="Submission">Paper or submission</option><option value="Exam">Exam</option><option value="Test">Test</option><option value="Presentation">Presentation</option></select></label><label class="fld"><span>What is due</span><input type="text" name="t" required placeholder="Reading, draft, quiz"></label><div><button class="btn pri" type="submit">Add deadline</button></div></form></section>';
  }
  function markers(){
    var t=t0(),m=MILESTONES.filter(function(x){return diff(x.d,t)>=-1}).slice(0,5);
    return '<section class="card quiet" id="st-markers"><h2>Semester markers</h2>'+(m.length?'<div class="list">'+m.map(function(x){return '<div class="li"><div class="m"><b>'+esc(x.t)+'</b><span>'+dlabel(x.d)+'</span></div><span class="days">'+(diff(x.d,t)<=0?'Now':diff(x.d,t)+' d')+'</span></div>'}).join('')+'</div>':emptyState('No upcoming markers.'))+
      '<div class="row" style="margin-top:var(--s3)"><button class="btn" data-x="sem" id="st-semsetup">Semester setup</button><button class="btn" data-x="semwiz" id="st-semwiz">Start new semester</button></div></section>';
  }
  /* every current course, including ones with no assessments yet */
  function coursesCard(){
    var ids=Object.keys(COURSES),all=acadList(),t=t0();
    if(!ids.length)return '<section class="card" id="st-courses"><h2>Courses</h2>'+emptyState('No courses yet.')+'<div class="row" style="margin-top:var(--s3)"><button class="btn sm pri" data-x="sem">Add course</button></div></section>';
    return '<section class="card" id="st-courses"><h2>Courses<small>'+ids.length+' this semester</small></h2><div class="list">'+ids.map(function(id){
      var l=all.filter(function(a){return a.c===id}),nx=l.filter(function(a){return a.d&&!a.done&&diff(a.d,t)>=0}).sort(function(a,b){return a.d<b.d?-1:1})[0];
      var sub=!l.length?'No assessments yet':l.length+' assessment'+(l.length===1?'':'s')+(nx?' · next '+dlabel(nx.d):'');
      return '<div class="li" data-course="'+esc(id)+'"><div class="m"><b>'+esc(COURSES[id])+'</b><span>'+esc(sub)+'</span></div>'+(l.length?'':'<button class="btn sm" data-x="semadd" data-id="'+esc(id)+'" aria-label="Add an assessment for '+esc(COURSES[id])+'">Add</button>')+'</div>';
    }).join('')+'</div></section>';
  }
  /* marks: current courses up front, earlier semesters collapsed and never deleted */
  function marksCard2(){
    var all=LL('marks').slice().sort(function(a,b){return a.date<b.date?1:-1}),pc=function(m){return Math.round(m.got/m.of*100)};
    var cur={};Object.keys(COURSES).forEach(function(id){cur[COURSES[id]]=1;cur[cshort(id)]=1});
    var M=all.filter(function(m){return cur[m.course]}),E=all.filter(function(m){return !cur[m.course]});
    var by={};M.forEach(function(m){(by[m.course]=by[m.course]||[]).push(pc(m))});
    var row=function(m){return lrow('marks',m,m.name,esc(m.course)+' · '+dlabel(m.date),'<span class="mono">'+m.got+' / '+m.of+' · '+pc(m)+'%</span>')};
    return '<section class="card" id="st-marks"><h2>Marks<small>'+(M.length?'average '+Math.round(sum(M,pc)/M.length)+'%':'none yet')+'</small></h2>'+
      (M.length?'<div class="chips" style="margin-bottom:8px">'+Object.keys(by).map(function(c){return '<span class="pill">'+esc(cshort(Object.keys(COURSES).find(function(k){return COURSES[k]===c||cshort(k)===c})||c))+' '+Math.round(sum(by[c],function(x){return x})/by[c].length)+'%</span>'}).join('')+'</div><div class="list">'+M.slice(0,6).map(row).join('')+'</div>':'<div class="empty">'+(E.length?'No marks yet for this semester.':'Log your marks as they come back to see how each course is going.')+'</div>')+
      addBtn('marks')+
      (E.length?'<details class="st-more" id="st-marks-old" style="margin-top:var(--s3)"><summary class="btn ghost sm">Earlier semesters ('+E.length+')</summary><div class="list" style="margin-top:var(--s2)">'+E.map(row).join('')+'</div></details>':'')+'</section>';
  }
  function viewExams(){
    var ex='';try{ex=examPlanCard()}catch(e){}
    var mk='';try{mk=marksCard2()}catch(e){}
    var cc='';try{cc=coursesCard()}catch(e){}
    return courseChips()+'<div class="st-stack st-pad">'+ex+deadlines()+cc+markers()+mk+'</div>';
  }

  /* "Ask a doubt": only links to his own Claude chats, saved in his private config (never in this code).
     cfg.doubtChats = {id:{name,url,courses:[full course names],n}}. Keyed, so sync merges chat by chat. */
  function doubtUrl(v){
    var s=String(v||'').trim();if(!s)return '';
    if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;
    try{var u=new URL(s);
      if(u.protocol!=='https:'||(u.hostname!=='claude.ai'&&u.hostname!=='www.claude.ai')||u.username||u.password)return '';
      return u.href;
    }catch(e){return ''}
  }
  /* always a fresh copy. Before the first save, the old single CFA link stands in for one chat. */
  function dbtChats(){
    var c=C().doubtChats;
    if(c===undefined){var u=doubtUrl(C().cfaDoubtUrl);return u?{cfa:{name:'CFA doubts',url:u,courses:['CFA'],n:1}}:{}}
    return JSON.parse(JSON.stringify(c||{}));
  }
  function dbtList(){
    var c=dbtChats();
    return Object.keys(c).filter(function(id){return c[id]&&typeof c[id]==='object'}).map(function(id){
      var x=c[id];return {id:id,name:String(x.name||'Doubts chat'),raw:String(x.url||''),url:doubtUrl(x.url),courses:Array.isArray(x.courses)?x.courses.map(String):[],n:+x.n||0};
    }).sort(function(a,b){return a.n-b.n||a.name.localeCompare(b.name)});
  }
  /* the old single link is cleared once it has moved, so it can never come back after he removes the chat */
  function dbtStore(all){
    var p={doubtChats:all};if(C().cfaDoubtUrl)p.cfaDoubtUrl='';
    saveCfg(p);render();
  }
  function dbtPut(id,chat){var all=dbtChats();if(chat)all[id]=chat;else delete all[id];dbtStore(all)}
  /* a note's full course name, by exact match only: "Labour Law I" must never become "Labour Law II" */
  function dbtCourse(g){
    if(g.cid==='_cfa')return 'CFA';
    var n=nz(g.course),ids=Object.keys(COURSES),i,k;
    if(n)for(i=0;i<ids.length;i++){k=ids[i];if(nz(k)===n||nz(COURSES[k])===n||nz(cshort(k))===n)return COURSES[k]}
    return g.course;
  }
  function dbtCovers(chat,full,raw){
    return chat.courses.some(function(c){var n=nz(c);return !!n&&(n===nz(full)||n===nz(raw))});
  }
  /* Phones and tablets open an existing Code session in the Claude app with claude://code/{id}.
     The desktop app has no such link, so laptops keep https. url is already validated; stored data stays https. */
  function dbtHref(url){
    var ua=navigator.userAgent||'';
    if(!(/iPhone|iPod|iPad|Android/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)))return url;
    var m=/^\/code\/(session_[A-Za-z0-9]+)\/?$/.exec(new URL(url).pathname);
    return m?'claude://code/'+m[1]:url;
  }
  var DBT_TAB=' target="_blank" rel="noopener noreferrer"';
  /* no new tab for an app link: it can leave a blank page behind in the home-screen app */
  function dbtLink(url,cls,inner){var h=dbtHref(url);return '<a class="'+cls+'" data-doubt-ask'+(h===url?DBT_TAB:'')+' href="'+esc(h)+'">'+inner+'</a>'}
  /* the way out if the app does not open */
  function dbtWeb(url){return dbtHref(url)===url?'':'<a class="dbt-web"'+DBT_TAB+' href="'+esc(url)+'">Open in browser</a>'}
  function dbtFoot(list){var w=list.length===1?dbtWeb(list[0].url):'';return w?'<div class="dbt-foot">'+DBT_NOTE+w+'</div>':DBT_NOTE}
  function dbtButton(attrs){return '<button type="button" class="btn pri" data-doubt-ask '+attrs+'>Ask a doubt</button>'}
  var DBT_NOTE='<p class="dbt-note">Needs my Mac on with Claude open.</p>';
  /* under a note's title: the chat that covers its course */
  function doubtBar(g){
    var full=dbtCourse(g),hit=dbtList().filter(function(x){return x.url&&dbtCovers(x,full,g.course)});
    return '<div class="dbt" data-doubt><div class="dbt-row">'+
      (hit.length===1?dbtLink(hit[0].url,'btn pri','Ask a doubt'):dbtButton('data-act="dbtnote" data-c="'+esc(full)+'" data-raw="'+esc(g.course)+'"'))+
      '<button type="button" class="btn" data-act="dbtcopy" data-name="'+esc((g.course?g.course+': ':'')+g.base)+'">Copy note name</button>'+
      '</div>'+dbtFoot(hit)+'</div>';
  }
  /* one slim row on every Study tab */
  function doubtRow(){
    var ok=dbtList().filter(function(x){return x.url});
    return '<div class="dbt dbt-study" data-doubt>'+(ok.length===1?dbtLink(ok[0].url,'btn pri','Ask a doubt'):dbtButton('data-act="dbtstudy"'))+dbtFoot(ok)+'</div>';
  }
  function dbtCoursesText(x){return x.courses.length?x.courses.join(', '):'No courses yet'}
  var DBT_CLOSE='<button type="button" class="btn" data-act="sheetclose">Close</button>';
  function dbtPicker(list){
    sheet('<h2>Which doubts chat?</h2><div class="stack" data-dbt-pick>'+list.map(function(x){
      return '<div class="dbt-opt">'+dbtLink(x.url,'btn dbt-pick','<b>'+esc(x.name)+'</b><span>'+esc(dbtCoursesText(x))+'</span>')+dbtWeb(x.url)+'</div>';
    }).join('')+DBT_CLOSE+'</div>');
  }
  function dbtNone(full,raw){
    var others=full?dbtList().filter(function(x){return x.url&&!dbtCovers(x,full,raw)}):[];
    sheet('<h2>Ask a doubt'+(full?'<small>'+esc(full)+'</small>':'')+'</h2><div class="stack" data-dbt-none><p style="margin:0">No doubts chat for this course yet</p>'+
      '<button type="button" class="btn pri" data-act="dbtnew" data-c="'+esc(full)+'">Add a link</button>'+
      others.map(function(x){return '<button type="button" class="btn" data-act="dbtuse" data-id="'+esc(x.id)+'" data-c="'+esc(full)+'">Use '+esc(x.name)+' for this course</button>'}).join('')+
      DBT_CLOSE+'</div>');
  }
  window.doubtChatsSheet=function(){
    var list=dbtList();
    sheet('<h2>Doubts chats</h2><div class="stack" data-dbt-list>'+(list.length?'<div class="list">'+list.map(function(x){
      return '<div class="dbt-item" data-id="'+esc(x.id)+'"><b>'+esc(x.name)+'</b><span>'+esc(dbtCoursesText(x))+'</span>'+(x.url?'':'<span class="dbt-err">The link needs fixing. Tap Edit.</span>')+
        '<div class="dbt-row"><button type="button" class="btn sm" data-act="dbtedit" data-id="'+esc(x.id)+'" aria-label="Edit '+esc(x.name)+'">Edit</button><button type="button" class="btn sm ghost" data-act="dbtremove" data-id="'+esc(x.id)+'" aria-label="Remove '+esc(x.name)+'">Remove</button></div></div>';
    }).join('')+'</div>':emptyState('No doubts chats yet.'))+
      '<button type="button" class="btn pri" data-act="dbtnew" data-from="list">Add a chat</button>'+DBT_CLOSE+'</div>');
  };
  /* CFA, every current course, courses only unsorted notes have, then anything this chat already holds */
  function dbtChoices(extra){
    var seen={},out=[];
    ['CFA'].concat(Object.keys(COURSES).map(function(k){return COURSES[k]}),nAll().filter(function(g){return !g.cid}).map(function(g){return g.course}),extra).forEach(function(c){
      var n=nz(c);if(n&&!seen[n]){seen[n]=1;out.push(c)}
    });
    return out;
  }
  function dbtEditor(id,from,pre){
    var x=id?dbtList().filter(function(y){return y.id===id})[0]:null;
    var have=x?x.courses:pre?[pre]:[],on={};have.forEach(function(c){on[nz(c)]=1});
    sheet('<h2>'+(x?'Edit chat':'Add a chat')+'</h2><form class="stack" data-form="dbtchat" data-id="'+esc(x?x.id:'')+'" data-from="'+esc(from||'')+'" novalidate>'+
      '<label class="fld"><span>Name</span><input type="text" name="name" maxlength="60" value="'+esc(x?x.name:'')+'" placeholder="For example, CFA doubts" autocomplete="off" aria-describedby="dbt-err"></label>'+
      '<label class="fld"><span>Link to your Claude chat</span><input type="url" name="url" value="'+esc(x?x.raw:'')+'" placeholder="https://claude.ai/code/..." autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="dbt-err"></label>'+
      '<fieldset class="dbt-set"><legend>Courses</legend>'+dbtChoices(have).map(function(c){
        return '<label class="dbt-ck"><input type="checkbox" name="course" value="'+esc(c)+'"'+(on[nz(c)]?' checked':'')+'><span>'+esc(c)+'</span></label>';
      }).join('')+'</fieldset>'+
      '<p class="muted" style="font-size:13px;margin:0">You can add courses later.</p>'+
      '<p class="dbt-err" id="dbt-err" role="alert"></p>'+
      '<button type="submit" class="btn pri">Save</button>'+
      (from==='list'?'<button type="button" class="btn" data-act="dbtlist">Back</button>':DBT_CLOSE)+'</form>');
  }
  function doubtCopy(name){
    var ok=function(){toast('Copied: '+name,{noUndo:true})},fail=function(){toast('Copy was blocked by the browser',{noUndo:true})};
    function legacy(){try{var ta=document.createElement('textarea');ta.value=name;document.body.appendChild(ta);ta.select();var done=document.execCommand('copy');ta.remove();done?ok():fail()}catch(e){fail()}}
    try{navigator.clipboard.writeText(name).then(ok,legacy)}catch(e){legacy()}
  }
  document.addEventListener('click',function(e){
    /* a pick in the chooser: let the link open first, then close the sheet */
    if(e.target.closest&&e.target.closest('[data-dbt-pick] a'))return void setTimeout(closeSheet,0);
    var b=e.target.closest&&e.target.closest('[data-act^="dbt"]');if(!b)return;
    var a=b.dataset.act,id=b.dataset.id,c=b.dataset.c,list;
    if(a==='dbtlist')window.doubtChatsSheet();
    else if(a==='dbtcopy')doubtCopy(b.dataset.name);
    else if(a==='dbtnew')dbtEditor('',b.dataset.from,c);
    else if(a==='dbtedit')dbtEditor(id,'list');
    else if(a==='dbtstudy'){
      list=dbtList();var ok=list.filter(function(x){return x.url});
      if(ok.length>1)dbtPicker(ok);else dbtEditor(list.length?list[0].id:'');
    }else if(a==='dbtnote'){
      list=dbtList().filter(function(x){return x.url&&dbtCovers(x,c,b.dataset.raw)});
      if(list.length)dbtPicker(list);else dbtNone(c,b.dataset.raw);
    }else if(a==='dbtuse'){
      var one=dbtChats()[id];if(!one)return;
      var before=(one.courses||[]).slice();one.courses=before.concat([c]);closeSheet();dbtPut(id,one);
      toast(one.name+' now covers '+c,{undo:function(){var cur=dbtChats()[id];if(!cur)return;cur.courses=before;dbtPut(id,cur)}});
    }else if(a==='dbtremove'){
      var old=dbtChats()[id];if(!old)return;
      dbtPut(id,null);window.doubtChatsSheet();
      toast('Removed '+old.name,{undo:function(){dbtPut(id,old);if(document.querySelector('#layer [data-dbt-list]'))window.doubtChatsSheet()}});
    }
  });
  document.addEventListener('submit',function(e){
    var f=e.target.closest&&e.target.closest('form[data-form="dbtchat"]');if(!f)return;
    e.preventDefault();
    var say=function(msg,el){f.querySelector('#dbt-err').textContent=msg;el.focus()};
    var name=f.elements.name.value.trim(),url=doubtUrl(f.elements.url.value);
    if(!name)return say('Give this chat a name.',f.elements.name);
    if(!url)return say('That is not a claude.ai link. Copy the link of your chat (it starts with https://claude.ai/) and paste it here.',f.elements.url);
    var all=dbtChats(),id=f.dataset.id||'c'+uid(),from=f.dataset.from;
    var n=all[id]?all[id].n:Object.keys(all).reduce(function(m,k){return Math.max(m,+(all[k]||{}).n||0)},0)+1;
    var courses=[].map.call(f.querySelectorAll('input[name=course]:checked'),function(i){return i.value});
    closeSheet();dbtPut(id,{name:name,url:url,courses:courses,n:n});
    if(from==='list')window.doubtChatsSheet();
    toast('Chat saved',{noUndo:true});
  });

  function viewCfa(){
    var t=t0(),cd=diff(cfaDate(),t),tg=(C().targets||{}).cfaMin;
    var wk=0,i;for(i=0;i<7;i++)wk+=+(day(addDays(t,-i)).cfaMin)||0;
    var row=statRow([
      {label:'To the exam',value:cd>0?(Math.round(cd/30.4*10)/10)+' months':cd===0?'Today':'Passed',sub:dlabel(cfaDate()),tone:'acc'},
      {label:'Days left',value:String(Math.max(0,cd))},
      {label:'Daily target',value:(tg||60)+' min',sub:'last 7 days: '+wk+' min'}
    ]);
    return row+cfaSetCard()+'<div class="st-stack st-pad">'+cfaSystem()+'</div>';
  }
  /* the CFA coach's weekly practice set: newest Drive link in its cfa-* suggestions (only drive.google.com file links) */
  function cfaSetLink(){
    var ps=[];try{ps=(typeof XS!=='undefined'&&XS.props)||[]}catch(e){}
    var best=null;
    ps.forEach(function(p){if(!/^cfa-\d{4}-\d{2}-\d{2}$/.test(p.id||''))return;
      (p.items||[]).forEach(function(it){var m=/https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\/view/.exec(String((it&&it.why)||'')+' '+String((it&&it.text)||''));
        if(m&&(!best||p.id>best.id))best={id:p.id,url:m[0]}})});
    return best;
  }
  window.STUDY_cfaSet=cfaSetLink;
  function cfaSetCard(){
    var b=cfaSetLink();if(!b)return '';
    var d=b.id.slice(4);
    return '<section class="card st-pad" data-cfaset><h2>Practice set<small>from the CFA coach, '+esc(dlabel(d))+'</small></h2>'+
      '<p class="muted" style="font-size:13px;margin:0 0 var(--s3)">15 original questions for this week, answers at the bottom.</p>'+
      '<a class="btn pri" style="display:inline-flex;align-items:center;min-height:44px;text-decoration:none" href="'+esc(b.url)+'" target="_blank" rel="noopener">Open this week\'s practice set</a></section>';
  }

  function viewTasks(){
    var P={high:0,med:1,low:2},byPri=function(a,b){return P[a.pri||'med']-P[b.pri||'med']};
    var open=state.todos.filter(function(x){return !x.done}).sort(tkSort),done=state.todos.filter(function(x){return x.done}).sort(byPri);
    var todo='<section class="card st-todo"><h2>To-do<small>'+open.length+' open</small></h2><form class="row" data-form="todo" style="margin-bottom:8px"><input type="text" name="title" placeholder="Add a task" required aria-label="Task"><select name="q" style="width:136px;flex:none" aria-label="Matrix box"><option value="q1">Do now</option><option value="q2" selected>Schedule</option><option value="q3">Delegate</option><option value="q4">Later</option></select><button class="btn pri" type="submit">Add</button></form><div class="row" style="margin:0 0 var(--s2)"><button class="btn ghost sm" type="button" data-x="tknew" data-td="task-more">Add with a date and reminder</button></div>'+
      (open.length?'<div class="list">'+open.map(todoRow).join('')+'</div>':emptyState(done.length?'Everything is done. Add the next task above.':'No tasks yet. Add one above.'))+
      (done.length?'<details class="st-more" id="st-done" style="margin-top:var(--s3)"'+(state.studyDoneOpen?' open':'')+'><summary class="btn ghost sm">Done ('+done.length+')</summary><div class="list" style="margin-top:var(--s2)">'+done.map(todoRow).join('')+'</div></details>':'')+'</section>';
    return '<div class="st-tasks">'+matrixCard()+todo+'</div>';
  }
  /* the Eisenhower matrix, with a done toggle on deadline items too (the old card only had it on to-dos) */
  matrixCard=function(){
    var t=todayStr(),open=state.todos.filter(function(x){return !x.done});
    var ac=acadList().filter(function(a){return a.d&&!a.done&&diff(a.d,t)>=0&&diff(a.d,t)<=14}).sort(function(a,b){return a.d<b.d?-1:1});
    var cell=function(c){
      var q=c[0],n=c[1],sub=c[2];
      var mine=open.filter(function(x){return todoQ(x)===q}).map(function(x){return '<div class="mx"><button class="x" data-act="tododone" data-id="'+x.id+'" aria-label="Mark done">○</button><span>'+esc(x.title)+'</span>'+(tkWhen(x)?'<em class="tk-mx'+(tkWhen(x).over?' over':'')+'">'+esc(tkWhen(x).text)+'</em>':'')+'<button class="x" data-act="todoq" data-id="'+x.id+'" aria-label="Move to the next box" title="Move">↻</button><button class="x" data-act="tododel" data-id="'+x.id+'" aria-label="Delete">×</button></div>'});
      var auto=(q==='q1'?ac.filter(function(a){return diff(a.d,t)<=3}):q==='q2'?ac.filter(function(a){return diff(a.d,t)>3}):[]).map(function(a){var k=diff(a.d,t);
        return '<div class="mx auto"><button class="x" data-act="acaddone" data-id="'+esc(a.id)+'" aria-label="Mark done">○</button><span>'+esc(a.t)+'</span><em>'+esc((COURSES[a.c]||'').split(' ')[0])+' · '+(k===0?'today':k+' d')+'</em></div>'});
      return '<div class="quad '+q+'"><div class="qh"><b>'+n+'</b><span>'+sub+'</span></div>'+(mine.concat(auto).join('')||'<div class="faint" style="font-size:12px">Nothing here</div>')+'</div>';
    };
    return '<section class="card"><h2>Priority matrix<small>Eisenhower</small></h2><div class="matrix">'+QUAD.map(cell).join('')+'</div><p class="faint" style="font-size:12px;margin:10px 0 0">Deadlines due within 3 days sit in Do now, the next two weeks in Schedule. Tap ↻ to move a task to the next box.</p></section>';
  };

  /* ===== Revise: open-book exam prep per course (cfg.revise) ===== */
  var CONF=['Not rated','Shaky','OK','Solid'];
  function rvData(c){var r=(C().revise||{})[c]||{};return {topics:r.topics||[],cases:r.cases||[],notes:r.notes||[]}}
  function rvNextExam(c){
    var t=t0(),L=acadList().filter(function(a){return !a.done&&a.d&&diff(a.d,t)>=0&&(a.k==='Exam'||a.k==='Test')&&(!c||a.c===c)}).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
    return L[0]||null;
  }
  function rvCourse(){
    var k=state.rvCourse;if(k&&COURSES[k])return k;
    var a=rvNextExam();return a&&COURSES[a.c]?a.c:Object.keys(COURSES)[0];
  }
  function rvSave(c,fn){
    var all=JSON.parse(JSON.stringify(C().revise||{})),cur=all[c]||{};
    cur={topics:cur.topics||[],cases:cur.cases||[],notes:cur.notes||[]};fn(cur);all[c]=cur;
    saveCfg({revise:all});render();
  }
  function rvDelUndo(c,kind,id){
    var d=rvData(c),arr=d[kind],i=arr.findIndex(function(x){return x.id===id});if(i<0)return;
    var item=JSON.parse(JSON.stringify(arr[i]));
    rvSave(c,function(cur){cur[kind]=cur[kind].filter(function(x){return x.id!==id})});
    toast('Removed',{undo:function(){rvSave(c,function(cur){cur[kind].splice(Math.min(i,cur[kind].length),0,item)})}});
  }
  function rvPace(c,d){
    var a=rvNextExam(c);if(!a)return '';
    var left=d.topics.filter(function(x){return !x.done}).length,n=diff(a.d,t0());
    if(!d.topics.length)return '';
    if(!left)return 'Every topic is revised. Use Quiz me to keep the cases fresh.';
    var per=n>0?left/n:left;
    return (Math.round(per*10)/10)+' topic'+(per===1?'':'s')+' a day to finish by '+dlabel(a.d)+' ('+(n>0?n+' day'+(n===1?'':'s'):'today')+')';
  }
  function rvChips(c){
    return '<div class="chips" style="margin-top:var(--s4)" role="group" aria-label="Revise course">'+Object.keys(COURSES).map(function(k){
      return '<button class="chip" style="min-height:44px" aria-pressed="'+(k===c)+'" data-act="rvcourse" data-v="'+esc(k)+'">'+esc(cshort(k))+'</button>'}).join('')+'</div>';
  }
  function rvTopics(c,d){
    var done=d.topics.filter(function(x){return x.done}).length,shaky=d.topics.filter(function(x){return x.conf===1}).length,pace=rvPace(c,d);
    var rows=d.topics.map(function(x){
      var cf=+x.conf||0;
      return '<div class="li rv-li"><button class="rv-dot" data-act="rvconf" data-id="'+esc(x.id)+'" aria-label="Confidence: '+CONF[cf]+'. Tap to change"><i class="c'+cf+'"></i></button>'+
        '<div class="m"><b style="font-weight:500;'+(x.done?'text-decoration:line-through;color:var(--faint)':'')+'">'+esc(x.t)+'</b><span>'+CONF[cf]+'</span></div>'+
        '<button class="x rv-tog" style="font-size:18px;color:'+(x.done?'var(--good)':'var(--mute)')+'" data-act="rvdone" data-id="'+esc(x.id)+'" aria-label="Toggle revised">'+(x.done?'●':'○')+'</button>'+
        '<button class="x" data-act="rvdel" data-k="topics" data-id="'+esc(x.id)+'" aria-label="Remove topic">×</button></div>'}).join('');
    return '<section class="card" id="rv-topics"><h2>Topics to revise<small id="rv-sum">'+done+' of '+d.topics.length+' revised · '+shaky+' shaky</small></h2>'+
      (pace?'<p id="rv-pace" style="margin:0 0 var(--s3);font-size:14px">'+esc(pace)+'</p>':'')+
      (d.topics.length?'<div class="bar"><i style="width:'+(done/d.topics.length*100)+'%"></i></div><div class="list">'+rows+'</div>':emptyState('No topics yet. Add the syllabus headings you need to revise.'))+
      '<form class="rv-add one" data-form="rvtopic"><input type="text" name="t" required placeholder="Add a topic, press Enter" aria-label="New topic" autocomplete="off"><button class="btn pri" type="submit">Add</button></form></section>';
  }
  function rvCases(c,d){
    var open=state.rvOpen||{};
    var rows=d.cases.map(function(x){
      var tp=x.topicId&&d.topics.filter(function(t){return t.id===x.topicId})[0],isOpen=!!open[x.id];
      return '<div class="li rv-li" style="align-items:flex-start"><div class="m"><button class="rv-name" data-act="rvreveal" data-id="'+esc(x.id)+'" aria-expanded="'+isOpen+'">'+esc(x.name)+'</button>'+
        (isOpen?'<span class="rv-pt">'+esc(x.point||'No point written yet.')+'</span>':'')+(tp?'<span class="muted" style="font-size:12px">'+esc(tp.t)+'</span>':'')+'</div>'+
        '<button class="x" data-act="rvdel" data-k="cases" data-id="'+esc(x.id)+'" aria-label="Remove case">×</button></div>'}).join('');
    return '<section class="card" id="rv-cases"><h2>Cases to remember<small>'+d.cases.length+' · tap a name to test yourself</small></h2>'+
      (d.cases.length?'<div class="list">'+rows+'</div><div style="margin-top:var(--s3)"><button class="btn pri" style="min-height:44px" data-act="rvquiz">Quiz me</button></div>':emptyState('No cases yet. Add the cases you must be able to cite.'))+
      '<form class="rv-add" data-form="rvcase"><input type="text" name="name" required placeholder="Case name" aria-label="Case name" autocomplete="off"><input type="text" name="point" placeholder="Holding or point, one line" aria-label="Holding" autocomplete="off">'+
      (d.topics.length?'<select name="topicId" aria-label="Linked topic"><option value="">No linked topic</option>'+d.topics.map(function(t){return '<option value="'+esc(t.id)+'">'+esc(t.t)+'</option>'}).join('')+'</select>':'')+
      '<button class="btn pri" type="submit">Add case</button></form></section>';
  }
  function rvNotes(c,d){
    var rows=d.notes.map(function(x){
      var ref=x.ref||'',link=/^https?:\/\//i.test(ref)?'<a href="'+esc(ref)+'" target="_blank" rel="noopener noreferrer" style="overflow-wrap:anywhere">'+esc(ref)+'</a>':esc(ref);
      return '<div class="li rv-li"><div class="m"><b style="font-weight:500">'+esc(x.title)+'</b><span style="overflow-wrap:anywhere">'+link+'</span></div><button class="x" data-act="rvdel" data-k="notes" data-id="'+esc(x.id)+'" aria-label="Remove note">×</button></div>'}).join('');
    return '<section class="card" id="rv-notes"><h2>Note index<small>where things are</small></h2>'+
      (d.notes.length?'<div class="list">'+rows+'</div>':emptyState('No index entries yet. Note where each topic lives in your open-book material.'))+
      '<form class="rv-add" data-form="rvnote"><input type="text" name="title" required placeholder="Title, e.g. Judicial review" aria-label="Title" autocomplete="off"><input type="text" name="ref" placeholder="Page, tab, file or link" aria-label="Reference" autocomplete="off"><button class="btn pri" type="submit">Add to index</button></form></section>';
  }
  function rvQuizView(c,d){
    var q=state.rvQuiz,left=q.q.length,total=q.total;
    if(!left)return '<section class="card" id="rv-quiz"><div class="rv-q"><h3>All '+total+' case'+(total===1?'':'s')+' recalled</h3><div class="row"><button class="btn pri" data-act="rvquit">Back to revision</button></div></div></section>';
    var x=d.cases.filter(function(k){return k.id===q.q[0]})[0];
    if(!x){q.q.shift();return rvQuizView(c,d)}
    return '<section class="card" id="rv-quiz"><h2>Quiz me<small>'+(total-left+1)+' of '+total+' · '+left+' to go</small></h2><div class="rv-q"><h3>'+esc(x.name)+'</h3>'+
      (q.show?'<p class="rv-pt" style="font-size:16px;color:var(--fg)">'+esc(x.point||'No point written yet.')+'</p><div class="row"><button class="btn" data-act="rvagain">Again</button><button class="btn pri" data-act="rvgot">Got it</button></div>':
        '<div class="row"><button class="btn pri" data-act="rvshow">Show the point</button></div>')+
      '<div class="row"><button class="btn ghost sm" data-act="rvquit">Stop</button></div></div></section>';
  }
  function viewRevise(){
    var c=rvCourse(),d=rvData(c);
    var body=state.rvQuiz&&state.rvQuiz.c===c?rvQuizView(c,d):rvTopics(c,d)+'<div class="rv-grid">'+rvCases(c,d)+rvNotes(c,d)+'</div>';
    return rvChips(c)+'<div class="st-stack st-pad" id="rv-body">'+body+'</div>';
  }

  /* ===== Notes: the Scribe's notes, read-only, with a small safe Markdown renderer ===== */
  var NLEG=[['Lecture slides','','plain text'],['Lecture recording','#3b82f6'],['Law text: Acts, cases, readings','#22a35a'],['Your handwritten notes','#a56bf0'],['Peer notes','#e8891a'],['Added by Claude','#7a808a']];
  var NKIND=[['lecture','Lectures/'],['module','Modules/'],['week','Weeks/'],['revision','Revision/'],['practice','Practice/'],['todo','To do'],['cfa','CFA/']];
  var nz=function(s){return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,'')};
  function nCourseOf(name){
    var n=nz(name);if(!n)return '';var ids=Object.keys(COURSES),i,k,c;
    for(i=0;i<ids.length;i++){k=ids[i];if(nz(k)===n||nz(COURSES[k])===n||nz(cshort(k))===n)return k}
    for(i=0;i<ids.length;i++){k=ids[i];c=[nz(COURSES[k]),nz(cshort(k))];if(c.some(function(x){return x.length>=4&&n.length>=4&&(x.indexOf(n)===0||n.indexOf(x)===0)}))return k}
    return '';
  }
  function nBase(path){var b=String(path).split('/').pop();return b.replace(/\.md$/i,'')}
  function nAll(){
    var L=[];try{L=LD.list('notes')}catch(e){}
    var by={};
    L.forEach(function(r){
      if(!r||!r.path||typeof r.md!=='string')return;
      var k=String(r.course||'')+'|'+r.path,g=by[k]||(by[k]={key:k,course:String(r.course||''),path:String(r.path),title:'',kind:'',updatedAt:0,parts:[]});
      g.parts.push({p:+r.part||1,md:r.md});g.updatedAt=Math.max(g.updatedAt,+r.updatedAt||0);if(r.title)g.title=String(r.title);if(r.kind)g.kind=String(r.kind);
    });
    return Object.keys(by).map(function(k){
      var g=by[k];g.parts.sort(function(a,b){return a.p-b.p});g.md=g.parts.map(function(x){return x.md}).join('');
      g.cid=nCourseOf(g.course);g.base=nBase(g.path);
      var m=/^(\d{4}-\d{2}-\d{2})\s+(.*)$/.exec(g.base);g.date=m?m[1]:'';
      if(!g.title)g.title=m?m[2]:g.base;
      if(!NKIND.some(function(x){return x[0]===g.kind})){var p=g.path;g.kind=/^lectures\//i.test(p)?'lecture':/^modules\//i.test(p)?'module':/^weeks\//i.test(p)?'week':/^revision\//i.test(p)?'revision':/^practice\//i.test(p)?'practice':/^to do/i.test(g.base)?'todo':'module'}
      if(nz(g.course)==='cfa'||g.kind==='cfa'){
        g.cid='_cfa';g.kind='cfa';
        var bk=/(?:^|\/)book[\s_-]*(\d+)(?=\/|$)/i.exec(g.path),rd=/reading[\s_-]*(\d+)/i.exec(g.base)||/reading[\s_-]*(\d+)/i.exec(g.title);
        g.book=bk?+bk[1]:0;g.reading=rd?+rd[1]:9999;
      }
      return g;
    });
  }
  function nNum(g){var m=/^(\d+)/.exec(g.base);return m?+m[1]:9999}
  function nSort(a,b){return nNum(a)-nNum(b)||(a.base<b.base?-1:a.base>b.base?1:0)}
  function cfaSort(a,b){return (a.book||1e9)-(b.book||1e9)||a.reading-b.reading||a.title.localeCompare(b.title,undefined,{numeric:true})}

  /* ---- Maths: KaTeX is vendored and loaded only when a note with maths is opened; until then the source shows. ---- */
  var nTexState=0;
  function texHtml(src,disp){return window.katex.renderToString(src,{throwOnError:false,displayMode:disp,trust:false,strict:'ignore',errorColor:'#e58b80',output:'htmlAndMathml'})}
  function mathHtml(src,disp){
    var cls='nt-math'+(disp?' nt-math-d':'');
    if(window.katex)return '<span class="'+cls+'">'+texHtml(src,disp)+'</span>';
    setTimeout(texLoad,0);
    return '<code class="nt-tex'+(disp?' nt-math-d':'')+'">'+esc(src)+'</code>';
  }
  function texUpgrade(){
    if(!window.katex)return;
    [].forEach.call(document.querySelectorAll('code.nt-tex'),function(el){
      var disp=el.classList.contains('nt-math-d'),n=document.createElement('span');n.className='nt-math'+(disp?' nt-math-d':'');
      n.innerHTML=texHtml(el.textContent,disp);el.parentNode.replaceChild(n,el);
    });
  }
  function texLoad(){
    if(window.katex){texUpgrade();return}
    if(nTexState)return;nTexState=1;
    var l=document.createElement('link');l.rel='stylesheet';l.href='vendor/katex/katex.min.css';document.head.appendChild(l);
    var j=document.createElement('script');j.src='vendor/katex/katex.min.js';
    j.onload=function(){texUpgrade();nFit()};l.onload=function(){nFit()};j.onerror=function(){nTexState=0;j.remove();l.remove()};
    document.head.appendChild(j);
  }
  /* ---- CFA reader layout: shrink slightly wide formulas, fade the edges of what scrolls, land on the linked heading. ---- */
  function nEdges(el){
    var left=el.scrollLeft,more=el.scrollWidth-el.clientWidth-left;
    el.classList.toggle('nt-more-l',left>1);el.classList.toggle('nt-more-r',more>1);
  }
  function nFit(){
    var m=document.querySelector('.nt-md.nt-cfa');if(!m)return;
    [].forEach.call(m.querySelectorAll('span.nt-math-d'),function(box){
      box.style.fontSize='';
      var have=box.clientWidth,need=box.scrollWidth;if(!have||need<=have+1||need>have*1.3)return;
      var f=have/need;
      for(var i=0;i<4;i++){box.style.fontSize=(f*100).toFixed(2)+'%';if(box.scrollWidth<=box.clientWidth+1)break;f*=0.98}
    });
    [].forEach.call(m.querySelectorAll('.nt-tw,span.nt-math-d'),nEdges);
    nJump();
  }
  function nJump(){
    var a=state.nAnchor;if(!a||a.key!==state.nOpen)return;
    var h=document.querySelector('#nt-reader .nt-h[data-h="'+a.h+'"]');
    if(!h){state.nAnchor=null;return}
    for(var d=h.parentNode;d&&d.id!=='nt-reader';d=d.parentNode)if(d.tagName==='DETAILS')d.open=true;
    window.scrollTo({top:Math.max(0,h.getBoundingClientRect().top+window.scrollY-16),behavior:'instant'});
    /* keep correcting while maths and fonts settle, then let go */
    if(!a.timer&&!document.querySelector('#nt-reader code.nt-tex'))a.timer=setTimeout(function(){if(state.nAnchor===a)state.nAnchor=null},1200);
  }
  ['touchstart','wheel','mousedown','keydown'].forEach(function(t){document.addEventListener(t,function(){state.nAnchor=null},{capture:true,passive:true})});
  document.addEventListener('scroll',function(e){
    var t=e.target;if(t&&t.classList&&(t.classList.contains('nt-tw')||t.classList.contains('nt-math-d'))&&t.closest('.nt-cfa'))nEdges(t);
  },true);
  window.addEventListener('resize',function(){nFit()});
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',function(){nFit()});

  /* inline maths, Pandoc rules: no space inside the dollars, no digit after the closing one, so "$5 and $10" stays text */
  var RE_IMATH=/(\\\$)|\$\$(?!\s*\$)((?:\\[\s\S]|[^$\\])+?)\$\$|(?<!\$)\$(?![\s$])((?:\\[\s\S]|[^$\\])+?)(?<!\s)\$(?!\d)/g;

  /* a file other than a note (pdf, image, sheet): it lives in the vault, so hand it to Obsidian */
  function isAtt(t){return /\.(?!md$)(?=[a-z0-9]*[a-z])[a-z0-9]{1,5}$/i.test(t)}
  function attLink(t,label){return '<a class="nt-att" href="obsidian://open?vault=CFA&amp;file='+esc(encodeURIComponent(t))+'" aria-label="'+esc(label)+', opens in Obsidian">'+esc(label)+'<span aria-hidden="true">\u00a0↗</span></a>'}

  /* ---- Markdown to safe HTML. Every character of text goes through esc(); the only tags ever produced are the ones named here. ---- */
  function mdInline(s,ctx){
    s=String(s).replace(/[\u0001-\u0004]/g,'');
    var ph=[],raw=[],depth=0,hold=function(h,r){ph.push(h);raw.push(r);return '\u0001'+(ph.length-1)+'\u0002'};
    /* link targets need the source text back, never rendered HTML */
    var unhold=function(x){return x.replace(/\u0001(\d+)\u0002/g,function(m,n){return raw[+n]!=null?unhold(raw[+n]):m})};
    s=s.replace(/`([^`\n]+)`/g,function(m,c){return hold('<code>'+esc(c)+'</code>',m)});
    s=s.replace(RE_IMATH,function(m,lit,disp,inl){return lit?hold('$',m):hold(mathHtml((disp||inl).trim(),!!disp),m)});
    s=s.replace(/<span style="color:\s*(#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3}))\s*;?">|<\/span>|<br\s*\/?>/gi,function(m,hex){
      if(hex){depth++;return hold('<span style="color:'+hex.toLowerCase()+'">')}
      if(/^<br/i.test(m))return hold('<br>');
      if(depth>0){depth--;return hold('</span>')}
      return m;
    });
    if(ctx&&ctx.cfa)s=s.replace(/!\[\[([^\[\]\n]+)\]\]/g,function(m,w){
      var al=unhold(w).split('|'),tg=al[0].split('#')[0].trim(),alias=(al[1]||'').trim();
      if(!isAtt(tg))return hold(esc(tg),m);
      return hold(attLink(tg,alias&&!/^\d+(x\d+)?$/.test(alias)?alias:tg),m);
    });
    s=s.replace(/\[\[([^\[\]\n]+)\]\]/g,function(_,w){
      w=unhold(w);var al=w.split('|'),tg=al[0].split('#')[0].trim(),label=(al[1]||al[0].replace('#',' › ')).trim(),k=ctx&&ctx.links&&tg&&ctx.links[nz(tg.replace(/\.md$/i,''))];
      var h='';
      if(ctx&&ctx.cfa){
        var hp=al[0].indexOf('#')>=0?al[0].split('#').pop().trim():'';h=nz(hp);
        if(!tg&&h){k=ctx.self;label=(al[1]||hp).trim()}
        if(!k&&isAtt(tg))return hold(attLink(tg,label));
      }
      return hold(k?'<a href="#" class="nt-wl" data-act="ntlink" data-k="'+esc(k)+'"'+(h?' data-h="'+h+'"':'')+'>'+esc(label)+'</a>':esc(label));
    });
    s=s.replace(/\[([^\[\]\n]+)\]\(([^()\s]+)(?:\s+"[^"]*")?\)/g,function(_,t,u){
      var inner=mdInline(t.replace(/\u0001(\d+)\u0002/g,'\u0005$1\u0006'),ctx).replace(/\u0005(\d+)\u0006/g,'\u0001$1\u0002');
      u=unhold(u);
      return hold(/^(https?:\/\/|mailto:)/i.test(u)?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+inner+'</a>':inner);
    });
    s=s.replace(/ {2,}\n/g,function(){return hold('<br>')}).replace(/\n/g,' ');
    s=esc(s);
    s=s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g,'<strong>$1</strong>').replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g,'$1<strong>$2</strong>');
    s=s.replace(/~~(?=\S)([\s\S]*?\S)~~/g,'<s>$1</s>');
    s=s.replace(/(^|[^\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?!\*)/g,'$1<em>$2</em>').replace(/(^|[^\w])_(?=[^\s_])([^_]*?[^\s_])_(?!\w)/g,'$1<em>$2</em>');
    for(;depth>0;depth--)s+='</span>';
    var back=function(x){return x.replace(/\u0001(\d+)\u0002/g,function(_,n){return back(ph[+n]||'')})};
    return back(s);
  }
  var RE_LI=/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/,RE_HR=/^\s{0,3}([-*_])(\s*\1){2,}\s*$/,RE_SEP=/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  function mdCells(l){
    var mth=[];l=l.trim().replace(RE_IMATH,function(m,lit){if(lit)return m;mth.push(m);return '\u0007'+(mth.length-1)+'\u0007'});
    l=l.replace(/^\|/,'').replace(/\|$/,'');
    return l.split(/(?<!\\)\|/).map(function(c){return c.replace(/\\\|/g,'|').replace(/\u0007(\d+)\u0007/g,function(_,n){return mth[+n]}).trim()});
  }
  /* a line opening a display block: $$ alone, $$…$$ by itself, or $$ whose closing comes on a later line */
  function isMathStart(l){var m=/^\s*\$\$(.*)$/.exec(l);if(!m)return false;var t=m[1].trim(),i=t.indexOf('$$');return i<0||i===t.length-2}
  function isBlockStart(l,nx){return isMathStart(l)||/^\s*(`{3,}|~{3,})/.test(l)||/^#{1,6}\s/.test(l)||RE_HR.test(l)||/^\s*>/.test(l)||RE_LI.test(l)||(l.indexOf('|')>=0&&nx!=null&&RE_SEP.test(nx))}
  function mdList(items,ctx){
    var base=items[0].ind,ord=items[0].ord,out='<'+(ord?'ol'+(items[0].num>1?' start="'+items[0].num+'"':''):'ul')+'>',i=0;
    while(i<items.length){
      var it=items[i],kids=[];i++;
      while(i<items.length&&items[i].ind>base){kids.push(items[i]);i++}
      var tx=it.tx,tk=/^\[([ xX])\]\s+(.*)$/.exec(tx);if(tk)tx=(tk[1]===' '?'☐ ':'☑ ')+tk[2];
      out+='<li>'+mdInline(tx,ctx)+(kids.length?mdList(kids,ctx):'')+'</li>';
    }
    return out+'</'+(ord?'ol':'ul')+'>';
  }
  function mdQuote(q,ctx){
    var m=/^\[!([A-Za-z]+)\]([+-])?\s*(.*)$/.exec(q[0]||'');
    if(!m)return '<blockquote>'+mdBlocks(q,ctx)+'</blockquote>';
    var type=m[1].toLowerCase(),n=ctx&&(ctx.coN=(ctx.coN||0)+1),open=m[2]==='+';
    if(ctx&&ctx.co&&n in ctx.co)open=ctx.co[n];
    var title=m[3]?mdInline(m[3],ctx):esc(type.charAt(0).toUpperCase()+type.slice(1)),body='<div class="nt-co-b">'+mdBlocks(q.slice(1),ctx)+'</div>',cls='nt-co nt-co-'+type;
    return m[2]?'<details class="'+cls+'" data-co="'+n+'"'+(open?' open':'')+'><summary class="nt-co-t">'+title+'</summary>'+body+'</details>':
      '<div class="'+cls+'"><div class="nt-co-t">'+title+'</div>'+body+'</div>';
  }
  function mdBlocks(lines,ctx){
    var out=[],i=0,m;
    while(i<lines.length){
      var ln=lines[i];
      if(/^\s*$/.test(ln)){i++;continue}
      if((m=/^\s*(`{3,}|~{3,})/.exec(ln))){
        var f=m[1].charAt(0),buf=[];i++;
        while(i<lines.length&&!(new RegExp('^\\s*'+(f==='`'?'`':'~')+'{3,}\\s*$')).test(lines[i])){buf.push(lines[i]);i++}
        i++;out.push('<pre><code>'+esc(buf.join('\n'))+'</code></pre>');continue;
      }
      if(isMathStart(ln)){
        var one=ln.trim().slice(2),mb=[],j=i,done=false;
        if(one.trim().slice(-2)==='$$'&&one.trim().length>2){mb=[one.trim().slice(0,-2)];done=true}
        else{mb=[one];for(j=i+1;j<lines.length;j++){var e=/^(.*?)\$\$\s*$/.exec(lines[j]);if(e){mb.push(e[1]);done=true;break}mb.push(lines[j])}}
        if(done&&mb.join('').trim()){out.push(mathHtml(mb.join('\n').trim(),true));i=j+1;continue}
      }
      if((m=/^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(ln))){var lv=Math.min(m[1].length+1,6);var hid='';
        if(ctx&&ctx.cfa){var hs=nz(m[2]),seen=ctx.ids||(ctx.ids={});seen[hs]=(seen[hs]||0)+1;hid=' id="nth-'+hs+(seen[hs]>1?'-'+seen[hs]:'')+'" data-h="'+hs+'"'}
        out.push('<h'+lv+' class="nt-h"'+hid+'>'+mdInline(m[2],ctx)+'</h'+lv+'>');i++;continue}
      if(RE_HR.test(ln)){out.push('<hr>');i++;continue}
      if(/^\s*>/.test(ln)){var q=[];while(i<lines.length&&/^\s*>/.test(lines[i])){q.push(lines[i].replace(/^\s*>\s?/,''));i++}out.push(mdQuote(q,ctx));continue}
      if(ln.indexOf('|')>=0&&i+1<lines.length&&RE_SEP.test(lines[i+1])){
        var head=mdCells(ln),al=mdCells(lines[i+1]).map(function(c){return /^:-+:$/.test(c)?'center':/-:$/.test(c)?'right':''}),rows=[];i+=2;
        while(i<lines.length&&lines[i].indexOf('|')>=0&&!/^\s*$/.test(lines[i])){rows.push(mdCells(lines[i]));i++}
        var cell=function(tag,c,k){var v=mdInline(c,ctx);return '<'+tag+(al[k]?' style="text-align:'+al[k]+'"':'')+'>'+(ctx&&ctx.cfa?'<div class="nt-c">'+v+'</div>':v)+'</'+tag+'>'};
        out.push('<div class="nt-tw"><table><thead><tr>'+head.map(function(c,k){return cell('th',c,k)}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+head.map(function(_,k){return cell('td',r[k]||'',k)}).join('')+'</tr>'}).join('')+'</tbody></table></div>');
        continue;
      }
      if((m=RE_LI.exec(ln))){
        var items=[];
        while(i<lines.length){
          var mm=RE_LI.exec(lines[i]);
          if(mm&&!RE_HR.test(lines[i])){items.push({ind:mm[1].replace(/\t/g,'    ').length,ord:/\d/.test(mm[2].charAt(0)),num:parseInt(mm[2],10)||1,tx:mm[3]});i++}
          else if(items.length&&/^\s+\S/.test(lines[i])&&!isBlockStart(lines[i])){items[items.length-1].tx+=' '+lines[i].trim();i++}
          else break;
        }
        out.push(mdList(items,ctx));continue;
      }
      var para=[ln];i++;
      while(i<lines.length&&!/^\s*$/.test(lines[i])&&!isBlockStart(lines[i],lines[i+1]))para.push(lines[i++]);
      out.push('<p>'+mdInline(para.join('\n'),ctx)+'</p>');
    }
    return out.join('');
  }
  function mdRender(md,ctx){
    md=String(md||'').replace(/\r\n?/g,'\n').replace(/^﻿/,'');
    md=md.replace(/^---\n[\s\S]*?\n---\n/,'').replace(/<!--[\s\S]*?-->/g,'');
    return mdBlocks(md.split('\n'),ctx);
  }
  window.mdRender=mdRender;

  function nCourse(all){
    var cs=Object.keys(COURSES),uns=all.some(function(g){return !g.cid}),k=state.nCourse;
    var cfa=all.some(function(g){return g.cid==='_cfa'});
    if(k==='_uns'&&uns)return k;
    if(k==='_cfa'&&cfa)return k;
    if(k&&COURSES[k])return k;
    for(var i=0;i<cs.length;i++){if(all.some(function(g){return g.cid===cs[i]}))return cs[i]}
    if(cfa)return '_cfa';
    return cs[0]||(uns?'_uns':'');
  }
  function nReading(g){return g.cid==='_cfa'&&g.reading!==9999?'Reading '+g.reading:''}
  function nRow(g){
    var rd=nReading(g);
    return '<button type="button" class="nt-row" data-act="ntopen" data-k="'+esc(g.key)+'"><b>'+esc(g.title)+'</b>'+(g.date?'<span>'+esc(dlabel(g.date))+'</span>':'')+(rd?'<span>'+rd+'</span>':'')+'</button>';
  }
  function nSection(title,list,extra){
    if(!list.length)return '';
    return '<section class="card"><h2>'+esc(title)+'<small>'+list.length+'</small></h2><div class="list">'+list.map(nRow).join('')+'</div>'+(extra||'')+'</section>';
  }
  function nSnippet(md,q){
    var t=String(md).replace(/<[^>]*>/g,'').replace(/[#*_`>|]/g,' ').replace(/\s+/g,' '),i=t.toLowerCase().indexOf(q);
    if(i<0)return '';var a=Math.max(0,i-30);return (a?'…':'')+t.slice(a,i+q.length+60);
  }
  function nBody(mine,q){
    q=String(q||'').trim().toLowerCase();
    var isCfa=!!(mine[0]&&mine[0].cid==='_cfa');
    if(q){
      var hits=mine.filter(function(g){return g.title.toLowerCase().indexOf(q)>=0||g.md.toLowerCase().indexOf(q)>=0}).sort(isCfa?cfaSort:function(a,b){return (b.date||'').localeCompare(a.date||'')||nSort(a,b)});
      return '<section class="card"><h2>Search results<small>'+hits.length+'</small></h2>'+(hits.length?'<div class="list">'+hits.map(function(g){
        var sn=g.title.toLowerCase().indexOf(q)>=0?'':nSnippet(g.md,q);
        return '<button type="button" class="nt-row" data-act="ntopen" data-k="'+esc(g.key)+'"><b>'+esc(g.title)+'</b><span>'+esc(g.path)+'</span>'+(sn?'<em>'+esc(sn)+'</em>':'')+'</button>'}).join('')+'</div>':emptyState('Nothing matches “'+esc(q)+'”.'))+'</section>';
    }
    if(isCfa){
      var books={};mine.slice().sort(cfaSort).forEach(function(g){(books[g.book]=books[g.book]||[]).push(g)});
      return Object.keys(books).map(Number).sort(function(a,b){return (a||1e9)-(b||1e9)}).map(function(n){return nSection(n?'Book '+n:'Other',books[n])}).join('');
    }
    var lec=mine.filter(function(g){return g.kind==='lecture'}).sort(function(a,b){return (b.date||'').localeCompare(a.date||'')||(b.base<a.base?-1:1)});
    var rest=lec.slice(5),html=nSection('Latest lectures',lec.slice(0,5),rest.length?'<details class="st-more" style="margin-top:var(--s3)"><summary class="btn ghost sm">Earlier lectures ('+rest.length+')</summary><div class="list" style="margin-top:var(--s2)">'+rest.map(nRow).join('')+'</div></details>':'');
    html+=nSection('Modules',mine.filter(function(g){return g.kind==='module'}).sort(nSort));
    html+=nSection('Weeks',mine.filter(function(g){return g.kind==='week'}).sort(nSort));
    html+=nSection('Revision',mine.filter(function(g){return g.kind==='revision'}).sort(nSort));
    html+=nSection('Practice',mine.filter(function(g){return g.kind==='practice'}).sort(nSort));
    html+=nSection('To do',mine.filter(function(g){return g.kind==='todo'}).sort(nSort));
    return html||'<section class="card">'+emptyState('No notes for this course yet. The Scribe sends each note here after saving it on your Mac.')+'</section>';
  }
  function nLegend(){
    return '<details class="st-disc nt-leg"><summary>Colour legend</summary><div class="nt-legrow">'+NLEG.map(function(x){
      return '<span><i style="background:'+(x[1]||'var(--fg)')+'"></i>'+esc(x[0])+'</span>'}).join('')+'</div></details>';
  }
  function nReader(all,k){
    var g=all.filter(function(x){return x.key===k})[0];
    if(!g)return null;
    var cfa=g.cid==='_cfa',links={},pool=all.filter(function(x){return g.cid?x.cid===g.cid:x.course===g.course});
    if(cfa){
      /* full path first, then file name, then title: the first note to claim a name keeps it */
      pool.forEach(function(x){links[nz(x.path.replace(/\.md$/i,''))]=x.key});
      pool.forEach(function(x){links[nz(x.base)]=links[nz(x.base)]||x.key});
      pool.forEach(function(x){links[nz(x.title)]=links[nz(x.title)]||x.key});
    }else pool.forEach(function(x){links[nz(x.base)]=x.key;links[nz(x.title)]=links[nz(x.title)]||x.key});
    if(!state.nCo||state.nCo.key!==k)state.nCo={key:k,open:{}};
    /* the toggle event is queued, so also read what is open on screen right now */
    var was=document.getElementById('nt-reader');
    if(was&&was.dataset.k===k)[].forEach.call(was.querySelectorAll('details[data-co]'),function(d){state.nCo.open[d.dataset.co]=d.open});
    var where=cfa?'<div class="nt-obs"><a class="btn sm" id="nt-obsidian" href="obsidian://open?vault=CFA&amp;file='+esc(encodeURIComponent(g.path.replace(/\.md$/i,'')))+'">Open in Obsidian</a><span>Works on devices that have the vault.</span></div>':
      '<p class="nt-path">Find it in Finder: <span>'+esc(g.course?g.course+' › ':'')+esc(g.path)+'</span></p>'+nLegend();
    var rd=nReading(g);
    var md=g.md.replace(/^((?:---\n[\s\S]*?\n---\n)?(?:\s*<!--[\s\S]*?-->)*\s*)#[ \t]+([^\n]*)\n/,function(m,pre,h){
      if(rd)h=h.replace(/^\s*reading\s*\d+\s*[:\-–—]\s*/i,'');
      return nz(h)===nz(g.title)?pre:m;
    });
    var body=mdRender(md,{links:links,cfa:cfa,self:g.key,co:state.nCo.open});
    if(cfa)setTimeout(nFit,0);
    return '<div class="st-stack st-pad'+(cfa?' nt-cfa-page':'')+'"><section class="card" id="nt-reader" data-k="'+esc(k)+'"><button type="button" class="btn ghost sm" data-act="ntback" id="nt-back">‹ Back to notes</button>'+
      (rd?'<p class="nt-rd">'+rd+'</p><h2>':'<h2 style="margin-top:var(--s3)">')+esc(g.title)+'</h2>'+doubtBar(g)+where+
      '<div class="nt-md'+(cfa?' nt-cfa':'')+'">'+body+'</div></section></div>';
  }
  function viewNotes(){
    var all=nAll();
    if(state.nOpen){var r=nReader(all,state.nOpen);if(r)return r;state.nOpen=null}
    var c=nCourse(all),cs=Object.keys(COURSES),uns=all.some(function(g){return !g.cid});
    var chips='<div class="chips" style="margin-top:var(--s4)" role="group" aria-label="Notes course">'+cs.map(function(k){
      return '<button class="chip" aria-pressed="'+(k===c)+'" data-act="ntcourse" data-v="'+esc(k)+'">'+esc(cshort(k))+'</button>'}).join('')+(all.some(function(g){return g.cid==='_cfa'})?'<button class="chip" aria-pressed="'+(c==='_cfa')+'" data-act="ntcourse" data-v="_cfa">CFA</button>':'')+(uns?'<button class="chip" aria-pressed="'+(c==='_uns')+'" data-act="ntcourse" data-v="_uns">Unsorted</button>':'')+'</div>';
    var mine=all.filter(function(g){return c==='_uns'?!g.cid:g.cid===c});
    return chips+'<div class="st-stack st-pad"><input type="search" id="nt-q" class="nt-q" placeholder="Search these notes" aria-label="Search notes" autocomplete="off" value="'+esc(state.nQ||'')+'"><div class="st-stack" id="nt-body">'+nBody(mine,state.nQ)+'</div></div>';
  }
  function nMine(){var all=nAll(),c=nCourse(all);return all.filter(function(g){return c==='_uns'?!g.cid:g.cid===c})}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act^="nt"]');if(!b)return;
    var a=b.dataset.act;
    if(a==='ntcourse'){e.preventDefault();state.nCourse=b.dataset.v;state.nQ='';render()}
    else if(a==='ntopen'||a==='ntlink'){e.preventDefault();state.nOpen=b.dataset.k;state.nAnchor=b.dataset.h?{key:b.dataset.k,h:b.dataset.h}:null;render();window.scrollTo(0,0)}
    else if(a==='ntback'){state.nOpen=null;render()}
  });
  document.addEventListener('input',function(e){
    var i=e.target;if(!i||i.id!=='nt-q')return;
    state.nQ=i.value;var bd=document.getElementById('nt-body');if(bd)bd.innerHTML=nBody(nMine(),state.nQ);
  });
  LD.opened.then(function(){LD.onCol('notes',function(){
    if(state.view!=='study'||state.studyView!=='notes')return;
    var a=document.activeElement;if(a&&a.id==='nt-q')return;
    if(typeof scheduleRender==='function')scheduleRender();
  })});

  vStudy=function(){
    var v=state.studyView;if(!VIEWS.some(function(x){return x[0]===v}))v='plan';
    var body={plan:viewPlan,exams:viewExams,cfa:viewCfa,tasks:viewTasks,revise:viewRevise,notes:viewNotes}[v]();
    /* an open note has its own bar */
    return hero()+subNav(VIEWS,v,'studyview')+(v==='notes'&&state.nOpen?'':doubtRow())+body;
  };

  try{var sv=localStorage.getItem('ld_studyview');if(sv&&VIEWS.some(function(x){return x[0]===sv}))state.studyView=sv}catch(e){}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act="studyview"]');if(!b)return;
    state.studyView=b.dataset.v;try{localStorage.setItem('ld_studyview',state.studyView)}catch(x){}
    render();
  });
  document.addEventListener('toggle',function(e){
    var d=e.target;if(d&&d.dataset&&d.dataset.co&&state.nCo&&d.closest('#nt-reader')){state.nCo.open[d.dataset.co]=d.open;if(d.open)nFit()}
    if(d&&d.id==='st-60')state.studyPlanOpen=d.open;if(d&&d.id==='st-done')state.studyDoneOpen=d.open;
  },true);

  function rvFocus(sel){setTimeout(function(){var el=document.querySelector(sel);if(el)el.focus()},30)}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act^="rv"]');if(!b)return;
    var a=b.dataset.act,c=rvCourse(),id=b.dataset.id,q=state.rvQuiz;
    if(a==='rvcourse'){state.rvCourse=b.dataset.v;state.rvQuiz=null;render()}
    else if(a==='rvconf')rvSave(c,function(cur){cur.topics.forEach(function(x){if(x.id===id)x.conf=((+x.conf||0)+1)%4})});
    else if(a==='rvdone')rvSave(c,function(cur){cur.topics.forEach(function(x){if(x.id===id)x.done=!x.done})});
    else if(a==='rvdel')rvDelUndo(c,b.dataset.k,id);
    else if(a==='rvreveal'){state.rvOpen=state.rvOpen||{};state.rvOpen[id]=!state.rvOpen[id];render()}
    else if(a==='rvquiz'){var ids=rvData(c).cases.map(function(x){return x.id});if(ids.length){state.rvQuiz={c:c,q:ids,total:ids.length,show:false};render()}}
    else if(a==='rvshow'&&q){q.show=true;render()}
    else if(a==='rvquit'){state.rvQuiz=null;render()}
    else if((a==='rvgot'||a==='rvagain')&&q){
      var cur=q.q.shift(),cs=rvData(c).cases.filter(function(x){return x.id===cur})[0];
      if(a==='rvagain')q.q.push(cur);
      q.show=false;
      if(cs&&cs.topicId)rvSave(c,function(r){r.topics.forEach(function(x){if(x.id===cs.topicId)x.conf=a==='rvgot'?Math.max(+x.conf||0,2):1})});
      else render();
    }
  });
  document.addEventListener('submit',function(e){
    var f=e.target.closest&&e.target.closest('[data-form^="rv"]');if(!f)return;
    e.preventDefault();var k=f.dataset.form,fd=new FormData(f),v=function(n){return String(fd.get(n)||'').trim()},c=rvCourse();
    if(k==='rvtopic'){var t=v('t');if(!t)return;rvSave(c,function(r){r.topics.push({id:uid(),t:t.slice(0,160),done:false,conf:0})});rvFocus('form[data-form=rvtopic] input[name=t]')}
    else if(k==='rvcase'){var n=v('name');if(!n)return;rvSave(c,function(r){var o={id:uid(),name:n.slice(0,160),point:v('point').slice(0,300)};if(v('topicId'))o.topicId=v('topicId');r.cases.push(o)});rvFocus('form[data-form=rvcase] input[name=name]')}
    else if(k==='rvnote'){var ti=v('title');if(!ti)return;rvSave(c,function(r){r.notes.push({id:uid(),title:ti.slice(0,160),ref:v('ref').slice(0,500)})});rvFocus('form[data-form=rvnote] input[name=title]')}
  });
  /* the semnew handler in extra.js archives courses, assessments, marks and revision data in one write */
})();
