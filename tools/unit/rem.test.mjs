import test from 'node:test';import assert from 'node:assert/strict';
const EQ=(a,b)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
import fs from 'node:fs';import vm from 'node:vm';
const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../../app/reminders-core.js',import.meta.url),'utf8'),ctx);
const R=ctx.RemCore;
const base=()=>({on:true,dayEnd:4,gymByDow:{Sun:'Rest',Mon:'Push',Tue:'Pull',Wed:'Legs',Thu:'Rest',Fri:'Push',Sat:'Pull'},
  items:[{k:'creatine',on:true,time:'17:00',title:'Creatine 5 g',body:'x',habit:'creatine'},
         {k:'gym',on:true,time:'18:00',title:'Gym',habit:'gym'},
         {k:'bed',on:true,time:'00:30',title:'Bedtime'}]});
const keys=(s,ymd,min,day={},win=2)=>R.due(s,{ymd,min,win},()=>day).map(x=>x.key);
test('creatine due at 17:00, skipped when habit ticked, outside window not due',()=>{
  EQ(keys(base(),'2026-11-11',17*60+1),['creatine:2026-11-11']);
  EQ(keys(base(),'2026-11-11',17*60+1,{habits:{creatine:true}}),[]);
  EQ(keys(base(),'2026-11-11',17*60+10),[]);
  EQ(keys(base(),'2026-11-11',16*60+59),[]);
});
test('gym skipped on Rest day, titled on Monday',()=>{
  const sun=R.due(base(),{ymd:'2026-11-15',min:18*60,win:2},()=>({}));
  assert.equal(sun.length,0);
  const mon=R.due(base(),{ymd:'2026-11-16',min:18*60,win:2},()=>({}));
  assert.equal(mon.length,1);assert.equal(mon[0].title,'Gym: Push');
});
test('bedtime 00:30 lands on previous logical day',()=>{
  const d=R.due(base(),{ymd:'2026-11-12',min:31,win:2},()=>({}));
  EQ(d.map(x=>x.key),['bed:2026-11-11']);
});
test('items off or master off produce nothing',()=>{
  EQ(R.due({...base(),on:false},{ymd:'2026-11-11',min:17*60,win:2},()=>({})),[]);
  EQ(R.due(null,{ymd:'2026-11-11',min:0},()=>({})),[]);
});
const water=(o={})=>({on:true,dayEnd:4,items:[],water:{on:true,start:'09:00',end:'21:00',every:120,target:3000,onlyBehind:true,...o}});
test('water: sent when behind, not when ahead of pace, never after target',()=>{
  const at=11*60; // slot 11:00, expected = 3000*(660-420)/(1260-420)=857
  assert.equal(keys(water(),'2026-11-11',at,{water:0}).length,1);
  assert.equal(keys(water(),'2026-11-11',at,{water:2000}).length,0);
  assert.equal(keys(water(),'2026-11-11',at,{water:3000}).length,0);
  assert.equal(keys(water({onlyBehind:false}),'2026-11-11',at,{water:2000}).length,1);
  assert.equal(keys(water({onlyBehind:false}),'2026-11-11',at,{water:3000}).length,0);
});
test('water message mentions pace gap',()=>{
  const d=R.due(water(),{ymd:'2026-11-11',min:660,win:2},()=>({water:0}));
  assert.match(d[0].body,/behind pace/);assert.equal(d[0].key,'water:2026-11-11:660');
});
test('protein check only when below target',()=>{
  const s={on:true,dayEnd:4,items:[],protein:{on:true,time:'20:00',target:140}};
  EQ(keys(s,'2026-11-11',20*60,{protein:100}),['protein:2026-11-11']);
  EQ(keys(s,'2026-11-11',20*60,{protein:140}),[]);
  EQ(keys(s,'2026-11-11',20*60,{protein:150}),[]);
});
test('deadline eve and morning keys',()=>{
  const s={on:true,dayEnd:4,items:[],deadlines:{on:true,eve:'20:00',morn:'08:00',list:[{id:'a1',d:'2026-11-12',t:'Essay',c:'ECON'}]}};
  const eve=R.due(s,{ymd:'2026-11-11',min:20*60,win:2},()=>({}));
  EQ(eve.map(x=>x.key),['dl-eve:a1']);assert.equal(eve[0].title,'Tomorrow: Essay');
  const morn=R.due(s,{ymd:'2026-11-12',min:8*60+1,win:2},()=>({}));
  EQ(morn.map(x=>x.key),['dl-day:a1']);assert.equal(morn[0].title,'Today: Essay');
  EQ(R.due(s,{ymd:'2026-11-10',min:20*60,win:2},()=>({})),[]);
});
test('nowIn returns sane shape',()=>{
  const n=R.nowIn('Asia/Kolkata');
  assert.match(n.ymd,/^\d{4}-\d{2}-\d{2}$/);assert.ok(Number.isInteger(n.min)&&n.min>=0&&n.min<1440);
  const f=R.nowIn('Asia/Kolkata',new Date('2026-11-11T20:00:00Z'));
  EQ(f,{ymd:'2026-11-12',min:90});
});
/* programme switch: sched.next applies from its logical start date */
const withNext=()=>({...base(),water:undefined,
  items:[{k:'mob',on:true,time:'08:05',title:'Mobility'},{k:'gym',on:true,time:'17:15',title:'Gym'},{k:'bed',on:true,time:'00:30',title:'Bedtime'}],
  gymByDow:{Sun:'Rest',Mon:'Push',Tue:'Pull',Wed:'Zone 2',Thu:'Arms',Fri:'Chest',Sat:'Rest'},
  protein:{on:true,time:'21:30',target:120},
  next:{from:'2026-11-30',
    items:[{k:'mob',on:true,time:'06:10',title:'Mobility'},{k:'gym',on:true,time:'06:15',title:'Gym'},{k:'bed',on:true,time:'22:15',title:'Bedtime'}],
    gymByDow:{Sun:'Rest',Mon:'Push + abs',Tue:'Pull',Wed:'Cardio',Thu:'Legs + abs',Fri:'Upper + abs',Sat:'Cardio or long walk'},
    protein:{on:true,time:'20:30',target:150}}});
