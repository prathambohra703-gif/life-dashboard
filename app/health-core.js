/* Normalises what the iPhone Shortcut sends to the health link. Pure logic, shared by the cloud function and the local stand-in.
   Accepts {days:[{date,steps,sleepMin,restHR,activeKcal,weight}],workouts:[{type,start,min,km?,kcal?}]}
   or one flat day {date,steps,sleepHours|sleepMin,restHR,activeKcal,weight}. Numbers may be strings such as "8,123" or "7.5".
   Returns {days,workouts}; range checks happen again in the database (public.service_health). */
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
const ymd=v=>{const m=/^(\d{4}-\d{2}-\d{2})/.exec(String(v==null?'':v).trim());return m?m[1]:null};
function day(o){
  if(!o||typeof o!=='object')return null;
  const d=ymd(o.date);if(!d)return null;
  const r={date:d};
  ['steps','sleepMin','restHR','activeKcal','weight'].forEach(k=>{const n=num(o[k]);if(n!=null)r[k]=n});
  if(r.sleepMin==null&&o.sleepHours!=null){const h=num(o.sleepHours);if(h!=null)r.sleepMin=Math.round(h*60)}
  return r;
}
function workout(o){
  if(!o||typeof o!=='object'||!o.type||!o.start)return null;
  const r={type:String(o.type).slice(0,60),start:String(o.start).slice(0,40)};
  ['min','km','kcal'].forEach(k=>{const n=num(o[k]);if(n!=null)r[k]=n});
  return r;
}
function normalize(body){
  const out={days:[],workouts:[]};if(!body||typeof body!=='object')return out;
  if(Array.isArray(body.days))body.days.slice(0,14).forEach(x=>{const d=day(x);if(d)out.days.push(d)});
  else{const d=day(body);if(d)out.days.push(d)}
  if(Array.isArray(body.workouts))body.workouts.slice(0,30).forEach(x=>{const w=workout(x);if(w)out.workouts.push(w)});
  return out;
}
g.HealthCore={normalize,num};
})(typeof globalThis!=='undefined'?globalThis:this);
