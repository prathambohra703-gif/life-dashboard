/* ---------- Money > Trading: a read-only summary of the separate practice app ----------
   One record, meta/trading (format in docs/TRADING_SNAPSHOT.md), arrives by normal sync. Only this file reads it,
   and nothing here feeds any real-money figure. Every field may be missing, null or the wrong type.
   window.tradingView() -> {hero, body}; app/ui/money.js puts its sub-nav between the two. */
(function(){
  const WARNING='Pretend money only. All three strategies lost money in the 2020-2024 test. A good month would not prove that they work.';
  const EMPTY='No trading results yet. They appear after the trading app sends its first update.';
  const BROKEN='The trading summary could not be shown.';
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const IST=330*60000,DAY=86400000,OPEN=9*60+15,CLOSE=15*60+30;

  /* ---- guards ---- */
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const list=v=>Array.isArray(v)?v:[];
  const num=v=>typeof v==='number'&&isFinite(v)?v:null;
  const count=v=>num(v)!==null&&v>=0?String(Math.round(v)):'—';
  const text=(v,max)=>typeof v==='string'?(v.length>max?v.slice(0,max-1)+'…':v).trim():'';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validAt=v=>num(v)!==null&&v>0&&v<4e12?v:null;
  /* 'YYYY-MM-DD' -> UTC midnight ms, or null */
  function dayMs(s){
    if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
    const t=Date.parse(s+'T00:00:00Z');
    return isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:null;
  }
  const ymd=ms=>new Date(ms).toISOString().slice(0,10);
  const dow=ms=>new Date(ms).getUTCDay();
  const dShort=ms=>new Date(ms).getUTCDate()+' '+MON[new Date(ms).getUTCMonth()];

  /* India time (UTC+5:30), whatever the device's zone */
  function india(ms){
    const d=new Date(ms+IST);
    return {date:d.toISOString().slice(0,10),min:d.getUTCHours()*60+d.getUTCMinutes(),dow:d.getUTCDay()};
  }
  function when(at,now){
    const d=new Date(at+IST),h=d.getUTCHours(),t=(h%12||12)+':'+String(d.getUTCMinutes()).padStart(2,'0')+(h<12?' am':' pm');
    const a=india(at).date,b=india(now).date;
    if(a===b)return t;
    return dShort(dayMs(a))+(a.slice(0,4)===b.slice(0,4)?'':' '+a.slice(0,4))+', '+t;
  }

  /* ---- money ---- */
  const hidden=()=>!!state.moneyHide;
  function money(v){
    if(num(v)===null)return '—';
    if(hidden())return '₹ ••••';
    const n=Math.round(v);
    return (n<0?'−':'')+'₹'+Math.abs(n).toLocaleString('en-IN');
  }
  const tone=v=>hidden()||num(v)===null||!Math.round(v)?'':v>0?'good':'bad';

  function css(){
    if(document.getElementById('trading-css'))return;
    const st=document.createElement('style');st.id='trading-css';
    st.textContent=
      '.tr-warn{margin:var(--s3) 0 0;padding:var(--s3) var(--s4);border:1px solid var(--line2);border-radius:var(--r1);font-size:13px;line-height:1.45;color:var(--mute)}'+
      '.tr-note{margin:var(--s3) 0 0;padding:var(--s3) var(--s4);border-radius:var(--r1);background:var(--tint);border-left:3px solid var(--warn);font-size:13px;overflow-wrap:anywhere}'+
      '.tr-wrap{display:grid;gap:var(--s3);margin-top:var(--s4);grid-template-columns:minmax(0,1fr);align-items:start}'+
      '.tr-wrap>.card{margin:0;min-width:0}'+
      '@media(min-width:860px){.tr-wrap{grid-template-columns:repeat(2,minmax(0,1fr))}.tr-wrap>.tr-wide{grid-column:1/-1}}'+
      '.tr-wrap .statrow{margin-top:0}'+
      '.tr-cal{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}'+
      '.tr-dow{font:600 10px var(--font-body);letter-spacing:.12em;text-transform:uppercase;color:var(--mute);text-align:center;padding-bottom:2px}'+
      '.tr-day{min-height:54px;min-width:0;border-radius:10px;background:var(--tint);border:1px solid transparent;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:2px}'+
      '.tr-day.out{background:transparent;opacity:.45}'+
      '.tr-day.today{border:2px solid var(--accent);padding:3px 1px}'+
      '.tr-d{font-size:11px;color:var(--mute);white-space:nowrap}'+
      '.tr-v{font-size:12px;font-weight:600;white-space:nowrap;line-height:1.2;min-height:15px}'+
      '.tr-v.long{font-size:10px;letter-spacing:-.02em}'+
      '.tr-v.none{font-size:10px;font-weight:500;color:var(--faint)}'+
      '.tr-good{color:var(--good)}.tr-bad{color:var(--bad)}'+
      '@media(min-width:860px){.tr-cal{gap:8px}.tr-day{min-height:64px}.tr-v,.tr-v.long{font-size:15px;letter-spacing:0}.tr-v.none{font-size:12px}}'+
      '.tr-st{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:12px 0;border-top:1px solid var(--hair)}'+
      '.tr-st:first-of-type{border-top:0;padding-top:0}'+
      '.tr-st:last-child{padding-bottom:0}'+
      '.tr-st>div{min-width:0;overflow-wrap:anywhere}'+
      '.tr-st b{display:block;font-weight:600}'+
      '.tr-st span{display:block;font-size:13px;color:var(--mute)}'+
      '.tr-st>.tr-r{text-align:right;flex:none}'+
      '.tr-st>.tr-r b{white-space:nowrap}'+
      '.tr-steps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;list-style:none;margin:0;padding:0}'+
      '.tr-steps li{min-width:0;text-align:center;font-size:13px}'+
      '.tr-steps i{display:block;height:8px;border-radius:99px;background:var(--tint);margin-bottom:8px}'+
      '.tr-steps li.past i{background:var(--line2)}'+
      '.tr-steps li.past{color:var(--faint)}'+
      '.tr-steps li.next i{background:var(--accent)}'+
      '.tr-steps li.next b{color:var(--accent2)}'+
      '.tr-steps b{display:block;font-weight:600;white-space:nowrap}'+
      '.tr-steps small{display:block;font-size:11px;color:var(--mute);line-height:1.3}'+
      '.tr-facts{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;margin-top:var(--s4);font-weight:600}'+
      '#app .tr-wrap .stat-t .lbl{white-space:normal;line-height:1.3}'+
      '#app .tr-wrap .stat-t__v{overflow-wrap:normal;white-space:nowrap}'+
      '@media(max-width:520px){#app .tr-wrap .statrow.n3 .stat-t__v{font-size:19px}}'+
      '.tr-empty{margin-top:var(--s3)}'+
      '@media(max-width:520px){.tr-empty{margin-bottom:76px}}'+
      '@media(max-width:520px){#app .tr-wrap .statrow.n3 .lbl{min-height:2.6em}}'+
      /* left, so the floating buttons at the bottom right never cover it */
      '.tr-up{margin:var(--s4) 0 0;text-align:left;font-size:12px;color:var(--faint)}';
    document.head.appendChild(st);
  }

  function record(){
    let r=null;
    try{r=window.LD&&LD.get('meta','trading')}catch(e){}
    return isObj(r)?r:null;
  }
  /* the practice window: dates, how many weekdays, how many are finished */
  function span(pr,now){
    const a=dayMs(pr.start),z=dayMs(pr.end);
    if(a===null||z===null||z<a||z-a>100*DAY)return null;
    const t=india(now),days=[];
    for(let d=a;d<=z;d+=DAY)if(dow(d)%6)days.push(ymd(d));
    if(!days.length)return null;
    const done=days.filter(d=>d<t.date||(d===t.date&&t.min>=CLOSE)).length;
    return {a,z,total:days.length,done,before:t.date<ymd(a),over:done>=days.length};
  }

  function hero(pr,sp){
    const tot=isObj(pr.total)?pr.total:{},has=Object.keys(pr).length>0,chips=[{text:'Pretend money',tone:'acc'}];
    if(sp&&sp.over)chips.push({text:'Practice finished'});
    else if(sp&&sp.before)chips.push({text:'Starts '+dShort(sp.a)});
    const sub=[];
    if(has){
      const n=count(tot.trades);
      sub.push(n+' finished trade'+(n==='1'?'':'s'));
      if(sp)sub.push(sp.done+' of '+sp.total+' weekdays');
    }
    return secHero({scene:'arch',eyebrow:'Money · Trading',title:'Practice result after costs',
      number:has?money(tot.profit):'',sub:sub.join(' · '),chips});
  }

  function notices(r,now){
    const out=[];
    if(r.error){
      const e=text(r.error,200);
      out.push(['error','The trading app reported a problem'+(e?': '+e:'.')]);
    }
    const at=validAt(r.at),t=india(now);
    if(at!==null&&t.dow%6&&t.min>=OPEN&&t.min<=CLOSE&&now-at>30*60000)out.push(['old','Last update '+when(at,now)+'. The Mac may be asleep.']);
    const late=num(r.lateMinutes);
    if(late!==null&&late>0){const n=Math.ceil(late);out.push(['late','Prices are '+n+(n===1?' minute':' minutes')+' behind.'])}
    return out.map(x=>'<p class="tr-note" role="status" data-tr="'+x[0]+'">'+esc(x[1])+'</p>').join('');
  }

  const card=(key,title,small,inner,wide)=>'<section class="card'+(wide?' tr-wide':'')+'" data-tr="'+key+'"><h2>'+title+(small?'<small>'+small+'</small>':'')+'</h2>'+inner+'</section>';

  function calendar(r,pr,sp,now){
    if(!sp)return '';
    const rows={},listed=Array.isArray(pr.days),at=validAt(r.at),t=india(now);
    list(pr.days).forEach(d=>{if(isObj(d)&&dayMs(d.date)!==null)rows[d.date]=d});
    /* whole weeks, Monday to Friday; a weekend start or end does not add an empty week */
    let from=sp.a;while(!(dow(from)%6))from+=DAY;
    from-=(dow(from)-1)*DAY;
    let to=sp.z;while(!(dow(to)%6))to-=DAY;
    to+=(5-dow(to))*DAY;
    let cells='',first=true;
    for(let d=from;d<=to;d+=DAY){
      if(!(dow(d)%6))continue;
      const key=ymd(d),out=d<sp.a||d>sp.z,row=rows[key],day=new Date(d).getUTCDate();
      let v='',cls='';
      if(!out){
        if(row){
          v=money(row.profit);const tn=tone(row.profit);
          cls=(tn?' tr-'+tn:'')+(v.length>7?' long':'');
        }else if(key<t.date||(key===t.date&&t.min>=CLOSE)){
          cls=' none';
          v=!listed?'—':at!==null&&at>=d+CLOSE*60000-IST?'No trades':'No update';
        }
      }
      const label=first||day===1?dShort(d):String(day);first=false;
      cells+='<div class="tr-day'+(out?' out':'')+(key===t.date?' today':'')+'" data-date="'+key+'"'+(key===t.date?' aria-current="date"':'')+'><span class="tr-d">'+label+'</span><span class="tr-v'+cls+'">'+esc(v)+'</span></div>';
    }
    return card('calendar','Daily results','after costs',
      '<div class="tr-cal">'+['Mon','Tue','Wed','Thu','Fri'].map(x=>'<span class="tr-dow">'+x+'</span>').join('')+cells+'</div>',true);
  }

  function strategies(pr){
    const rows=list(pr.strategies).filter(isObj).slice(0,8);
    if(!rows.length)return '';
    return card('strategies','Strategies','after costs',rows.map(s=>{
      const n=count(s.trades),tn=tone(s.profit);
      return '<div class="tr-st"><div><b>'+esc(text(s.name,60)||'—')+'</b><span>'+esc(text(s.status,80)||'—')+'</span></div>'+
        '<div class="tr-r"><b class="'+(tn?'tr-'+tn:'')+'">'+money(s.profit)+'</b><span>'+n+' trade'+(n==='1'?'':'s')+'</span></div></div>';
    }).join(''));
  }

  function costs(pr){
    if(!isObj(pr.total))return '';
    const t=pr.total;
    return card('costs','Costs','',statRow([
      {label:'Before costs',value:money(t.beforeCosts),tone:tone(t.beforeCosts)},
      {label:'Costs',value:money(t.costs)},
      {label:'After costs',value:money(t.profit),tone:tone(t.profit)}]));
  }

  function equity(r,now){
    if(!isObj(r.equity))return '';
    const q=r.equity,dates=list(q.dates).filter(d=>dayMs(d)!==null).slice(0,6).sort(),today=india(now).date;
    const next=dates.findIndex(d=>d>=today);
    const steps=dates.length?'<ol class="tr-steps">'+dates.map((d,i)=>{
      const past=d<today,cls=i===next?'next':past?'past':'';
      return '<li class="'+cls+'"'+(i===next?' aria-current="step"':'')+'><i></i><b>'+dShort(dayMs(d))+'</b><small>'+d.slice(0,4)+'</small>'+
        (i===next?'<small>Next</small>':past?'<small>Date passed</small>':'')+'</li>';
    }).join('')+'</ol>':'<p class="muted" style="margin:0">—</p>';
    const stop=num(q.stopPercent);
    return card('equity','Equity plan','',steps+'<div class="tr-facts"><span>'+money(q.amount)+' each</span><span>'+(stop===null?'—':esc(String(stop))+'%')+' stop</span></div>');
  }

  function paper(r){
    if(!isObj(r.paper))return '';
    const p=r.paper,m={none:'Nothing planned',buy:'Pretend buy planned',sell:'Pretend sell planned'};
    const next=typeof p.nextMorning==='string'&&Object.prototype.hasOwnProperty.call(m,p.nextMorning)?m[p.nextMorning]:'—';
    return card('paper','Daily paper account','pretend',
      '<div class="tr-st"><div><span>Value</span><b>'+money(p.value)+'</b></div><div class="tr-r"><span>Next morning</span><b>'+next+'</b></div></div>');
  }

  function make(now){
    const r=record(),warn='<p class="tr-warn">'+WARNING+'</p>';
    if(!r)return {hero:hero({},null),body:warn+'<div class="tr-empty">'+emptyState(EMPTY)+'</div>'};
    const pr=isObj(r.practice)?r.practice:{},sp=span(pr,now),at=validAt(r.at);
    const cards=[calendar(r,pr,sp,now),strategies(pr),costs(pr),equity(r,now),paper(r)].join('');
    return {hero:hero(pr,sp),
      body:warn+notices(r,now)+(cards?'<div class="tr-wrap">'+cards+'</div>':'<div class="tr-empty">'+emptyState(EMPTY)+'</div>')+
        (at!==null?'<p class="tr-up">Updated '+esc(when(at,now))+'</p>':'')};
  }

  let shown='';
  window.tradingView=function(){
    try{
      css();
      const v=make(Date.now());shown=v.hero+v.body;
      return v;
    }catch(e){
      console.error('trading',e);
      return {hero:secHero({scene:'arch',eyebrow:'Money · Trading',title:'Practice result after costs',chips:[{text:'Pretend money',tone:'acc'}]}),
        body:'<p class="tr-warn">'+WARNING+'</p><p class="muted">'+BROKEN+'</p>'};
    }
  };

  /* notices and "today" move with the clock even when no new record arrives */
  setInterval(function(){
    try{
      if(document.hidden||state.view!=='money'||state.mm!=='trading')return;
      const v=make(Date.now());
      if(v.hero+v.body!==shown)scheduleRender();
    }catch(e){}
  },30000);
})();
