/* Decides which reminders are due. Pure logic, shared by the app (while open) and the cloud function (push). */
(function(g){
'use strict';
const tmin=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const addDays=(ymd,n)=>{const d=new Date(ymd+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const absMin=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(s||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3])/60000+ +m[4]*60+ +m[5]:null};
const h12=t=>{const m=tmin(t);if(m==null)return '';const h=Math.floor(m/60),n=m%60;return ((h+11)%12+1)+':'+String(n).padStart(2,'0')+(h>=12?' PM':' AM')};
const dueText=(ymd,t,d)=>{const u=new Date(d+'T00:00:00Z'),w=ymd===d?'today':addDays(ymd,1)===d?'tomorrow':DOW[u.getUTCDay()]+' '+u.getUTCDate()+' '+MON[u.getUTCMonth()];return 'Due '+w+(tmin(t)!=null?' at '+h12(t):'')};
const L=v=>(v/1000).toFixed(v%1000===0?0:1)+' L';
/* sched: the "reminders" document the app publishes.
   ctx: {ymd, min} = calendar date and minutes past midnight in the user's time zone; win = look-back window in minutes.
   dayOf(date) -> {water, protein, habits} for a logical date. */
function due(sched0,ctx,dayOf){
  const out=[];if(!sched0)return out;
  const win=ctx.win||5,de=(sched0.dayEnd==null?4:sched0.dayEnd)*60;
  const late=ctx.min<de,ld=late?addDays(ctx.ymd,-1):ctx.ymd,lm=late?ctx.min+1440:ctx.min;
  /* optional sched.next={from:'YYYY-MM-DD',items,water,protein,deadlines,gymByDow,on}: from that logical date on, its settings replace the base ones */
  const nx=sched0.next,sched=(nx&&nx.from&&ld>=nx.from)?{...sched0,on:nx.on==null?sched0.on:nx.on,items:nx.items||sched0.items,water:nx.water||sched0.water,protein:nx.protein||sched0.protein,deadlines:nx.deadlines||sched0.deadlines,gymByDow:nx.gymByDow||sched0.gymByDow,next:null}:sched0;
  /* sched.tasks=[{id,t,fire:'YYYY-MM-DDTHH:MM' local,repeat,due?,time?,head?,body?,url?}]: fires once when the fire time falls in the look-back window. Independent of sched.on.
     head replaces the "Reminder: {t}" title, body the due line, url is the page the notification opens (e.g. './#go=sunday'). */
  const nowA=Date.UTC(+ctx.ymd.slice(0,4),+ctx.ymd.slice(5,7)-1,+ctx.ymd.slice(8,10))/60000+ctx.min;
  (sched.tasks||[]).forEach(x=>{
    const f=absMin(x.fire);if(f==null||f>nowA||f<=nowA-win)return;
    const n={key:'task:'+x.id+':'+x.fire,title:x.head?String(x.head):'Reminder: '+x.t,body:x.body!=null?String(x.body):/^\d{4}-\d{2}-\d{2}$/.test(x.due||'')?dueText(ctx.ymd,x.time,x.due):'',tag:'ld-task-'+x.id};
    if(typeof x.url==='string'&&/^\.\/(#|\?|$)/.test(x.url))n.url=x.url;
    out.push(n);
  });
  if(!sched.on)return out;
  const hit=t=>{let m=tmin(t);if(m==null)return false;if(m<de)m+=1440;return m<=lm&&m>lm-win};
  const day=dayOf(ld)||{},hab=day.habits||{};
  (sched.items||[]).forEach(it=>{
    if(!it.on||!hit(it.time))return;
    if(it.habit&&hab[it.habit])return;
    let title=it.title,body=it.body||'';
    if(it.k==='gym'){const name=(sched.gymByDow||{})[DOW[new Date(ld+'T00:00:00Z').getUTCDay()]];if(!name||name==='Rest')return;title='Gym: '+name}
    out.push({key:it.k+':'+ld,title,body,tag:'ld-'+it.k});
  });
  const w=sched.water;
  if(w&&w.on){
    const s=tmin(w.start),e0=tmin(w.end),ev=Math.max(30,+w.every||120);
    if(s!=null&&e0!=null){
      const e=e0<=s?e0+1440:e0,have=+day.water||0;
      for(let slot=s;slot<=e;slot+=ev){
        if(!(slot<=lm&&slot>lm-win))continue;
        const expected=Math.round(w.target*Math.min(1,(slot-(s-ev))/(e-(s-ev))));
        if(have>=w.target)continue;
        if(w.onlyBehind&&have>=expected-200)continue;
        const gap=Math.max(0,expected-have);
        out.push({key:'water:'+ld+':'+slot,title:'Water',body:L(have)+' of '+L(w.target)+' so far.'+(gap>=200?' About '+Math.round(gap/50)*50+' ml behind pace.':''),tag:'ld-water'});
      }
    }
  }
  const p=sched.protein;
  /* protein: with p.wake and p.bed, pace-based. pace = target x share of the waking day gone (wake to bed);
     sent only when at least 5 g behind pace. Without them, the older "below target" check. */
  if(p&&p.on&&hit(p.time)){const have=Math.round(+day.protein||0);
    if(have<p.target){const w=tmin(p.wake);let b=tmin(p.bed);
      if(w!=null&&b!=null){if(b<=w)b+=1440;let at=lm;if(at<w&&at+1440<=b)at+=1440;
        const pace=Math.round(p.target*Math.max(0,Math.min(1,(at-w)/(b-w)))),behind=pace-have;
        if(behind>=5)out.push({key:'protein:'+ld,title:'Protein '+have+' of '+p.target+' g · '+behind+' behind pace',body:(p.target-have)+' g to go today.',tag:'ld-protein'});
      }else out.push({key:'protein:'+ld,title:'Protein check',body:have+' of '+p.target+' g so far. '+(p.target-have)+' g to go.',tag:'ld-protein'})}}
  const d=sched.deadlines;
  if(d&&d.on){
    const at=(t)=>{const m=tmin(t);return m!=null&&m<=ctx.min&&m>ctx.min-win};
    (d.list||[]).forEach(x=>{
      if(at(d.eve)&&addDays(ctx.ymd,1)===x.d)out.push({key:'dl-eve:'+x.id,title:'Tomorrow: '+x.t,body:x.c||'',tag:'ld-dl-'+x.id});
      if(at(d.morn)&&ctx.ymd===x.d)out.push({key:'dl-day:'+x.id,title:'Today: '+x.t,body:x.c||'',tag:'ld-dl-'+x.id});
    });
  }
  return out;
}
/* calendar date and minute in a time zone */
function nowIn(tz,date){
  const p={};new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(date||new Date()).forEach(x=>p[x.type]=x.value);
  return {ymd:p.year+'-'+p.month+'-'+p.day,min:(+p.hour%24)*60+ +p.minute};
}
g.RemCore={due,nowIn,addDays,tmin};
})(typeof globalThis!=='undefined'?globalThis:this);
