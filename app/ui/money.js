/* ---------- Money section: hero, sub-nav (Overview, Spending, People, Gambling, Trading, Manage) ----------
   Composes the existing card builders (vSpendRaw, vPoker, lifeNw, lifeRenew, safeSpend, owedList, staleFriends,
   forecastLine, pokerStats, bankrollSvg ...). No balance, split, settle-up, recurring or poker maths is redone here. */
(function(){
  if(typeof vMoney!=='function'||typeof vPoker!=='function'||typeof vSpendRaw!=='function'||typeof secHero!=='function'||typeof subNav!=='function')return;
  const OLD_POKER=vPoker,OLD_SPEND=vSpendRaw;
  const TABS=[['spend','Overview'],['list','Spending'],['people','People'],['poker','Gambling'],['trading','Trading'],['manage','Manage']];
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
      '.gb-head{display:grid;gap:var(--s3);margin-bottom:var(--s3)}'+
      '.gb-log{width:100%}'+
      '.gb-head .lbl{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.25}'+
      '.gb-h{margin:var(--s5) 0 var(--s2)}'+
      '.gb-th{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:var(--s2)}'+
      '.gb-th h2{margin:0;flex:1;min-width:0}'+
      '.gb-chip{font-size:11px;vertical-align:middle;margin-left:6px;font-family:var(--font-body)}'+
      '.gb-tot{font-size:16px;font-weight:600;text-align:right;white-space:nowrap}'+
      '.gb-btns{margin-top:var(--s3);gap:var(--s2);flex-wrap:wrap}'+
      '.gb-foot{margin-top:var(--s5);display:flex;justify-content:center}'+
      '.gb-gl{cursor:pointer}'+
      '.gb-nets{display:flex;flex-direction:column;align-items:flex-end;min-width:76px}'+
      '.gb-nets small{font-size:11px;color:var(--mute)}'+
      '.gb-p{flex-wrap:wrap}'+
      '.gb-pb{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;gap:8px;background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:left;cursor:pointer;justify-content:space-between}'+
      '.gb-pb .m{flex:1;min-width:0}.gb-pb .m b,.gb-pb .m span{display:block}'+
      '.gb-chev{font-size:20px;color:var(--mute);line-height:1;transition:transform .15s}'+
      '.gb-pb[aria-expanded=true] .gb-chev{transform:rotate(90deg)}'+
      '.gb-bd-wrap{flex:1 1 100%;margin:0 0 4px;padding:var(--s2) var(--s3);background:var(--hair);border-radius:var(--r1,8px);display:grid;gap:6px}'+
      '.gb-bd-wrap[hidden]{display:none}'+
      '.gb-sub{font-size:12px}'+
      '.gb-bl{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:baseline;font-size:13px}'+
      '.gb-bd{font-size:12px;color:var(--mute)}'+
      '.gb-bm{min-width:0;overflow-wrap:anywhere}.gb-bm b{font-weight:600}.gb-bm .muted{display:block;font-size:12px}'+
      '.gb-ca{white-space:nowrap;text-align:right}'+
      '.gb-btot{border-top:1px solid var(--line2);padding-top:6px;font-weight:600}'+
      '.gb-ln{display:grid;grid-template-columns:1fr 1fr;gap:var(--s2);padding:var(--s2) 0;border-top:1px solid var(--hair)}'+
      '.gb-ln input[name=ln_p]{grid-column:1/-1}'+
      '.gb-plan .card{box-shadow:none;background:transparent;border:0;padding:0;margin-top:var(--s4)}'+
      '.gb-plan .card.hero{background:transparent}'+
      '.gb-recent .li[data-bet],.gb-loose .li,.gb-tab .li{cursor:default}'+
      '.gb-recent .li[data-bet]{cursor:pointer}'+
      '@media(min-width:560px){.gb-head{grid-template-columns:1fr auto;align-items:center}.gb-log{width:auto}}'+
      '.mm-gchip{min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:14px;cursor:pointer}'+
      '.mm-gchip.acc{border-color:var(--accent)}'+
      '#spgroups{margin:-4px 0 0}#spgroups .mm-gl{display:flex;flex-wrap:wrap;gap:8px}'+
      '#spgroups .mm-gname{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center}'+
      '.mm-me .mm-mr{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:10px 0;border-top:1px solid var(--hair)}'+
      '.mm-me .mm-mr:first-of-type{border-top:0}.mm-me .mm-mr>span:first-child{color:var(--mute);font-size:13px}'+
      '.mm-me .mm-mr b{font-weight:600;text-align:right}'+
      '.mm-cap .row{margin-top:var(--s3)}'+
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


  /* ---- monthly poker cap: sum of buy-ins minus cash-outs for the month, never below 0 ---- */
  const capVal=()=>{const c=+(C().pokerCap);return c>0?c:null};
  function pkMonthNet(){
    const ym=todayStr().slice(0,7),ss=pkSessions().filter(e=>e.date.slice(0,7)===ym);
    return Math.max(0,r2(sum(ss,e=>(+e.buyin||0)-(+e.cashout||0))));
  }
  function pkMonth(){const cap=capVal(),net=pkMonthNet();return {net,cap,pct:cap?Math.round(net/cap*100):null}}
  window.MONEY_POKER={cap:capVal,month:pkMonth};
  function capCard(){
    const m=pkMonth();
    if(!m.cap)return '<section class="card mm-cap"><h2>Monthly poker cap</h2><p class="muted" style="font-size:13px;margin:0">Not set. A cap shows how much poker has cost you this month.</p><div class="row"><button class="btn sm ghost" data-act="pkcapset">Set a monthly cap</button></div></section>';
    const tone=m.net>m.cap?'bad':m.pct>=80?'warn':'';
    return '<section class="card mm-cap" data-state="'+(tone||'ok')+'"><h2>Monthly poker cap<small>'+m.pct+'%</small></h2>'+
      '<div class="lbl" style="margin-bottom:6px">Poker this month '+inr(m.net)+' of '+inr(m.cap)+'</div>'+
      '<div class="bar thick '+tone+'"><i style="width:'+clamp(m.net/m.cap*100,0,100)+'%"></i></div>'+
      '<p class="muted" style="font-size:12px;margin:8px 0 0">'+(m.net>m.cap?'Over your cap by '+inr(m.net-m.cap)+'. ':'')+'Buy-ins minus cash-outs this month, never below zero.</p>'+
      '<div class="row"><button class="btn sm ghost" data-act="pkcapset">Change cap</button></div></section>';
  }
  function capSheet(){
    const c=capVal();
    sheet('<h2>Monthly poker cap</h2><p class="muted" style="font-size:13px">The most you are happy to lose at poker in a month. It counts buy-ins minus cash-outs, never below zero.</p>'+
      '<form class="stack" data-form="pkcap"><label class="fld"><span>Cap per month (₹)</span><input type="number" step="1" min="1" inputmode="numeric" name="cap" value="'+(c||'')+'" required></label>'+
      '<div class="row"><button class="btn pri" type="submit">Save</button>'+(c?'<button class="btn" type="button" data-act="pkcapclear">Remove cap</button>':'')+'<button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }
  function capSave(v,msg){
    const prev=+(C().pokerCap)||0;
    saveCfg({pokerCap:v});closeSheet();
    toast(msg,{undo:function(){saveCfg({pokerCap:prev})}});render();
  }

  /* ---- saved dinner groups (cfg.splitGroups) used by the split sheet ---- */
  const groups=()=>(Array.isArray(C().splitGroups)?C().splitGroups:[]).filter(g=>g&&g.id&&g.name&&Array.isArray(g.people));
  const sameSet=(a,b)=>a.length===b.length&&a.every(x=>b.some(y=>y.toLowerCase()===x.toLowerCase()));
  function sgNames(f){
    const out=[];f.querySelectorAll('.sprow:not(.you) [name=pn]').forEach(i=>splitNames(i.value).forEach(n=>{if(!out.some(o=>o.toLowerCase()===n.toLowerCase()))out.push(n)}));
    return out;
  }
  function sgRefresh(f){
    const g=f.querySelector('#spgroups');if(!g)return;
    const mode=f.querySelector('input[name=mode]:checked'),on=mode&&mode.value!=='none',gs=groups(),names=on?sgNames(f):[];
    const canSave=names.length>0&&!gs.some(x=>sameSet(x.people,names)),naming=g.dataset.naming==='1'&&canSave;
    const sig=JSON.stringify([on,gs,canSave,naming,naming?0:names.length]);
    g.hidden=!on||(!gs.length&&!canSave);
    if(g.dataset.sig===sig)return;
    if(naming&&g.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
    g.dataset.sig=sig;
    let h='';
    if(gs.length)h+='<div class="lbl">Saved groups</div><div class="mm-gl">'+gs.map(x=>'<button type="button" class="mm-gchip" data-act="sgapply" data-id="'+esc(x.id)+'">'+esc(x.name)+'<span class="faint" style="margin-left:6px;font-size:12px">'+x.people.length+'</span></button>').join('')+'</div>';
    if(canSave&&!naming)h+='<div><button type="button" class="btn sm ghost" data-act="sgsave">Save these people as a group</button></div>';
    if(naming)h+='<div class="mm-gname"><input type="text" name="sgname" maxlength="30" placeholder="Group name" aria-label="Group name" autocomplete="off"><button type="button" class="btn sm pri" data-act="sgsavego">Save</button><button type="button" class="btn sm ghost" data-act="sgcancel">Cancel</button></div>';
    g.innerHTML=h;
    if(naming){const i=g.querySelector('[name=sgname]');if(i&&!g.dataset.focused){g.dataset.focused='1';setTimeout(function(){try{i.focus()}catch(e){}},30)}}
  }
  function sgFill(f,people){
    const eq=f.querySelector('input[name=mode][value=equal]');if(eq)eq.checked=true;
    const rows=f.querySelector('#sprows');if(!rows)return;
    rows.innerHTML=people.map(function(){return spRow()}).join('');
    rows.querySelectorAll('[name=pn]').forEach(function(i,k){i.value=people[k]});
    if(f.elements.incl)f.elements.incl.checked=true;
    f.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const OLD_EXP=expSheet;
  expSheet=function(){
    OLD_EXP.apply(this,arguments);
    try{
      const f=document.getElementById('exp2'),box=f&&f.querySelector('#spbox');if(!box)return;
      const g=document.createElement('div');g.id='spgroups';g.className='stack';g.style.gap='8px';g.hidden=true;
      box.parentNode.insertBefore(g,box);
      const r=function(){sgRefresh(f)};
      f.addEventListener('input',r);f.addEventListener('change',r);r();
    }catch(e){}
  };
  function groupsCard(){
    const gs=groups();
    return '<section class="card" id="mm-groups"><h2>Dinner groups<small>'+(gs.length?gs.length+' saved':'for splitting bills')+'</small></h2>'+
      (gs.length?'<div class="list mm-list">'+gs.map(x=>'<div class="li" data-group="'+esc(x.id)+'"><div class="m"><b>'+esc(x.name)+'</b><span>'+esc(x.people.join(', '))+'</span></div><button class="btn sm ghost" data-act="sgren" data-id="'+esc(x.id)+'">Rename</button><button class="x" data-act="sgdel" data-id="'+esc(x.id)+'" aria-label="Delete group">×</button></div>').join('')+'</div>'
        :'<p class="muted" style="font-size:13px;margin:0">No groups yet. When you split a bill with names, tap Save these people as a group.</p>')+'</section>';
  }
  function sgPut(next,msg){
    const prev=groups();
    saveCfg({splitGroups:next});
    toast(msg,{undo:function(){saveCfg({splitGroups:prev})}});render();
  }

  /* ---- month-end card: last 3 days of a month and first 5 days of the next ---- */
  function monthEndCard(){
    const D=parse(todayStr()),day=D.getDate(),dim=new Date(D.getFullYear(),D.getMonth()+1,0).getDate();
    let y=D.getFullYear(),m=D.getMonth();
    if(day>dim-3){}else if(day<=5){m--;if(m<0){m=11;y--}}else return '';
    const ym=y+'-'+String(m+1).padStart(2,'0'),pm=new Date(y,m-1,1),pym=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
    const nm=d=>d.toLocaleString('en-US',{month:'long'}),name=nm(new Date(y,m,1));
    const inc=sum(state.entries.filter(e=>e.type==='txn'&&e.kind==='income'&&e.date.slice(0,7)===ym),e=>+e.amount||0);
    const ms=monthSpend(ym),prev=monthSpend(pym).total;
    const cats=Object.keys(ms.by).map(k=>[k,ms.by[k]]).filter(x=>x[1]>0.005).sort((a,b)=>b[1]-a[1]).slice(0,3);
    const ot=owedTotals();
    const bets=gbBets().filter(b=>b.game==='poker'&&b.date.slice(0,7)===ym),pnet=sum(bets,b=>b.ret-b.stake);
    const row=(l,v,extra)=>'<div class="mm-mr"'+(extra||'')+'><span>'+l+'</span><b class="mono">'+v+'</b></div>';
    const rows=[];
    if(inc>0)rows.push(row('Income',inr(inc),' data-k="income"'));
    if(ms.total>0)rows.push(row('Spent',inr(ms.total),' data-k="spend"'));
    if(cats.length)rows.push('<div class="mm-mr" data-k="cats"><span>Top categories</span><b>'+cats.map(c=>esc(c[0])+' <span class="mono">'+inr(c[1])+'</span>').join('<br>')+'</b></div>');
    if(ot.get>0.005)rows.push(row('Still owed to you',inr(ot.get),' data-k="owedto"'));
    if(ot.give>0.005)rows.push(row('You still owe',inr(ot.give),' data-k="owedby"'));
    if(bets.length)rows.push(row('Poker net',sgnM(pnet),' data-k="poker"'));
    if(ms.total>0&&prev>0){const d=ms.total-prev;
      rows.push(row('Compared with '+nm(pm),Math.abs(d)<0.5?'About the same':inr(Math.abs(d))+(d>0?' more':' less')+' spent',' data-k="change"'));}
    if(!rows.length)return '';
    return '<section class="card mm-me" id="mm-monthend"><h2>'+esc(name)+' in one look<small>'+(ym===todayStr().slice(0,7)?'so far':'last month')+'</small></h2>'+rows.join('')+'</section>';
  }
  const sgnM=v=>(v>=0?'+':'−')+inr(Math.abs(v));

  /* ---- hero ---- */
  function heroHtml(cfg,ms){
    const s=safeSpend(),over=s.leftToday<0,pace=paceText(cfg,ms);
    const chips=[];
    if(over)chips.push({text:s.pool<=0?'Over this month’s limit':'Over today by '+inr(-s.leftToday),tone:'bad'});
    owedList().filter(o=>o.v>0.01).slice(0,2).forEach(o=>chips.push({text:o.p+' owes '+inr(o.v),tone:'acc'}));
    const sub='My share '+inr(ms.total)+' of '+inr(cfg.limit)+' spent · '+s.dl+' day'+(s.dl===1?'':'s')+' left';
    const h=secHero({scene:'arch',eyebrow:'Money · '+monthName(),title:over?'Over the limit':'Safe to spend',
      number:over?inr(-s.leftToday):inr(s.leftToday),unit:over?'over':'today',sub,chips});
    return +cfg.limit>0?h.replace(/<div class="sec-hero__num mono">[\s\S]*?<\/div>/,function(){return safeRing(cfg,ms,s)}):h;
  }
  /* safe-to-spend ring: fills with what is left of this month's limit and empties as you spend */
  function safeRing(cfg,ms,s){
    try{
      if(!document.getElementById('r2-money')){const st=document.createElement('style');st.id='r2-money';
        st.textContent='.mm-ring{position:relative;width:148px;height:148px;margin:var(--s2) 0}.mm-ring svg{width:100%;height:100%;transform:rotate(-90deg);display:block}'+
          '.mm-ring circle{fill:none;stroke-width:9;stroke-linecap:round}.mm-ring .tr{stroke:var(--hair2)}.mm-ring .fg{stroke:var(--accent);transition:stroke-dashoffset .5s var(--ease)}.mm-ring.bad .fg{stroke:var(--oxblood)}'+
          '.mm-ring__in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 22px;gap:2px}'+
          '.mm-ring__n{font:500 28px/1 var(--font-display);font-variant-numeric:tabular-nums lining-nums}.mm-ring__s{font:500 var(--t-sm)/1.2 var(--font-body);color:var(--mute)}'+
          '@media (prefers-reduced-motion:reduce){.mm-ring .fg{transition:none}}';
        document.head.appendChild(st);}
    }catch(e){}
    const over=s.leftToday<0,lim=+cfg.limit,frac=clamp(1-ms.total/lim,0,1),R=62,C2=2*Math.PI*R;
    const word=s.pool<=0?'over this month’s limit':over?'over today':'safe today';
    const amt=inr(Math.abs(s.leftToday));
    return '<div class="mm-ring'+(over?' bad':'')+'" role="img" aria-label="'+esc(amt+' '+word+'; '+Math.round(frac*100)+' percent of this month’s limit left')+'">'+
      '<svg viewBox="0 0 148 148" aria-hidden="true"><circle class="tr" cx="74" cy="74" r="'+R+'"/><circle class="fg" cx="74" cy="74" r="'+R+'" stroke-dasharray="'+C2.toFixed(2)+'" stroke-dashoffset="'+(C2*(1-frac)).toFixed(2)+'"/></svg>'+
      '<div class="mm-ring__in" aria-hidden="true"><span class="mm-ring__n mono">'+amt+'</span><span class="mm-ring__s">'+word+'</span></div></div>';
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
    const rows=ot.get>0?statRow([{label:'Owed to you',value:inr(ot.get),sub:'across '+ot.all.filter(o=>o.v>0).length+' people',tone:'good'}]):'';
    const tone=pct>1?'bad':pct>.8?'warn':'';
    const tick=clamp((D.getDate()/dim)*100,0,100).toFixed(1);
    const month='<section class="card"><h2>Spend against the limit<small>'+esc(monthName())+'</small></h2>'+
      '<div class="pace"><div class="bar thick '+tone+'"><i style="width:'+clamp(pct*100,0,100)+'%"></i></div><b class="tick" title="Where an even pace would be today" style="left:'+tick+'%"></b></div>'+
      '<div class="row sp" style="margin-top:8px;font-size:12px"><span class="muted">Even-pace marker shows today</span><span class="muted mono">'+Math.round(pct*100)+'%</span></div>'+
      forecastLine(cfg,ms)+
      (s.up>0?'<p class="muted" style="font-size:12px;margin:10px 0 0">'+inr(s.up)+' is set aside for recurring bills still to post.</p>':'')+
      gbLine()+
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="budgets">Edit limit and budgets</button></div></section>';
    return rows+grid([monthEndCard(),month,P.by['Add expense'],P.by['Where it goes'],P.by['Last 14 days']]);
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
  const mny=v=>Math.abs(v-Math.round(v))<.005?inr(v):inr2(v);

  /* ---- one model: People balances (owe, debt, repay, paid), optionally tagged with a table and a game. Tables only group people. ---- */
  const GBP={owe:1,debt:-1,repay:-1,paid:1};
  const gbTables=()=>PKT();
  const gameName=id=>{const g=gbAllGames().find(x=>x.id===id);return g?g.name:(id||'')};
  function gbRows(){
    const tid=new Set(gbTables().map(t=>t.id)),m={};
    state.entries.forEach(e=>{
      const sg=GBP[e.type];if(!sg||!(e.table||e.game))return;
      const ns=splitNames(e.person);if(!ns.length)return;
      const tot=+e.amount||0,each=r2(tot/ns.length),g=e.table&&tid.has(e.table)?e.table:'';
      ns.forEach((n,i)=>{
        const k=g+'|'+n.toLowerCase(),o=m[k]||(m[k]={p:n,t:g,v:0,game:'',c:[]});
        const sh=sg*(i===0?r2(tot-each*(ns.length-1)):each);
        o.v=r2(o.v+sh);
        o.c.push({id:e.id,date:e.date||'',ts:+e.ts||0,game:e.game||'',table:e.table||'',note:e.note||'',type:e.type,amt:sh});
        if(!o.game&&e.game)o.game=e.game;
      });
    });
    return m;
  }
  function gbModel(){
    const m=gbRows(),rows=Object.keys(m).map(k=>m[k]);let collect=0,pay=0;
    const add=v=>{if(v>0.004)collect+=v;else if(v<-0.004)pay-=v};
    const tables=gbTables().map(t=>{
      const seen=new Set(),list=[];
      (t.players||[]).forEach(n=>{const k=String(n).trim().toLowerCase();if(!k||seen.has(k))return;seen.add(k);const o=m[t.id+'|'+k];list.push({p:o?o.p:n,t:t.id,v:o?o.v:0,game:t.game||'',c:o?o.c:[]})});
      rows.filter(o=>o.t===t.id&&!seen.has(o.p.toLowerCase())).forEach(o=>list.push({...o,game:t.game||o.game}));
      const legacy=pkTabBal(t.id);
      list.forEach(o=>add(o.v));add(legacy);
      list.sort((a,b)=>(Math.abs(b.v)>=.005)-(Math.abs(a.v)>=.005)||b.v-a.v);
      return {t,rows:list,legacy,total:r2(sum(list,o=>o.v)+legacy)};
    });
    const loose=rows.filter(o=>!o.t&&Math.abs(o.v)>=.005).sort((a,b)=>b.v-a.v);
    loose.forEach(o=>add(o.v));
    return {tables,loose,collect:r2(collect),pay:r2(pay)};
  }
  const words=v=>Math.abs(v)<.005?'<span style="color:var(--mute)">settled</span>':v>0?'<span style="color:var(--good)">owes you '+mny(v)+'</span>':'<span style="color:var(--warn)">you owe '+mny(-v)+'</span>';
  const totalWords=v=>Math.abs(v)<.005?'<span style="color:var(--mute)">All settled</span>':v>0?'<span style="color:var(--good)">You get '+mny(v)+'</span>':'<span style="color:var(--warn)">You pay '+mny(-v)+'</span>';
  const gbKey=o=>(o.t||'')+'|'+String(o.p).toLowerCase();
  const gbOpen=()=>state.gbOpen||(state.gbOpen={});
  const shortDate=d=>{const x=dlabel(d).split(' ');return x.length>2?x.slice(1).join(' '):x.join(' ')};
  const cAmt=v=>'<span class="mono gb-ca" style="color:'+(v>0?'var(--good)':'var(--warn)')+'">'+(v>0?'+':'−')+mny(Math.abs(v))+'</span>';
  function breakdown(o){
    const cs=(o.c||[]).slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.ts-a.ts);
    const by={},order=[];
    cs.forEach(c=>{const n=gameName(c.game)||'Other';if(!(n in by)){by[n]=0;order.push(n)}by[n]=r2(by[n]+c.amt)});
    const sub=order.length>1?'<div class="gb-sub muted">'+order.map(n=>esc(n)+' <span class="mono" style="color:'+tone(by[n])+'">'+(by[n]<0?'−':'+')+mny(Math.abs(by[n]))+'</span>').join(' · ')+'</div>':'';
    const lines=cs.map(c=>{
      const settled=c.type==='repay'||c.type==='paid',gn=gameName(c.game),note=c.note.length>60?c.note.slice(0,59)+'…':c.note;
      const ttl=(settled?'Settled':esc(gn||'Other'))+(settled&&gn?' · '+esc(gn):'');
      return '<div class="gb-bl" data-eid="'+esc(c.id||'')+'"><span class="mono gb-bd">'+esc(shortDate(c.date))+'</span><span class="gb-bm"><b>'+ttl+'</b>'+(note?'<span class="muted">'+esc(note)+'</span>':'')+'</span>'+cAmt(c.amt)+'</div>';
    }).join('');
    const tot=r2(cs.reduce((a,c)=>a+c.amt,0));
    return sub+lines+'<div class="gb-bl gb-btot"><span class="mono gb-bd"></span><span class="gb-bm"><b>Total</b></span><span class="mono gb-ca" style="color:'+tone(tot)+'">'+(tot<0?'−':tot>0?'+':'')+mny(Math.abs(tot))+'</span></div>';
  }
  function personRow(o){
    const zero=Math.abs(o.v)<.005,has=(o.c||[]).length>0,k=gbKey(o),open=has&&!!gbOpen()[k];
    const head=has?'<button type="button" class="gb-pb" data-act="gbexp" data-k="'+esc(k)+'" aria-expanded="'+open+'" aria-label="Show how '+esc(o.p)+'\'s balance was built"><span class="m"><b>'+esc(o.p)+'</b><span>'+words(o.v)+'</span></span><span class="gb-chev" aria-hidden="true">›</span></button>':'<div class="m"><b>'+esc(o.p)+'</b><span>'+words(o.v)+'</span></div>';
    return '<div class="li gb-p" data-p="'+esc(o.p)+'">'+head+
      (zero?'':'<button class="btn sm" data-act="gset" data-p="'+esc(o.p)+'" data-t="'+esc(o.t)+'" data-g="'+esc(o.game||'')+'" aria-label="Settle with '+esc(o.p)+'">Settle</button>')+
      (has?'<div class="gb-bd-wrap"'+(open?'':' hidden')+'>'+breakdown(o)+'</div>':'')+'</div>';
  }
  function tableCard(x){
    const t=x.t;
    return '<section class="card gb-tab" data-table="'+esc(t.id)+'"><div class="gb-th"><h2>'+esc(t.name)+(t.game?' <span class="pill gb-chip">'+esc(gameName(t.game))+'</span>':'')+'</h2><div class="mono gb-tot">'+totalWords(x.total)+'</div></div>'+
      (x.rows.length||Math.abs(x.legacy)>=.005?'<div class="list mm-list">'+x.rows.map(personRow).join('')+
        (Math.abs(x.legacy)>=.005?'<div class="li"><div class="m"><b>Earlier balance</b><span>'+words(x.legacy)+'</span></div></div>':'')+'</div>':'<p class="muted" style="font-size:13px;margin:8px 0 0">No players yet. Use Edit table to add them.</p>')+
      '<div class="row gb-btns"><button class="btn sm" data-act="gtlog" data-t="'+esc(t.id)+'">Add result</button><button class="btn sm ghost" data-act="gtedit" data-t="'+esc(t.id)+'">Edit table</button></div></section>';
  }
  function looseCard(list){
    if(!list.length)return '';
    return '<section class="card gb-loose"><h2>Not at a table</h2><div class="list mm-list">'+list.map(personRow).join('')+'</div></section>';
  }
  function gamesCard(o){
    const hidden=gbAllGames().filter(g=>g.hidden);
    return '<section class="card gb-games"><h2>Games</h2>'+(o.rows.length?'<div class="list mm-list">'+o.rows.map(r=>
      '<div class="li gb-gl" role="button" tabindex="0" data-act="ggame" data-id="'+esc(r.g.id)+'"><div class="m"><b>'+esc(r.g.name)+'</b><span>'+r.n+' session'+(r.n===1?'':'s')+'</span></div>'+
      '<div class="gb-nets"><span class="mono" style="color:'+tone(r.month)+'" data-v="'+r2(r.month)+'">'+sgn(r.month)+'</span><small>this month</small></div>'+
      '<div class="gb-nets"><span class="mono" style="color:'+tone(r.all)+'" data-v="'+r2(r.all)+'">'+sgn(r.all)+'</span><small>all time</small></div></div>').join('')+'</div>':emptyState('Add a game to start.'))+
      '<div class="row gb-btns"><button class="btn sm ghost" data-act="gbnew">+ Add game</button>'+hidden.map(g=>'<button class="btn sm ghost" data-act="gbrestore" data-id="'+esc(g.id)+'">Bring back '+esc(g.name)+'</button>').join('')+'</div></section>';
  }
  function recentCard(o){
    const ent=id=>state.entries.find(x=>x.id===id)||{};
    const tn=id=>{const t=gbTables().find(x=>x.id===id);return t?t.name:''};
    const list=o.bets.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.ts-a.ts).slice(0,8);
    return '<section class="card gb-recent"><h2>Recent results</h2>'+(list.length?'<div class="list mm-list">'+list.map(b=>{
      const v=b.ret-b.stake,t=tn(ent(b.id).table);
      return '<div class="li" role="button" tabindex="0" data-bet="'+esc(b.id)+'" data-act="entedit" data-id="'+esc(b.id)+'"><div class="m"><b>'+esc(gameName(b.game))+(t?' · '+esc(t):'')+'</b><span>'+esc(dlabel(b.date))+(b.note?' · '+esc(b.note):'')+'</span></div><span class="mono" data-v="'+r2(v)+'" style="color:'+tone(v)+'">'+sgn(v)+'</span></div>';
    }).join('')+'</div>':emptyState('Nothing logged yet. Use Log a result.'))+'</section>';
  }
  function gameDetail(r){
    const g=r.g,last=r.last.length?'<div class="gb-last" aria-label="Last results">'+r.last.map(b=>{const v=b.ret-b.stake;return '<span class="mono gb-res" data-v="'+r2(v)+'" style="color:'+tone(v)+'">'+sgn(v)+'</span>'}).join('')+'</div>':'';
    return '<div class="gb-game" data-game="'+esc(g.id)+'"><h2>'+esc(g.name)+'<small>'+r.n+' session'+(r.n===1?'':'s')+'</small></h2>'+
      '<div class="fgrid">'+tile('This month',sgn(r.month),'',tone(r.month))+tile('All time',sgn(r.all),r.n?r.wins+' of '+r.n+' won':'none yet',tone(r.all))+
      (g.since||+g.opening?tile('Balance',inr(r.balance),'from '+inr(+g.opening||0)+(g.since?' on '+esc(dlabel(g.since)):'')):'')+'</div>'+
      (last?'<div class="lbl" style="margin-top:12px">Last results</div>'+last:'')+
      (r.n?cumSvg(r.cum,g.name):emptyState('Log a result to see the running line.'))+
      '<div class="row gb-btns"><button class="btn sm" data-act="gbedit" data-id="'+esc(g.id)+'">Rename or edit</button><button class="btn sm ghost" data-act="gbremove" data-id="'+esc(g.id)+'">Remove</button><button class="btn sm ghost" data-act="sheetclose">Close</button></div></div>';
  }
  function plannerSheet(){
    const P=secParts(OLD_POKER()),b=P.by,ss=pkSessions();
    const cards=[b['Plan and calculator'],b['Progress'],b['Poker analytics'],b['Bankroll curve'],drawdownCard(ss),b['Where the money stands']].filter(Boolean).map(stripHero).join('');
    sheet('<div class="gb-plan"><h2>Bankroll planner and stats</h2>'+listClass(cards)+'<div class="row gb-btns"><button class="btn" data-act="sheetclose">Close</button></div></div>');
  }
  function gambling(){
    const o=gbOverall(),games=o.rows.map(r=>r.g),hasPoker=games.some(g=>g.id==='poker'),M=gbModel();
    let alerts='';
    if(hasPoker){
      const P=secParts(OLD_POKER());
      alerts=P.order.filter(k=>k.charAt(0)==='#').map(k=>stripHero(P.by[k])).join('');
    }
    const strip=statRow([{label:'To collect',value:mny(M.collect),sub:'owed to you',tone:M.collect>0?'good':''},
      {label:'To pay',value:mny(M.pay),sub:'you owe',tone:M.pay>0?'warn':''},
      {label:'Net this month',value:sgn(o.month),sub:'results',tone:o.month<0?'warn':o.month>0?'good':''}]);
    const head='<section class="gb-head gb-all">'+strip+'<button class="btn pri gb-log" data-act="gblog">Log a result</button></section>';
    const tabs='<div class="lbl gb-h">Tables</div>'+(M.tables.length?'<div class="grid w2">'+M.tables.map(tableCard).join('')+'</div>':emptyState('No tables yet. A table groups the people you play with, so you can see who owes what.'))+
      '<div class="row gb-btns"><button class="btn" data-act="gtnew">+ New table</button></div>';
    return (alerts?'<div class="grid w2">'+alerts+'</div>':'')+(hasPoker?capCard():'')+head+tabs+
      '<div class="lbl gb-h">Everything else</div>'+grid([looseCard(M.loose),gamesCard(o),recentCard(o)])+
      (hasPoker?'<div class="gb-foot"><button class="btn sm ghost" data-act="gplan">Bankroll planner and stats</button></div>':'');
  }

  /* ---- log a result ---- */
  const tablesFor=g=>gbTables().filter(t=>!t.game||t.game===g);
  function tableOpts(g,sel){return '<option value="">No table</option>'+tablesFor(g).map(t=>'<option value="'+esc(t.id)+'"'+(t.id===sel?' selected':'')+'>'+esc(t.name)+'</option>').join('')}
  function lineRow(name,dir){
    return '<div class="gb-ln"><input type="text" name="ln_p" list="gb-people" autocomplete="off" placeholder="Name" aria-label="Name" value="'+esc(name||'')+'">'+
      '<select name="ln_d" aria-label="Direction"><option value="owe"'+(dir==='debt'?'':' selected')+'>owes you</option><option value="debt"'+(dir==='debt'?' selected':'')+'>you owe</option></select>'+
      '<input type="number" step="any" min="0" inputmode="decimal" name="ln_a" placeholder="₹ amount" aria-label="Amount"></div>';
  }
  function logSheet(pre){
    pre=pre||{};const games=gbGames();
    if(!games.length){toast('Add a game first');return}
    const t0=pre.table?gbTables().find(t=>t.id===pre.table):null;
    const game=pre.game||(t0&&t0.game)||(games.some(g=>g.id===state.gbGame)?state.gbGame:games[0].id);
    const names=new Set();gbTables().forEach(t=>(t.players||[]).forEach(n=>names.add(n)));owedList(true).forEach(o=>names.add(o.p));
    const pl=t0?(t0.players||[]).slice(0,6):[];
    sheet('<h2>Log a result</h2><form class="stack" data-form="glog"><div class="fgrid">'+
      '<label class="fld"><span>Game</span><select name="game">'+games.map(g=>'<option value="'+esc(g.id)+'"'+(g.id===game?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label>'+
      '<label class="fld"><span>Table (optional)</span><select name="table">'+tableOpts(game,pre.table||'')+'</select></label>'+
      '<label class="fld"><span>Date</span><input type="date" name="date" value="'+esc(todayStr())+'" required></label>'+
      '<label class="fld"><span>Net result (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="amount" required placeholder="0"></label></div>'+
      '<div class="chips" role="group" aria-label="Won or lost"><label class="chip"><input type="radio" name="wl" value="won" style="width:auto;margin-right:6px">Won</label><label class="chip"><input type="radio" name="wl" value="lost" style="width:auto;margin-right:6px">Lost</label></div>'+
      '<label class="fld"><span>Note</span><input type="text" name="note" placeholder="Where, who, how it went"></label>'+
      '<div class="lbl">Who owes you, or whom you owe (optional)</div><div class="gb-lines">'+(pl.length?pl.map(n=>lineRow(n)).join(''):lineRow('')+lineRow(''))+'</div>'+
      '<datalist id="gb-people">'+[...names].map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+
      '<div class="row"><button class="btn sm ghost" type="button" data-act="glineadd">+ Add a line</button></div>'+
      '<div class="row"><button class="btn pri" type="submit">Save result</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }
  function tableSheet(id){
    const t=id?gbTables().find(x=>x.id===id):null,games=gbGames();
    sheet('<h2>'+(t?'Edit table':'New table')+'</h2><form class="stack" data-form="gtable" data-id="'+esc(id||'')+'"><label class="fld"><span>Table name</span><input type="text" name="name" required maxlength="40" value="'+esc(t?t.name:'')+'" placeholder="Friday game"></label>'+
      '<label class="fld"><span>Game</span><select name="game">'+games.map(g=>'<option value="'+esc(g.id)+'"'+((t?t.game:'poker')===g.id?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></label>'+
      '<label class="fld"><span>Players (separate with commas or new lines)</span><textarea name="players" rows="3">'+esc(t?(t.players||[]).join(', '):'')+'</textarea></label>'+
      (t?'<p class="muted" style="font-size:12px;margin:0">Deleting a table keeps everyone’s balances. They move to Not at a table.</p>':'')+
      '<div class="row"><button class="btn pri" type="submit">Save</button>'+(t?'<button class="btn" type="button" data-act="ptdel" data-t="'+esc(id)+'">Delete table</button>':'')+'<button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }
  function settleSheetG(p,tid,game){
    const o=gbRows()[tid+'|'+p.toLowerCase()];if(!o||Math.abs(o.v)<.005)return;
    const mine=o.v<0,t=tid?gbTables().find(x=>x.id===tid):null;
    sheet('<h2>'+(mine?'You pay '+esc(p):esc(p)+' pays you')+'</h2><p class="muted" style="font-size:13px">'+(mine?'You owe them ':'They owe you ')+mny(Math.abs(o.v))+(t?' at '+esc(t.name):'')+'. Enter a smaller amount for a part payment.</p>'+
      '<form class="stack" data-form="gset" data-p="'+esc(p)+'" data-t="'+esc(tid)+'" data-g="'+esc(game||'')+'" data-dir="'+(mine?'paid':'repay')+'"><div class="fgrid">'+
      '<label class="fld"><span>Amount (₹)</span><input type="number" step="0.01" min="0" inputmode="decimal" name="amount" value="'+Math.abs(o.v)+'" required></label>'+
      '<label class="fld"><span>'+(mine?'Paid from':'Where did it land?')+'</span><select name="account">'+acctOpts(lastIn(),'Not in any account')+'</select></label>'+
      '<label class="fld"><span>Date</span><input type="date" name="date" value="'+esc(todayStr())+'" required></label></div>'+
      '<p class="muted" style="font-size:12px;margin:0">Paid in cash? Choose Cash. Sent by UPI or bank transfer? Choose that bank. This updates the balance.</p>'+
      '<div class="row"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>');
  }

  /* ---- Manage ---- */
  function manage(P){
    return grid([freshCard(),groupsCard(),P.by['Accounts'],P.by['Category budgets'],P.by['Recurring']].concat(cardsOf(lifeRenew()),cardsOf(lifeNw())));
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
      '<label class="fld"><span>Put in (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="stake" value="'+(+e.stake||0)+'" required></label>'+
      '<label class="fld"><span>Got back (₹)</span><input type="number" step="any" min="0" inputmode="decimal" name="ret" value="'+(+e.ret||0)+'" required></label></div>'+
      '<label class="fld"><span>Note</span><input type="text" name="note" value="'+esc(e.note||'')+'"></label>'+
      '<label class="fld"><span>Account (optional)</span><select name="account"><option value="">None</option>'+cfg.accounts.map(a=>'<option value="'+esc(a.id)+'"'+(e.account===a.id?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'+
      '<div class="row"><button class="btn pri" type="submit">Save changes</button><button class="btn" type="button" data-act="sheetclose">Cancel</button><button class="btn ghost" type="button" data-act="entdel" data-id="'+esc(e.id)+'" data-insheet="1">Delete</button></div></form>');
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

  /* Trading has its own hero and body (ui/trading.js): pretend money never sits under safe to spend */
  function trading(){
    const v=typeof window.tradingView==='function'?window.tradingView():{hero:'',body:'<p class="muted">The trading summary could not be shown.</p>'};
    /* the sixth pill can start off screen on a phone */
    setTimeout(function(){const n=document.querySelector('#app .subnav'),b=n&&n.querySelector('[data-v="trading"][aria-selected="true"]');if(b)n.scrollLeft=Math.max(0,b.offsetLeft-n.offsetLeft-(n.clientWidth-b.offsetWidth)/2)},0);
    return v.hero+navHtml('trading')+v.body;
  }

  function build(){
    const cur=mmNow();
    if(cur==='trading')return trading();
    const cfg=C(),ms=monthSpend(todayStr().slice(0,7));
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
    if(a==='gblog'){logSheet({})}
    else if(a==='gtlog'){const tb=gbTables().find(x=>x.id===t.dataset.t);if(tb)logSheet({table:tb.id,game:tb.game})}
    else if(a==='gtnew')tableSheet('');
    else if(a==='gtedit')tableSheet(t.dataset.t);
    else if(a==='gbexp'){const k=t.dataset.k,o=gbOpen();o[k]=!o[k];t.setAttribute('aria-expanded',!!o[k]);const w=t.closest('.gb-p').querySelector('.gb-bd-wrap');if(w)w.hidden=!o[k]}
    else if(a==='gset')settleSheetG(t.dataset.p,t.dataset.t||'',t.dataset.g);
    else if(a==='ggame'){const r=gbOverall().rows.find(x=>x.g.id===id);if(r)sheet(gameDetail(r))}
    else if(a==='gplan')plannerSheet();
    else if(a==='pkcapset')capSheet();
    else if(a==='pkcapclear')capSave(0,'Cap removed');
    else if(a==='sgapply'){const f=document.getElementById('exp2'),x=groups().find(g=>g.id===id);if(f&&x)sgFill(f,x.people)}
    else if(a==='sgsave'){const f=document.getElementById('exp2'),g=f&&f.querySelector('#spgroups');if(g){g.dataset.naming='1';delete g.dataset.focused;sgRefresh(f)}}
    else if(a==='sgcancel'){const f=document.getElementById('exp2'),g=f&&f.querySelector('#spgroups');if(g){g.dataset.naming='';delete g.dataset.focused;g.dataset.sig='';sgRefresh(f)}}
    else if(a==='sgsavego'){
      const f=document.getElementById('exp2');if(!f)return;
      const nm=String((f.querySelector('[name=sgname]')||{}).value||'').trim().slice(0,30),ppl=sgNames(f);
      if(!nm){toast('Give the group a name',{noUndo:true});return}
      if(!ppl.length)return;
      const prev=groups(),ex=prev.find(g=>g.name.toLowerCase()===nm.toLowerCase());
      saveCfg({splitGroups:ex?prev.map(g=>g===ex?{...g,people:ppl}:g):prev.concat([{id:uid(),name:nm,people:ppl}])});
      toast('Group saved',{undo:function(){saveCfg({splitGroups:prev})}});
      const g=f.querySelector('#spgroups');g.dataset.naming='';g.dataset.sig='';sgRefresh(f);
    }
    else if(a==='sgren'){const x=groups().find(g=>g.id===id);if(x)sheet('<h2>Rename group</h2><form class="stack" data-form="sgren" data-id="'+esc(x.id)+'"><label class="fld"><span>Group name</span><input type="text" name="name" required maxlength="30" value="'+esc(x.name)+'"></label><div class="row"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" data-act="sheetclose">Cancel</button></div></form>')}
    else if(a==='sgdel'){const x=groups().find(g=>g.id===id);if(x)sgPut(groups().filter(g=>g.id!==id),x.name+' deleted')}
    else if(a==='glineadd'){const box=document.querySelector('#layer .gb-lines');if(box){box.insertAdjacentHTML('beforeend',lineRow(''));const i=box.querySelectorAll('input[name=ln_p]');i[i.length-1].focus()}}
    else if(a==='entdel'&&t.dataset.insheet)closeSheet();
    else if(a==='gbnew')gameSheet(null);
    else if(a==='gbedit'){const g=gbAllGames().find(x=>x.id===id);if(g)gameSheet(g)}
    else if(a==='gbremove'){
      const g=gbAllGames().find(x=>x.id===id);if(!g)return;closeSheet();
      gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:true}:x));
      toast(g.name+' removed. Its entries are kept.',{undo:function(){gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:false}:x))}});
    }
    else if(a==='gbrestore')gbSaveGames(gbAllGames().map(x=>x.id===id?{...x,hidden:false}:x));
    else if(a==='sbopen'){state.sbDraft=null;sheet(sbForm())}
    else if(a==='sbback'){sheet(sbForm((state.sbDraft||{}).raw))}
    else if(a==='sbconfirm'){const pl=state.sbDraft;if(!pl)return;sbApply(pl);state.sbDraft=null;closeSheet();toast('Balances set',{noUndo:true});render()}
  });
  /* Enter in the group-name box saves the group, never the whole expense */
  document.addEventListener('keydown',function(ev){
    const t=ev.target;if(ev.key!=='Enter'||!t||t.name!=='sgname')return;
    ev.preventDefault();const b=t.closest('#spgroups')&&t.closest('#spgroups').querySelector('[data-act=sgsavego]');if(b)b.click();
  },true);
  document.addEventListener('change',function(ev){
    const t=ev.target;if(!t||!t.closest)return;
    if(t.name==='game'&&t.closest('form[data-form=glog]')){const f=t.closest('form'),sel=f.elements.table,cur=sel.value;sel.innerHTML=tableOpts(t.value,cur)}
    else if(t.name==='wl'&&t.closest('form[data-form=glog]')){t.closest('form').querySelectorAll('select[name=ln_d]').forEach(x=>{if(!x.dataset.touched)x.value=t.value==='lost'?'debt':'owe'})}
    else if(t.name==='ln_d')t.dataset.touched='1';
    else if(t.dataset&&t.dataset.change==='pkplan'&&t.closest('.gb-plan')){const sc=document.querySelector('#layer .card');const y=sc?sc.scrollTop:0;setTimeout(function(){plannerSheet();const c2=document.querySelector('#layer .card');if(c2)c2.scrollTop=y},60)}
  });
  document.addEventListener('submit',function(ev){
    const f=ev.target.closest&&ev.target.closest('[data-form]');if(!f)return;const k=f.dataset.form;
    if(k!=='glog'&&k!=='gtable'&&k!=='gset'&&k!=='gbgame'&&k!=='sbal'&&k!=='pkcap'&&k!=='sgren')return;
    ev.preventDefault();const fd=new FormData(f);
    if(k==='glog'){
      const amt=parseFloat(fd.get('amount')),date=String(fd.get('date')||''),game=String(fd.get('game')||''),tb=String(fd.get('table')||'');
      if(!(amt>=0)||!validYmd(date)||!gbGames().some(g=>g.id===game))return;
      const wl=fd.get('wl');if(wl!=='won'&&wl!=='lost'){toast('Pick Won or Lost',{noUndo:true});return}
      const won=wl==='won',note=String(fd.get('note')||'').trim().slice(0,160);
      addEntry({type:'bet',date,game,stake:won?0:amt,ret:won?amt:0,note,...(tb?{table:tb}:{})});
      const ps=fd.getAll('ln_p'),ds=fd.getAll('ln_d'),as=fd.getAll('ln_a');
      ps.forEach((n,i)=>{n=String(n).trim();const v=parseFloat(as[i]);if(!n||!(v>0))return;
        addEntry({type:ds[i]==='debt'?'debt':'owe',person:n,amount:v,note,date,game,...(tb?{table:tb}:{})})});
      state.gbGame=game;closeSheet();toast('Saved'+(game==='poker'&&typeof pkMsg==='function'?pkMsg():''));render();
    }else if(k==='gtable'){
      const nm=String(fd.get('name')||'').trim().slice(0,40),id=f.dataset.id;if(!nm)return;
      const pl=[...new Set(String(fd.get('players')||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean))],game=String(fd.get('game')||'');
      if(id)saveCfg({pkTables:gbTables().map(x=>x.id===id?{...x,name:nm,game,players:pl}:x)});
      else saveCfg({pkTables:[...gbTables(),{id:uid(),name:nm,game,players:pl}]});
      closeSheet();toast(id?'Saved':nm+' added',{noUndo:true});render();
    }else if(k==='gset'){
      const amt=parseFloat(fd.get('amount')),date=String(fd.get('date')||''),acc=String(fd.get('account')||'');
      if(!(amt>0)||!validYmd(date))return;
      const tb=f.dataset.t,gm=f.dataset.g;
      addEntry({type:f.dataset.dir==='paid'?'paid':'repay',person:f.dataset.p,amount:amt,date,...(acc?{account:acc}:{}),...(tb?{table:tb}:{}),...(gm?{game:gm}:{})});
      closeSheet();toast('Payment recorded');render();
    }else if(k==='gbgame'){
      const name=String(fd.get('name')||'').trim().slice(0,40),id=f.dataset.id;if(!name)return;
      const op=parseFloat(fd.get('opening')),since=String(fd.get('since')||'');
      if(id){gbSaveGames(gbAllGames().map(g=>g.id===id?{...g,name,opening:isFinite(op)?op:0,since:validYmd(since)?since:''}:g))}
      else gbAddGame(name,op,since);
      closeSheet();toast(id?'Saved':name+' added',{noUndo:true});render();
    }else if(k==='pkcap'){
      const v=Math.round(parseFloat(fd.get('cap')));if(!(v>0))return;capSave(v,'Cap set to '+inr(v));
    }else if(k==='sgren'){
      const nm=String(fd.get('name')||'').trim().slice(0,30),id=f.dataset.id;if(!nm)return;
      closeSheet();sgPut(groups().map(g=>g.id===id?{...g,name:nm}:g),'Renamed');
    }else{
      const pl=sbPlan(fd);if(!pl)return;state.sbDraft=pl;sheet(sbReview(pl));
    }
  });
})();
