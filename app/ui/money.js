/* ---------- Money section: hero, sub-nav (Overview, Spending, People, Gambling, Manage) ----------
   Composes the existing card builders (vSpendRaw, vPoker, lifeNw, lifeRenew, safeSpend, owedList, staleFriends,
   forecastLine, pokerStats, bankrollSvg ...). No balance, split, settle-up, recurring or poker maths is redone here. */
(function(){
  if(typeof vMoney!=='function'||typeof vPoker!=='function'||typeof vSpendRaw!=='function'||typeof secHero!=='function'||typeof subNav!=='function')return;
  const OLD_POKER=vPoker,OLD_SPEND=vSpendRaw;
  const TABS=[['spend','Overview'],['list','Spending'],['people','People'],['poker','Gambling'],['manage','Manage']];
  const KEYS=TABS.map(t=>t[0]);
  const PAGE=40;

  try{
    const st=document.createElement('style');st.id='money-css';
    st.textContent=
      '.mm-list .li .m{min-width:0;flex:1}'+
      '.mm-list .li .m b,.mm-list .li .m span{display:block;white-space:normal;overflow-wrap:anywhere}'+
      '.mm-day{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:20px 0 0;padding-bottom:6px;border-bottom:1px solid var(--hair2)}'+
      '.mm-day:first-of-type{margin-top:4px}'+
      '.mm-day b{font:600 11px var(--font-body);letter-spacing:.16em;text-transform:uppercase;color:var(--mute)}'+
      '.mm-day span{font-size:13px;color:var(--mute)}'+
      '.mm-quiet{display:flex;justify-content:flex-end;margin-top:var(--s3)}'+
      '.mm-notice{font-size:12px;margin:var(--s3) 0 0;color:var(--faint)}'+
      '.gb-t{padding:10px 0;border-top:1px solid var(--hair)}'+
      '.gb-v{font-size:20px;font-weight:600;margin-top:4px}'+
      '.gb-last{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px}'+
      '.gb-res{font-size:14px}'+
      '#app .card svg{max-width:100%}';
    document.head.appendChild(st);
  }catch(e){}

  /* ---- helpers ---- */
  const mmNow=()=>KEYS.includes(state.mm)?state.mm:'spend';
  const stripHero=h=>h.replace(/class="card hero"/g,'class="card"');
  const listClass=h=>h.replace(/<div class="list">/g,'<div class="list mm-list">');
  /* every section.card inside an HTML string, as ready HTML, in order */
  function cardsOf(html){
    const t=document.createElement('template');t.innerHTML=html;
    return Array.from(t.content.querySelectorAll('section.card')).map(s=>stripHero(s.outerHTML));
  }
  const grid=cards=>'<div class="grid w2">'+listClass(cards.filter(Boolean).join(''))+'</div>';
  const monthName=()=>{const d=parse(todayStr());return d.toLocaleString('en-US',{month:'long'})};

  /* "on pace for ₹y" read from the existing forecast line so the number is the same one shown elsewhere */
  function paceText(cfg,ms){
    try{
      const h=forecastLine(cfg,ms);if(!h)return '';
      const t=document.createElement('div');t.innerHTML=h;
      const m=t.textContent.replace(/\s+/g,' ').match(/On pace for\s*(.*?) by month end/);
      return m?m[1]:'';
    }catch(e){return ''}
  }
  const owedTotals=()=>{
    const all=owedList(true).filter(o=>Math.abs(o.v)>=0.01);
    return {all,get:sum(all.filter(o=>o.v>0),o=>o.v),give:sum(all.filter(o=>o.v<0),o=>-o.v)};
  };

  /* ---- hero ---- */
  function heroHtml(cfg,ms){
    const s=safeSpend(),over=s.leftToday<0,pace=paceText(cfg,ms);
    const chips=[];
    if(over)chips.push({text:s.pool<=0?'Over this month’s limit':'Over today by '+inr(-s.leftToday),tone:'bad'});
    owedList().filter(o=>o.v>0.01).slice(0,2).forEach(o=>chips.push({text:o.p+' owes '+inr(o.v),tone:'acc'}));
    const sub=inr(ms.total)+' of '+inr(cfg.limit)+' spent · '+s.dl+' day'+(s.dl===1?'':'s')+' left'+(pace?' · on pace for '+pace:'');
    return secHero({scene:'arch',eyebrow:'Money · '+monthName(),title:over?'Over the limit':'Safe to spend',
      number:over?inr(-s.leftToday):inr(s.leftToday),unit:over?'over':'today',sub,chips});
  }
  function navHtml(cur){
    const exam=examOn(todayStr())&&cur!=='poker';
    const items=exam?TABS.filter(t=>t[0]!=='poker'):TABS;
    return subNav(items,cur,'mm')+
      (exam?'<p class="mm-notice">Exam mode is on, so Gambling is hidden. Turn it off from the menu to bring it back.</p>':'')+
      '<div class="mm-quiet"><button class="btn sm ghost" data-act="mhidet">'+(state.moneyHide?'Show amounts':'Hide amounts')+'</button></div>';
  }

  /* ---- Overview ---- */
  function overview(cfg,ms,P){
    const s=safeSpend(),left=cfg.limit-ms.total,pct=ms.total/cfg.limit,ot=owedTotals();
    const D=parse(todayStr()),dim=new Date(D.getFullYear(),D.getMonth()+1,0).getDate(),dleft=dim-D.getDate()+1;
    const rows=statRow([
      {label:'Spent',value:inr(ms.total),sub:'my share this month'},
      {label:left>=0?'Left':'Over',value:inr(Math.abs(left)),sub:'of '+inr(cfg.limit),tone:left<0?'bad':pct>.8?'warn':''},
      {label:'Per day',value:inr(left>0?left/dleft:0),sub:left>0?'for '+dleft+' day'+(dleft===1?'':'s'):'over the limit'},
      {label:'Owed to you',value:inr(ot.get),sub:ot.get>0?'across '+ot.all.filter(o=>o.v>0).length+' people':'nobody',tone:ot.get>0?'good':''}
    ]);
    const tone=pct>1?'bad':pct>.8?'warn':'';
    const tick=clamp((D.getDate()/dim)*100,0,100).toFixed(1);
    const month='<section class="card"><h2>Spend against the limit<small>'+esc(monthName())+'</small></h2>'+
      '<div class="pace"><div class="bar thick '+tone+'"><i style="width:'+clamp(pct*100,0,100)+'%"></i></div><b class="tick" title="Where an even pace would be today" style="left:'+tick+'%"></b></div>'+
      '<div class="row sp" style="margin-top:8px;font-size:12px"><span class="muted">'+inr(ms.total)+' of '+inr(cfg.limit)+'</span><span class="muted mono">'+Math.round(pct*100)+'%</span></div>'+
      forecastLine(cfg,ms)+
      (s.up>0?'<p class="muted" style="font-size:12px;margin:10px 0 0">'+inr(s.up)+' is set aside for recurring bills still to post.</p>':'')+
      gbLine()+
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="budgets">Edit limit and budgets</button></div></section>';
    return rows+grid([month,P.by['Add expense'],P.by['Where it goes'],P.by['Last 14 days']]);
  }

  /* ---- Spending ---- */
  function spending(cfg){
    const rq=(state.rq||'').trim().toLowerCase(),anm=id=>(cfg.accounts.find(a=>a.id===id)||{}).name||'';
    const all=state.entries.filter(e=>e.type==='txn'||e.type==='adjust'||e.type==='repay'||e.type==='paid')
      .filter(e=>!rq||[e.note,e.category,e.person,e.payer,anm(e.account),e.amount].join(' ').toLowerCase().includes(rq))
      .sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0));
    const lim=Math.max(PAGE,state.mmShown||PAGE),shown=all.slice(0,lim);
    const dayTotal=d=>sum(state.entries.filter(e=>e.type==='txn'&&e.kind==='expense'&&e.date===d),mineOf);
    const del='<button class="x" data-act="entdel" data-id="';
    const row=e=>{
      if(e.type==='paid')return '<div class="li"><div class="m"><b>You paid '+esc(e.person)+'</b><span>'+esc(anm(e.account)||'No account')+'</span></div><span class="mono">−'+inr2(e.amount)+'</span>'+del+e.id+'" aria-label="Delete">×</button></div>';
      if(e.type==='repay')return '<div class="li"><div class="m"><b>Paid back by '+esc(e.person)+'</b><span>'+esc(anm(e.account)||'No account')+'</span></div><span class="mono" style="color:var(--good)">+'+inr2(e.amount)+'</span>'+del+e.id+'" aria-label="Delete">×</button></div>';
      if(e.type==='adjust')return '<div class="li"><div class="m"><b>Balance check-in</b><span>'+esc(anm(e.account))+'</span></div><span class="mono muted">'+(e.amount>=0?'+':'')+inr2(e.amount)+'</span><button class="btn sm ghost" data-act="entedit" data-id="'+e.id+'">Edit</button>'+del+e.id+'" aria-label="Delete">×</button></div>';
      return '<div class="li"><div class="m"><b>'+esc(e.note||e.category||'Entry')+'</b><span>'+esc(e.category||'')+' · '+esc(e.payer?'Paid by '+e.payer:anm(e.account))+(e.kind==='transfer'&&e.to?' to '+esc(anm(e.to)):'')+(e.split?' · your share '+inr2(e.mine):'')+'</span></div><span class="mono" style="color:'+(e.kind==='income'?'var(--good)':'var(--fg)')+'">'+(e.kind==='income'?'+':e.kind==='transfer'?'':'−')+inr2(e.amount)+'</span><button class="btn sm ghost" data-act="entedit" data-id="'+e.id+'">Edit</button>'+del+e.id+'" aria-label="Delete">×</button></div>';
    };
    let body='',cur=null,buf='';
    const flush=()=>{if(cur!==null){const tot=dayTotal(cur);body+='<div class="mm-day" data-day="'+cur+'" data-total="'+r2(tot)+'"><b>'+esc(dlabel(cur))+'</b><span class="mono">'+(tot>0?inr(tot)+' spent':'')+'</span></div><div class="list mm-list">'+buf+'</div>'}buf=''};
    shown.forEach(e=>{if(e.date!==cur){flush();cur=e.date}buf+=row(e)});flush();
    const more=all.length-shown.length;
    return '<section class="card"><h2>Spending<small>'+all.length+(rq?' found':' entries')+'</small></h2>'+
      '<input type="search" data-change="rq" value="'+esc(state.rq||'')+'" placeholder="Search note, category, person or account" aria-label="Search transactions" style="margin-bottom:6px;width:100%;box-sizing:border-box">'+
      (shown.length?body:emptyState(rq?'Nothing matches that search.':'Your entries will appear here.'))+
      (more>0?'<div class="row" style="margin-top:16px;justify-content:center"><button class="btn" data-act="mmore">Show '+Math.min(PAGE,more)+' more<span class="faint" style="margin-left:8px">'+more+' left</span></button></div>':'')+'</section>';
  }

  /* ---- People ---- */
  function people(cfg,P){
    const SF=staleFriends();
    const nudge=SF.length?'<section class="card"><h2>Time for a nudge<small>'+SF.length+' waiting</small></h2><div class="list mm-list">'+SF.map(o=>
      '<div class="li"><div class="m"><b>No payment from '+esc(o.p)+' in '+o.age+' days</b><span>'+esc(o.p)+' owes you '+inr2(o.v)+'</span></div><button class="btn sm" data-act="settle" data-p="'+esc(o.p)+'">Got paid back</button></div>').join('')+'</div></section>':'';
    return grid([nudge,P.by['People']]);
  }

  /* ---- Poker: drawdown chart (running peak minus running result, from pkSessions) ---- */
  function drawdownCard(ss){
    const head='<section class="card"><h2>Drawdown<small>how far below your best</small></h2>';
    if(!ss.length)return head+emptyState('Log a session to see how far you sit below your peak.')+'</section>';
    let cum=0,peak=0,max=0,mi=0;const dd=[0];
    ss.forEach((e,i)=>{cum+=(+e.cashout||0)-(+e.buyin||0);peak=Math.max(peak,cum);const d=peak-cum;dd.push(d);if(d>max){max=d;mi=i+1}});
    const n=dd.length,W=300,H=120,top=16,bot=100,L=8,R=292;
    const X=i=>n>1?L+i*(R-L)/(n-1):(L+R)/2,Y=v=>top+v/(max||1)*(bot-top);
    const pts=dd.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1));
    const area='M'+X(0).toFixed(1)+','+top+' L'+pts.join(' L')+' L'+X(n-1).toFixed(1)+','+top+' Z';
    let lab='';
    if(max>0){
      const x=X(mi),y=Y(max),right=x>W/2;
      lab='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.4" style="fill:var(--bad)"/>'+
        '<text class="dd-max" data-v="'+r2(max)+'" x="'+(right?x-7:x+7).toFixed(1)+'" y="'+Math.min(y+3,H-4).toFixed(1)+'" text-anchor="'+(right?'end':'start')+'" font-size="9" style="fill:var(--bad)">Biggest drawdown −'+inr(max)+'</text>';
    }
    const now=dd[n-1];
    return head+'<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img" aria-label="Drawdown from peak over sessions">'+
      '<line x1="'+L+'" x2="'+R+'" y1="'+top+'" y2="'+top+'" stroke="var(--line2)"/>'+
      '<text x="'+L+'" y="10" font-size="8" style="fill:var(--faint)">Peak</text>'+
      '<path d="'+area+'" style="fill:var(--warn);opacity:.28"/><polyline fill="none" stroke="var(--warn)" stroke-width="2" stroke-linejoin="round" points="'+pts.join(' ')+'"/>'+lab+'</svg>'+
      '<p class="dd-cap muted" style="font-size:12px;margin:6px 0 0">'+(max>0?'Biggest drawdown '+inr(max)+'. ':'You have never been below your peak. ')+(now>0?'Right now you are '+inr(now)+' below your best.':'You are at your best now.')+'</p></section>';
  }

  /* ---- Gambling: games, bets, per-game cards ---- */
  const sgn=v=>(v>=0?'+':'−')+inr(Math.abs(v));
  const tone=v=>v>0?'var(--good)':v<0?'var(--warn)':'var(--mute)';
  function gbLine(){
    if(examOn(todayStr()))return '';
    const o=gbOverall();if(!o.n)return '';
    return '<div class="row sp" style="margin-top:6px;font-size:12px"><span class="muted">Gambling this month</span><span class="mono" style="color:'+tone(o.month)+'">'+sgn(o.month)+'</span></div>';
  }
  function cumSvg(cum,name){
    if(!cum.length)return '';
    const all=[0].concat(cum),n=all.length,mn=Math.min.apply(null,all),mx=Math.max.apply(null,all),rg=(mx-mn)||1,L=6,R=294,top=8,bot=64;
    const X=i=>n>1?L+i*(R-L)/(n-1):(L+R)/2,Y=v=>bot-(v-mn)/rg*(bot-top);
    const pts=all.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1));
    const end=all[n-1],col=end>=0?'var(--good)':'var(--warn)';
    return '<svg class="gb-cum" viewBox="0 0 300 72" style="width:100%;height:auto;margin-top:10px" role="img" aria-label="Running result for '+esc(name)+'">'+
      '<line x1="'+L+'" x2="'+R+'" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="var(--line2)" stroke-dasharray="3 4"/>'+
      '<path d="M'+X(0).toFixed(1)+','+Y(0).toFixed(1)+' L'+pts.join(' L')+' L'+X(n-1).toFixed(1)+','+Y(0).toFixed(1)+' Z" style="fill:'+col+';opacity:.16"/>'+
      '<polyline fill="none" stroke="'+col+'" stroke-width="2" stroke-linejoin="round" points="'+pts.join(' ')+'"/></svg>';
  }
  const tile=(l,v,sub,col)=>'<div class="gb-t"><div class="lbl">'+l+'</div><div class="mono gb-v"'+(col?' style="color:'+col+'"':'')+'>'+v+'</div>'+(sub?'<div class="muted" style="font-size:12px;margin-top:2px">'+sub+'</div>':'')+'</div>';
  function gameCard(r){
    const g=r.g,last=r.last.length?'<div class="gb-last" aria-label="Last results">'+r.last.map(b=>{const v=b.ret-b.stake;return '<span class="mono gb-res" data-v="'+r2(v)+'" style="color:'+tone(v)+'">'+sgn(v)+'</span>'}).join('')+'</div>':'';
    return '<section class="card gb-game" data-game="'+esc(g.id)+'"><h2>'+esc(g.name)+'<small>'+r.n+' session'+(r.n===1?'':'s')+'</small></h2>'+
      '<div class="fgrid">'+tile('Balance',inr(r.balance),g.since||+g.opening?'from '+inr(+g.opening||0)+(g.since?' on '+esc(dlabel(g.since)):''):'')+
      tile('Net this month',sgn(r.month),'',tone(r.month))+tile('Sessions',String(r.n),r.n?'net '+sgn(r.all)+' all time':'none yet')+
      tile('Win rate',r.rate==null?'–':Math.round(r.rate*100)+'%',r.n?r.wins+' of '+r.n+' won':'')+'</div>'+
      (last?'<div class="lbl" style="margin-top:12px">Last results</div>'+last:'')+
      (r.n?cumSvg(r.cum,g.name):emptyState('Log a result to see the running line.'))+
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="gbedit" data-id="'+esc(g.id)+'">Rename or edit</button><button class="btn sm ghost" data-act="gbremove" data-id="'+esc(g.id)+'">Remove</button></div></section>';
  }
  function logCard(games){
    const cfg=C(),dflt=games.some(g=>g.id===state.gbGame)?state.gbGame:(games[0]||{}).id;
    if(!games.length)return '<section class="card"><h2>Log a result</h2>'+emptyState('Add a game first.')+'</section>';
    return '<section class="card"><h2>Log a result<small>net is returned minus stake</small></h2><form class="stack" data-form="bet">'+
      '<div class="fgrid"><label class="fld"><span>Game</span><select name="game">'+games.map(g=>'<option value="'+esc(g.id)+'"'+(g.id===dflt?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label>'+
      '<label class="fld"><span>Date</span><input type="date" name="date" value="'+esc(todayStr())+'" required></label>'+
      '<label class="fld"><span>Stake (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="stake" required></label>'+
      '<label class="fld"><span>Returned (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="ret" value="0" required></label></div>'+
      '<label class="fld"><span>Note</span><input type="text" name="note" placeholder="Where, who, how it went"></label>'+
      '<label class="fld"><span>Account (optional)</span><select name="account"><option value="">None</option>'+cfg.accounts.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select></label>'+
      '<div class="row"><button class="btn pri" type="submit">Save result</button></div>'+
      '<p class="muted" style="font-size:12px;margin:0">Returned is what came back, 0 if you lost it all. Choose an account only if the money moved through it.</p></form></section>';
  }
  function recentCard(o){
    const cfg=C(),nm=id=>{const g=gbAllGames().find(x=>x.id===id);return g?g.name:id||'Game'},an=id=>(cfg.accounts.find(a=>a.id===id)||{}).name||'';
    const list=o.bets.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.ts-a.ts).slice(0,30);
    return '<section class="card"><h2>Recent<small>'+o.bets.length+' logged</small></h2>'+(list.length?'<div class="list mm-list">'+list.map(b=>{
      const v=b.ret-b.stake;
      return '<div class="li" data-bet="'+esc(b.id)+'"><div class="m"><b>'+esc(nm(b.game))+' · '+esc(dlabel(b.date))+'</b><span>In '+inr(b.stake)+' · out '+inr(b.ret)+(b.note?' · '+esc(b.note):'')+(b.account?' · '+esc(an(b.account)):'')+'</span></div>'+
        '<span class="mono" style="color:'+tone(v)+'">'+sgn(v)+'</span><button class="btn sm ghost" data-act="entedit" data-id="'+esc(b.id)+'">Edit</button><button class="x" data-act="entdel" data-id="'+esc(b.id)+'" aria-label="Delete">×</button></div>';
    }).join('')+'</div>':emptyState('Nothing logged yet.'))+'</section>';
  }
  function overallCard(o){
    const hidden=gbAllGames().filter(g=>g.hidden);
    return '<section class="card gb-all"><h2>Gambling<small>'+o.n+' logged across '+o.rows.length+' game'+(o.rows.length===1?'':'s')+'</small></h2>'+
      statRow([{label:'This month',value:sgn(o.month),sub:'net',tone:o.month<0?'bad':o.month>0?'good':''},{label:'All time',value:sgn(o.all),sub:'net',tone:o.all<0?'bad':o.all>0?'good':''},{label:'Balance',value:inr(o.balance),sub:'across games'}])+
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="gbnew">+ Add game</button></div>'+
      (hidden.length?'<p class="muted" style="font-size:12px;margin:12px 0 4px">Removed games keep their entries.</p><div class="row wrap">'+hidden.map(g=>'<button class="btn sm ghost" data-act="gbrestore" data-id="'+esc(g.id)+'">Bring back '+esc(g.name)+'</button>').join('')+'</div>':'')+'</section>';
  }
  function gambling(){
    const o=gbOverall(),games=o.rows.map(r=>r.g),hasPoker=games.some(g=>g.id==='poker');
    let alerts='',tools='';
    if(hasPoker){
      const ss=pkSessions(),P=secParts(OLD_POKER()),b=P.by;
      alerts=P.order.filter(k=>k.charAt(0)==='#').map(k=>stripHero(b[k])).join('');
      const cards=[b['Plan and calculator'],b['Tables'],b['Other people, no table'],b['Poker analytics'],b['Bankroll curve'],drawdownCard(ss),b['Where the money stands'],b['Progress']].filter(Boolean).map(stripHero).join('');
      tools=fold('gpoker','Poker tools: plan, tables, analytics','<div class="grid w2">'+listClass(cards)+'</div>');
    }
    return (alerts?'<div class="grid w2">'+alerts+'</div>':'')+
      grid([overallCard(o),logCard(games)].concat(o.rows.map(gameCard),[recentCard(o)]))+tools;
  }

  /* ---- Manage ---- */
  function manage(P){
    return grid([freshCard(),P.by['Accounts'],P.by['Category budgets'],P.by['Recurring']].concat(cardsOf(lifeRenew()),cardsOf(lifeNw())));
  }

  /* ---- Set today's balances (start fresh) ---- */
  const monthEnd=d=>{const x=parse(d),n=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();return d.slice(0,7)+'-'+String(n).padStart(2,'0')};
  function freshCard(){
    return '<section class="card"><h2>Start fresh<small>balances and recurring</small></h2><p class="muted" style="font-size:13px;margin:0 0 12px">Type what each account holds today. Entries before that date stop counting, and recurring items you have already counted will not post again this month.</p><div class="row"><button class="btn pri" data-act="sbopen">Set today’s balances</button></div></section>';
  }
  function sbForm(dr){
    const cfg=C(),games=gbGames(),rules=(cfg.recurring||[]).filter(r=>!r.paused);dr=dr||{};
    const v=k=>dr[k]==null?'':esc(dr[k]);
    const num=(n,l)=>'<label class="fld"><span>'+esc(l)+'</span><input type="number" step="0.01" inputmode="decimal" name="'+n+'" value="'+v(n)+'" placeholder="Leave blank to keep"></label>';
    return '<h2>Set today’s balances</h2><p class="muted" style="font-size:13px">Opening balance as of the date below. Leave a box blank to leave it alone. For a credit card, enter the amount you owe.</p>'+
      '<form class="stack" data-form="sbal"><label class="fld"><span>Balances as of</span><input type="date" name="date" value="'+esc(dr.date||todayStr())+'" required></label>'+
      '<div class="lbl">Accounts</div><div class="fgrid">'+cfg.accounts.map(a=>num('a_'+a.id,a.kind==='credit'?a.name+' (owed)':a.name)).join('')+'</div>'+
      (games.length?'<div class="lbl">Games</div><div class="fgrid">'+games.map(g=>num('g_'+g.id,g.name)).join('')+'</div>':'')+
      (rules.length?'<div class="lbl">Recurring</div><div class="chips">'+rules.map(r=>'<label class="chip"><input type="checkbox" name="r_'+esc(r.id)+'"'+(dr['r_'+r.id]?' checked':'')+'>'+esc(r.name)+': already included this month</label>').join('')+'</div>':'')+
      '<div class="row"><button class="btn pri" type="submit">Review changes</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>';
  }
  function sbPlan(fd){
    const cfg=C(),date=String(fd.get('date')||'');if(!validYmd(date))return null;
    const val=k=>{const x=String(fd.get(k)==null?'':fd.get(k)).trim();if(x==='')return null;const n=parseFloat(x);return isFinite(n)?n:null};
    const acc=[],gm=[],rec=[],raw={date};
    cfg.accounts.forEach(a=>{const n=val('a_'+a.id);if(n==null)return;raw['a_'+a.id]=n;acc.push({id:a.id,name:a.name,open:a.kind==='credit'?-Math.abs(n):n,was:accountBal(a)})});
    gbGames().forEach(g=>{const n=val('g_'+g.id);if(n==null)return;raw['g_'+g.id]=n;gm.push({id:g.id,name:g.name,open:n})});
    (cfg.recurring||[]).forEach(r=>{if(fd.get('r_'+r.id)){raw['r_'+r.id]=1;rec.push({id:r.id,name:r.name,until:monthEnd(date)})}});
    return {date,acc,gm,rec,raw};
  }
  function sbReview(pl){
    const li=t=>'<div class="li"><div class="m"><b>'+t[0]+'</b>'+(t[1]?'<span>'+t[1]+'</span>':'')+'</div></div>';
    const rows=[];
    if(pl.acc.length||pl.gm.length)rows.push(['Balances count from '+esc(dlabel(pl.date)),'Entries dated before it stop counting in balances.']);
    pl.acc.forEach(a=>rows.push([esc(a.name)+': '+inr2(Math.abs(a.open))+(a.open<0?' owed':''),a.was.any?'was '+inr2(a.was.b):'no balance set before']));
    pl.gm.forEach(g=>rows.push([esc(g.name)+' game: opening '+inr2(g.open),'counts results from '+esc(dlabel(pl.date))]));
    pl.rec.forEach(r=>rows.push([esc(r.name)+': will not post again until next month','skips postings up to '+esc(dlabel(r.until))]));
    return '<h2>Confirm these changes</h2>'+(rows.length?'<div class="list">'+rows.map(li).join('')+'</div>':'<p class="muted">Nothing to change.</p>')+
      '<div class="row" style="margin-top:12px"><button class="btn pri" data-act="sbconfirm"'+(rows.length?'':' disabled')+'>Confirm</button><button class="btn" data-act="sbback">Back</button></div>';
  }
  function sbApply(pl){
    const cfg=C(),patch={};
    if(pl.acc.length){patch.accounts=cfg.accounts.map(a=>{const x=pl.acc.find(y=>y.id===a.id);return x?{...a,opening:x.open}:a});patch.balanceFrom=pl.date}
    if(pl.gm.length){patch.games=gbAllGames().map(g=>{const x=pl.gm.find(y=>y.id===g.id);return x?{...g,opening:x.open,since:pl.date}:g})}
    if(pl.rec.length){patch.recurring=(cfg.recurring||[]).map(r=>{const x=pl.rec.find(y=>y.id===r.id);return x?{...r,skipUntil:x.until}:r})}
    if(Object.keys(patch).length)saveCfg(patch);
  }
  function gameSheet(g){
    sheet('<h2>'+(g?'Edit game':'Add a game')+'</h2><form class="stack" data-form="gbgame" data-id="'+esc(g?g.id:'')+'">'+
      '<label class="fld"><span>Name</span><input type="text" name="name" value="'+esc(g?g.name:'')+'" required maxlength="40" placeholder="Cricket bets"></label>'+
      '<div class="fgrid"><label class="fld"><span>Opening balance (₹)</span><input type="number" step="0.01" inputmode="decimal" name="opening" value="'+(g?(+g.opening||0):'')+'" placeholder="0"></label>'+
      '<label class="fld"><span>As of</span><input type="date" name="since" value="'+esc(g&&g.since?g.since:todayStr())+'"></label></div>'+
      '<p class="muted" style="font-size:12px;margin:0">The balance is the opening figure plus results from that date. Removing a game only hides it; its entries stay.</p>'+
      '<div class="row"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }
  function betSheet(e){
    const cfg=C(),games=gbAllGames().filter(g=>!g.hidden||g.id===e.game);
    sheet('<h2>Edit result</h2><form class="stack" data-form="edit" data-id="'+esc(e.id)+'"><div class="fgrid">'+
      '<label class="fld"><span>Game</span><select name="game">'+games.map(g=>'<option value="'+esc(g.id)+'"'+(g.id===e.game?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label>'+
      '<label class="fld"><span>Date</span><input type="date" name="date" value="'+esc(e.date)+'" required></label>'+
      '<label class="fld"><span>Stake (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="stake" value="'+(+e.stake||0)+'" required></label>'+
      '<label class="fld"><span>Returned (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="ret" value="'+(+e.ret||0)+'" required></label></div>'+
      '<label class="fld"><span>Note</span><input type="text" name="note" value="'+esc(e.note||'')+'"></label>'+
      '<label class="fld"><span>Account (optional)</span><select name="account"><option value="">None</option>'+cfg.accounts.map(a=>'<option value="'+esc(a.id)+'"'+(e.account===a.id?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'+
      '<div class="row"><button class="btn pri" type="submit">Save changes</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }
  /* bets edit through the shared entry editor; other types keep their own sheets */
  const OLD_EO=editOther,OLD_EOS=editOtherSave;
  editOther=function(e){if(e&&e.type==='bet')return betSheet(e);return OLD_EO(e)};
  editOtherSave=function(e,fd){
    if(e&&e.type==='bet'){
      const st=parseFloat(fd.get('stake')),rt=parseFloat(fd.get('ret')),date=String(fd.get('date')||'');
      if(!(st>=0)||!(rt>=0)||!validYmd(date))return;
      updateEntry(e.id,{game:String(fd.get('game')||e.game),stake:st,ret:rt,note:String(fd.get('note')||'').slice(0,160),account:String(fd.get('account')||''),date});
      toast('Updated');return;
    }
    return OLD_EOS(e,fd);
  };

  function build(){
    const cfg=C(),ms=monthSpend(todayStr().slice(0,7)),cur=mmNow();
    let body;
    if(cur==='poker')body=gambling();
    else if(cur==='list')body=grid([spending(cfg)]);
    else{
      const P=secParts(OLD_SPEND());
      body=cur==='people'?people(cfg,P):cur==='manage'?manage(P):overview(cfg,ms,P);
    }
    return heroHtml(cfg,ms)+navHtml(cur)+body;
  }
  vMoney=function(){return build()};

  /* "Show more" in Spending; everything else is handled by the existing click delegation */
  document.addEventListener('click',function(ev){
    const t=ev.target.closest&&ev.target.closest('[data-act="mmore"]');
    if(!t)return;
    state.mmShown=(state.mmShown||PAGE)+PAGE;render();
  });
  /* leaving the Spending tab or searching starts the list from the first page again */
  document.addEventListener('click',function(ev){
    const t=ev.target.closest&&ev.target.closest('[data-act="mm"]');
    if(t)state.mmShown=PAGE;
  },true);
  /* Gambling and Start fresh actions */
  document.addEventListener('click',function(ev){
    const t=ev.target.closest&&ev.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,id=t.dataset.id;
    if(a==='gbnew')gameSheet(null);
    else if(a==='gbedit'){const g=gbAllGames().find(x=>x.id===id);if(g)gameSheet(g)}
    else if(a==='gbremove'){
      const g=gbAllGames().find(x=>x.id===id);if(!g)return;
      gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:true}:x));
      toast(g.name+' removed. Its entries are kept.',{undo:function(){gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:false}:x))}});
    }
    else if(a==='gbrestore')gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:false}:x));
    else if(a==='sbopen'){state.sbDraft=null;sheet(sbForm())}
    else if(a==='sbback'){sheet(sbForm((state.sbDraft||{}).raw))}
    else if(a==='sbconfirm'){const pl=state.sbDraft;if(!pl)return;sbApply(pl);state.sbDraft=null;closeSheet();toast('Balances set',{noUndo:true});render()}
  });
  document.addEventListener('submit',function(ev){
    const f=ev.target.closest&&ev.target.closest('[data-form]');if(!f)return;const k=f.dataset.form;
    if(k!=='bet'&&k!=='gbgame'&&k!=='sbal')return;
    ev.preventDefault();const fd=new FormData(f);
    if(k==='bet'){
      const st=parseFloat(fd.get('stake')),rt=parseFloat(fd.get('ret')),date=String(fd.get('date')||''),game=String(fd.get('game')||'');
      if(!(st>=0)||!(rt>=0)||!validYmd(date)||!gbGames().some(g=>g.id===game))return;
      const acc=String(fd.get('account')||'');
      addEntry({type:'bet',date,game,stake:st,ret:rt,note:String(fd.get('note')||'').trim().slice(0,160),...(acc?{account:acc}:{})});
      state.gbGame=game;f.reset();toast('Saved'+(game==='poker'&&typeof pkMsg==='function'?pkMsg():''));render();
    }else if(k==='gbgame'){
      const name=String(fd.get('name')||'').trim().slice(0,40),id=f.dataset.id;if(!name)return;
      const op=parseFloat(fd.get('opening')),since=String(fd.get('since')||'');
      if(id){gbSaveGames(gbAllGames().map(g=>g.id===id?{...g,name,opening:isFinite(op)?op:0,since:validYmd(since)?since:''}:g))}
      else gbAddGame(name,op,since);
      closeSheet();toast(id?'Saved':name+' added',{noUndo:true});render();
    }else{
      const pl=sbPlan(fd);if(!pl)return;state.sbDraft=pl;sheet(sbReview(pl));
    }
  });
})();
