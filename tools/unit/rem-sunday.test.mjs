/* Sunday review push (8 PM) and the pace-based protein reminder, through the real RemCore */
import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../../app/reminders-core.js',import.meta.url),'utf8'),ctx);
const R=ctx.RemCore;
const SUN='2026-12-13';
const sunrev=d=>({id:'sunrev-'+d,t:'Your week in review is ready',fire:d+'T20:00',repeat:'none',due:'',time:'',head:'Your week in review is ready',body:'Open Today for your Sunday review.',url:'./#go=sunday'});
const sched=(o={})=>({on:true,dayEnd:4,items:[],tasks:[sunrev(SUN),sunrev('2026-12-20')],...o});
test('8 PM preview: the Sunday review push is due at 20:00 Sunday, once, with its own title and the Sunday link',()=>{
  const d=R.due(sched(),{ymd:SUN,min:20*60+1,win:2},()=>({}));
  assert.equal(d.length,1);
  assert.equal(d[0].key,'task:sunrev-'+SUN+':'+SUN+'T20:00');
  assert.equal(d[0].title,'Your week in review is ready');
  assert.equal(d[0].body,'Open Today for your Sunday review.');
  assert.equal(d[0].url,'./#go=sunday');
  /* the cloud function's 5-minute window sees it exactly once */
  const hits=[];for(let m=19*60+50;m<=20*60+20;m+=5)hits.push(...R.due(sched(),{ymd:SUN,min:m,win:5},()=>({})));
  assert.equal(hits.length,1);
});
test('8 PM preview: not before 8 PM, not on other days, and it fires even with daily reminders off',()=>{
  assert.equal(R.due(sched(),{ymd:SUN,min:19*60+59,win:2},()=>({})).length,0);
  assert.equal(R.due(sched(),{ymd:'2026-12-14',min:20*60+1,win:2},()=>({})).length,0);
  assert.equal(R.due(sched({on:false}),{ymd:SUN,min:20*60+1,win:2},()=>({})).length,1);
  assert.equal(R.due(sched(),{ymd:'2026-12-20',min:20*60,win:2},()=>({}))[0].key,'task:sunrev-2026-12-20:2026-12-20T20:00');
});
test('ordinary tasks keep the "Reminder:" title and drop unsafe links',()=>{
  const s={on:true,items:[],tasks:[{id:'a',t:'Call bank',fire:'2026-12-10T09:00',due:'2026-12-10',time:'09:00'},{id:'b',t:'x',fire:'2026-12-10T09:00',url:'https://evil.example'}]};
  const d=R.due(s,{ymd:'2026-12-10',min:9*60+1,win:2},()=>({}));
  assert.equal(d[0].title,'Reminder: Call bank');assert.match(d[0].body,/Due today at 9:00 AM/);assert.equal(d[0].url,undefined);
  assert.equal(d[1].url,undefined);
});
const prot=(o={})=>({on:true,dayEnd:4,items:[],protein:{on:true,time:'17:30',target:150,wake:'07:00',bed:'00:30',...o}});
test('protein at 17:30: pace-based text when behind (wake 7:00, bed 0:30: 60% of the day, pace 90 g)',()=>{
  const d=R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:70}));
  assert.equal(d.length,1);
  assert.equal(d[0].title,'Protein 70 of 150 g · 20 behind pace');
  assert.equal(d[0].body,'80 g to go today.');
  assert.equal(d[0].key,'protein:2026-12-10');
});
test('protein: no push when on or ahead of pace, or within 5 g of it',()=>{
  assert.equal(R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:90})).length,0);
  assert.equal(R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:86})).length,0);
  assert.equal(R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:120})).length,0);
  assert.equal(R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:150})).length,0);
  assert.equal(R.due(prot(),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:84})).length,1);
});
test('protein: programme times (wake 6:05, bed 22:30) and a time past midnight cap pace at the target',()=>{
  const d=R.due(prot({wake:'06:05',bed:'22:30'}),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:70}));
  /* (1050-365)/(1350-365) = 0.695 -> pace 104, 34 behind */
  assert.equal(d[0].title,'Protein 70 of 150 g · 34 behind pace');
  const late=R.due(prot({time:'23:30',wake:'06:05',bed:'22:30'}),{ymd:'2026-12-10',min:23*60+30,win:2},()=>({protein:100}));
  assert.equal(late[0].title,'Protein 100 of 150 g · 50 behind pace');
});
test('protein: without wake and bed the older below-target check still works',()=>{
  const d=R.due(prot({wake:undefined,bed:undefined}),{ymd:'2026-12-10',min:17*60+30,win:2},()=>({protein:140}));
  assert.equal(d[0].title,'Protein check');
});