test('next: the day before the switch still uses the old times',()=>{
  EQ(keys(withNext(),'2026-11-29',8*60+5),['mob:2026-11-29']);
  EQ(keys(withNext(),'2026-11-29',6*60+10),[]);
  EQ(keys(withNext(),'2026-11-29',22*60+15),[]);
  EQ(keys(withNext(),'2026-11-29',21*60+30,{protein:100}),['protein:2026-11-29']);
});
test('next: from 30 Nov the new times apply, including mobility at 06:10',()=>{
  EQ(keys(withNext(),'2026-11-30',6*60+10),['mob:2026-11-30']);
  EQ(keys(withNext(),'2026-11-30',8*60+5),[]);
  EQ(keys(withNext(),'2026-11-30',22*60+15),['bed:2026-11-30']);
  EQ(keys(withNext(),'2026-11-30',20*60+30,{protein:100}),['protein:2026-11-30']);
  EQ(keys(withNext(),'2026-11-30',21*60+30,{protein:100}),[]);
});
test('next: gym title uses the programme session and rest days follow its table',()=>{
  const mon=R.due(withNext(),{ymd:'2026-11-30',min:6*60+15,win:2},()=>({}));
  assert.equal(mon[0].title,'Gym: Push + abs');
  assert.equal(R.due(withNext(),{ymd:'2026-12-06',min:6*60+15,win:2},()=>({})).length,0);
  assert.equal(R.due(withNext(),{ymd:'2026-12-02',min:6*60+15,win:2},()=>({}))[0].title,'Gym: Cardio');
});
test('next: 00:30 on 30 Nov is still the logical 29 Nov, so the old bedtime applies',()=>{
  EQ(R.due(withNext(),{ymd:'2026-11-30',min:31,win:2},()=>({})).map(x=>x.key),['bed:2026-11-29']);
});
test('no next: behaviour unchanged',()=>{
  EQ(keys(base(),'2026-12-05',17*60+1),['creatine:2026-12-05']);
});
/* ---- task reminders: sched.tasks=[{id,t,fire,repeat,due?,time?}] ---- */
const tk=(tasks,over={})=>({on:true,dayEnd:4,items:[],...over,tasks});
const tkeys=(s,ymd,min,win=2)=>R.due(s,{ymd,min,win},()=>({})).map(x=>x.key);
test('task fires once inside the window, key is task:<id>:<fire>',()=>{
  const s=tk([{id:'a1',t:'Email JSA',fire:'2026-12-05T17:00',repeat:'none',due:'2026-12-05',time:'17:00'}]);
  EQ(tkeys(s,'2026-12-05',17*60),['task:a1:2026-12-05T17:00']);
  EQ(tkeys(s,'2026-12-05',17*60+1),['task:a1:2026-12-05T17:00']);
  EQ(tkeys(s,'2026-12-05',17*60+2),[]);
});
test('task does not fire before its time, nor the day before',()=>{
  const s=tk([{id:'a1',t:'x',fire:'2026-12-05T17:00',repeat:'none'}]);
  EQ(tkeys(s,'2026-12-05',16*60+59),[]);
  EQ(tkeys(s,'2026-12-04',17*60),[]);
  EQ(tkeys(s,'2026-12-06',17*60),[]);
});
test('task title and body: Reminder: <task>, due date and time',()=>{
  const s=tk([{id:'a1',t:'Email JSA',fire:'2026-12-05T16:00',repeat:'none',due:'2026-12-05',time:'17:00'},
              {id:'a2',t:'Pay rent',fire:'2026-12-04T09:00',repeat:'monthly',due:'2026-12-05'},
              {id:'a3',t:'Call',fire:'2026-12-04T17:00',repeat:'none',due:'2026-12-05',time:'09:05'}]);
  const a=R.due(s,{ymd:'2026-12-05',min:16*60,win:2},()=>({}));
  assert.equal(a[0].title,'Reminder: Email JSA');assert.equal(a[0].body,'Due today at 5:00 PM');assert.equal(a[0].tag,'ld-task-a1');
  const b=R.due(s,{ymd:'2026-12-04',min:9*60,win:2},()=>({}));
  assert.equal(b[0].body,'Due tomorrow');
  const c=R.due(s,{ymd:'2026-12-04',min:17*60,win:2},()=>({}));
  assert.equal(c[0].body,'Due tomorrow at 9:05 AM');
  const d=R.due(tk([{id:'a4',t:'D',fire:'2026-12-03T08:00',repeat:'none',due:'2026-12-05',time:'09:05'}]),{ymd:'2026-12-03',min:8*60,win:2},()=>({}));
  assert.equal(d[0].body,'Due Sat 5 Dec at 9:05 AM');
});
test('several tasks, only those in the window; works across midnight and month end',()=>{
  const s=tk([{id:'a',t:'A',fire:'2026-12-05T10:00',repeat:'none'},{id:'b',t:'B',fire:'2026-12-05T10:01',repeat:'daily'},{id:'c',t:'C',fire:'2026-12-05T11:00',repeat:'none'},
              {id:'m',t:'M',fire:'2027-01-01T00:10',repeat:'none'}]);
  EQ(tkeys(s,'2026-12-05',10*60+1),['task:a:2026-12-05T10:00','task:b:2026-12-05T10:01']);
  EQ(tkeys(s,'2027-01-01',11),['task:m:2027-01-01T00:10']);
});
test('repeat-friendly: a new fire time gives a new key; the old one stays quiet',()=>{
  const day1=tk([{id:'r',t:'R',fire:'2026-12-05T09:00',repeat:'daily'}]),day2=tk([{id:'r',t:'R',fire:'2026-12-06T09:00',repeat:'daily'}]);
  EQ(tkeys(day1,'2026-12-05',9*60),['task:r:2026-12-05T09:00']);
  EQ(tkeys(day2,'2026-12-05',9*60),[]);
  EQ(tkeys(day2,'2026-12-06',9*60),['task:r:2026-12-06T09:00']);
});
test('task reminders ignore master off, bad fire strings and a missing list',()=>{
  EQ(tkeys(tk([{id:'a',t:'A',fire:'2026-12-05T10:00'}],{on:false}),'2026-12-05',10*60),['task:a:2026-12-05T10:00']);
  EQ(tkeys(tk([{id:'a',t:'A',fire:'tomorrow'},{id:'b',t:'B'}]),'2026-12-05',10*60),[]);
  EQ(tkeys(base(),'2026-12-05',10*60),[]);
});
