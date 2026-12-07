/* Normalises what the iPhone Shortcut sends to the health link. Pure logic, shared by the cloud function and the local stand-in.
   Accepts {days:[{date,steps,sleepMin,restHR,activeKcal,weight}],workouts:[{type,start,min,km?,kcal?}]}
   or one flat day {date,steps,sleepHours|sleepMin,restHR,activeKcal,weight}. Numbers may be strings such as "8,123" or "7.5".
   Optional "stepsToday" (steps since midnight, 0..100000) on a day: it becomes an extra entry for today (Asia/Kolkata) with that
   number as steps, merged into an existing entry for today; the rolling-24h "steps" that came with it is dropped (a day left with only a date is dropped).
   Without stepsToday nothing changes. Returns {days,workouts}; range checks happen again in the database (public.service_health). */
(function(g){
'use strict';
function num(v){
  if(typeof v==='number')return isFinite(v)?v:null;
  if(typeof v!=='string')return null;
  const m=v.match(/-?\d[\d,]*(?:\.\d+)?|-?\.\d+/);if(!m)return null;
  let s=m[0];
  if(/^-?\d+,\d{1,2}$/.test(s))s=s.replace(',','.');else s=s.replace(/,/g,'');
  const n=parseFloat(s);return isFinite(n)?n:null;
}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const IST=19800000,DAY=86400000;
const pad=n=>(n<10?'0':'')+n;
function mk(y,m,d){
  y=+y;m=+m;d=+d;if(y<100)y+=2000;
  if(!(m>=1&&m<=12&&d>=1&&d<=31))return null;
  const t=new Date(Date.UTC(y,m-1,d));
  return t.getUTCMonth()!==m-1?null:y+'-'+pad(m)+'-'+pad(d);
}
const istDate=t=>new Date(t+IST).toISOString().slice(0,10);
/* Any date the Shortcut may send -> yyyy-MM-dd (calendar date in Asia/Kolkata), or null. */
function ymd(v){
  if(v==null||v==='')return null;
  if(typeof v==='number'){if(!isFinite(v)||v<=0)return null;return istDate(v>1e11?v:v*1000)}
  let s=String(v).trim(),m;
  if((m=/^(\d{4})-(\d{2})-(\d{2})(?:[T\s]+(.*))?$/.exec(s))){
    const rest=m[4];
    if(rest&&/(?:Z|[+-]\d{2}:?\d{2})\s*$/i.test(rest)){
      const t=Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T'+rest.replace(/\s+/g,'').replace(/([+-]\d{2})(\d{2})$/,'$1:$2'));
      if(isFinite(t))return istDate(t);
    }
    return mk(m[1],m[2],m[3]);
  }
  if((m=/^(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})/.exec(s)))return mk(m[1],m[2],m[3]);
  if((m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})(?!\d)/.exec(s))){
    let d=+m[1],mo=+m[2];if(mo>12&&d<=12){const x=d;d=mo;mo=x}
    return mk(m[3],mo,d);
  }
  s=s.replace(/^[A-Za-z]+,\s*/,m2=>MON[m2.slice(0,3).toLowerCase()]?m2:'');
  if((m=/(\d{1,2})(?:st|nd|rd|th)?[\s\-]+([A-Za-z]{3,9})\.?,?[\s\-]+(\d{4})/.exec(s))&&MON[m[2].slice(0,3).toLowerCase()])return mk(m[3],MON[m[2].slice(0,3).toLowerCase()],m[1]);
  if((m=/([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(s))&&MON[m[1].slice(0,3).toLowerCase()])return mk(m[3],MON[m[1].slice(0,3).toLowerCase()],m[2]);
  return null;
}
const yesterday=now=>istDate(now-DAY);
const nk=k=>String(k).toLowerCase().replace(/[\s_\-]+/g,'');
/* case/space/underscore-insensitive key lookup; first match with a non-empty value wins */
function get(o,name){
  if(!o||typeof o!=='object')return undefined;
  if(o[name]!=null)return o[name];
  const want=nk(name);
  for(const k of Object.keys(o))if(nk(k)===want&&o[k]!=null&&o[k]!=='')return o[k];
  return undefined;
}
function minutes(v,bareHours){
  if(typeof v==='number'||typeof v==='string'){
    const s=String(v);
    const h=/(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i.exec(s),mi=/(\d+(?:[.,]\d+)?)\s*(?:m|min|mins|minute|minutes)\b/i.exec(s),se=/(\d+(?:[.,]\d+)?)\s*(?:s|sec|secs|second|seconds)\b/i.exec(s);
    const f=x=>parseFloat(x[1].replace(',','.'));
    if(h||mi||se)return Math.round((h?f(h)*60:0)+(mi?f(mi):0)+(se?f(se)/60:0));
  }
  const n=num(v);if(n==null)return null;
  if(n>1440)return Math.round(n/60);
  if(bareHours||n<=24)return Math.round(n*60);
  return Math.round(n);
}
function firstNum(v){
  if(Array.isArray(v)){for(const x of v){const n=firstNum(x);if(n!=null)return n}return null}
  if(typeof v==='number')return isFinite(v)?v:null;
  if(typeof v!=='string')return null;
  const m=v.match(/-?\d+(?:\.\d+)?/);return m?parseFloat(m[0]):null;
}
function day(o,now){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const r={date:ymd(get(o,'date'))||yesterday(now)};
  ['steps','activeKcal','weight'].forEach(k=>{const n=num(get(o,k));if(n!=null)r[k]=n});
  const rh=firstNum(get(o,'restHR'));if(rh!=null)r.restHR=rh;
  let sm=get(o,'sleepMin');sm=sm!=null?minutes(sm,false):null;
  if(sm==null){const sh=get(o,'sleepHours');if(sh!=null)sm=minutes(sh,true)}
  if(sm==null){const sl=get(o,'sleep');if(sl!=null)sm=minutes(sl,false)}
  if(sm!=null)r.sleepMin=sm;
  return Object.keys(r).length>1?r:null;
}
function workout(o){
  if(!o||typeof o!=='object'||!o.type||!o.start)return null;
  const r={type:String(o.type).slice(0,60),start:String(o.start).slice(0,40)};
  ['min','km','kcal'].forEach(k=>{const n=num(o[k]);if(n!=null)r[k]=n});
  return r;
}
/* today's steps so far: usable stepsToday (0..100000) on the raw day object, else null */
function stepsToday(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const n=num(get(o,'stepsToday'));return n!=null&&n>=0&&n<=100000?n:null;
}
function normalize(body,now){
  if(typeof now!=='number'||!isFinite(now))now=Date.now();
  const out={days:[],workouts:[]};if(!body||typeof body!=='object')return out;
  const days=get(body,'days'),wk=get(body,'workouts');
  const today=istDate(now),extra=[];
  const add=x=>{
    let d=day(x,now);const st=stepsToday(x);
    if(st!=null){extra.push(st);if(d){delete d.steps;if(Object.keys(d).length<2)d=null}}
    if(d)out.days.push(d);
  };
  if(Array.isArray(days))days.slice(0,14).forEach(add);else add(body);
  extra.forEach(st=>{const e=out.days.find(d=>d.date===today);if(e)e.steps=st;else out.days.push({date:today,steps:st})});
  if(Array.isArray(wk))wk.slice(0,30).forEach(x=>{const w=workout(x);if(w)out.workouts.push(w)});
  return out;
}
g.HealthCore={normalize,num};
})(typeof globalThis!=='undefined'?globalThis:this);
