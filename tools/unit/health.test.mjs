import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../../app/health-core.js',import.meta.url),'utf8'),ctx);
const H=ctx.HealthCore;
const plain=o=>JSON.parse(JSON.stringify(o));
test('numbers: thousands commas, decimals, units, junk',()=>{
  assert.equal(H.num('8,123'),8123);assert.equal(H.num('7.5'),7.5);assert.equal(H.num('1,23,456'),123456);
  assert.equal(H.num('62 count/min'),62);assert.equal(H.num('7,5'),7.5);assert.equal(H.num(''),null);assert.equal(H.num('abc'),null);assert.equal(H.num(12),12);assert.equal(H.num(NaN),null);assert.equal(H.num(null),null);
});
test('flat shape with strings and sleepHours becomes one day',()=>{
  const r=H.normalize({date:'2026-12-01',steps:'8,123',sleepHours:'7.5',restHR:'58',activeKcal:'430.4',weight:'69.8 kg'});
  assert.deepEqual(plain(r),{days:[{date:'2026-12-01',steps:8123,sleepMin:450,restHR:58,activeKcal:430.4,weight:69.8}],workouts:[]});
});
test('sleepMin wins over sleepHours; empty values are left out',()=>{
  const r=H.normalize({date:'2026-12-01T00:00:00+05:30',steps:'',sleepMin:'440',sleepHours:'9',weight:''});
  assert.deepEqual(plain(r.days),[{date:'2026-12-01',sleepMin:440}]);
});
test('dashboard shape: days and workouts',()=>{
  const r=H.normalize({days:[{date:'2026-12-01',steps:100},{date:'bad'}],workouts:[{type:'Running',start:'2026-12-01T07:00:00+05:30',min:'32',km:'5.2',kcal:'300'},{type:'x'}]});
  assert.equal(r.days.length,1);assert.deepEqual(plain(r.workouts),[{type:'Running',start:'2026-12-01T07:00:00+05:30',min:32,km:5.2,kcal:300}]);
});
test('no usable day gives nothing; non-objects are safe',()=>{
  assert.equal(H.normalize({foo:5}).days.length,0);assert.equal(H.normalize(null).days.length,0);assert.equal(H.normalize([1]).days.length,0);
});

const NOW=Date.parse('2026-12-02T10:30:00+05:30');
const one=(b)=>plain(H.normalize(b,NOW).days[0]);
test('keys are case/space/underscore-insensitive',()=>{
  assert.deepEqual(one({Date:'2026-12-01',Steps:'100',SleepMin:'400',RestHR:'55',ActiveKcal:'9',WEIGHT:'70'}),{date:'2026-12-01',steps:100,sleepMin:400,restHR:55,activeKcal:9,weight:70});
  assert.deepEqual(one({date:'2026-12-01','sleep min':'400',rest_hr:'51','Sleep Hours':'8'}),{date:'2026-12-01',sleepMin:400,restHR:51});
  assert.equal(one({date:'2026-12-01',Sleep_Hours:'7.5'}).sleepMin,450);
});
test('date formats resolve to Asia/Kolkata calendar date',()=>{
  const d=v=>one({date:v,steps:1}).date;
  assert.equal(d('2026-12-01'),'2026-12-01');
  assert.equal(d('2026-12-01T16:04:00+05:30'),'2026-12-01');
  assert.equal(d('2026-11-30T20:00:00Z'),'2026-12-01');
  assert.equal(d('2026-12-01T20:00:00Z'),'2026-12-02');
  assert.equal(d('1 Dec 2026 at 4:04 PM'),'2026-12-01');
  assert.equal(d('Dec 1, 2026 at 16:04'),'2026-12-01');
  assert.equal(d('01/12/2026'),'2026-12-01');
  assert.equal(d('1 December 2026'),'2026-12-01');
});
test('missing or unparseable date defaults to yesterday in Kolkata',()=>{
  assert.equal(one({steps:5}).date,'2026-12-01');
  assert.equal(one({date:'garbage',steps:5}).date,'2026-12-01');
  assert.equal(one({date:'',steps:5}).date,'2026-12-01');
  assert.equal(plain(H.normalize({steps:5},Date.parse('2026-12-01T20:00:00Z'))).days[0].date,'2026-12-01');
  assert.equal(H.normalize({days:[{steps:7}]},NOW).days[0].date,'2026-12-01');
});
test('numbers with units',()=>{
  const r=one({date:'2026-12-01',steps:'8,123 steps',restHR:'52 count/min',weight:'69.8 kg'});
  assert.deepEqual(r,{date:'2026-12-01',steps:8123,restHR:52,weight:69.8});
});
test('sleepMin conversions',()=>{
  const s=v=>one({date:'2026-12-01',sleepMin:v}).sleepMin;
  assert.equal(s('7 hr 24 min'),444);assert.equal(s('444 min'),444);assert.equal(s('7.4 hr'),444);assert.equal(s('26640 s'),444);
  assert.equal(s('26640'),444);assert.equal(s(26640),444);assert.equal(s('7.4'),444);assert.equal(s(8),480);assert.equal(s('444'),444);assert.equal(s('1440'),1440);
});
test('restHR takes the first sample from arrays or strings',()=>{
  assert.equal(one({date:'2026-12-01',restHR:[52,54,55]}).restHR,52);
  assert.equal(one({date:'2026-12-01',restHR:['52 count/min','54']}).restHR,52);
  assert.equal(one({date:'2026-12-01',restHR:'52, 54, 55'}).restHR,52);
  assert.equal(one({date:'2026-12-01',restHR:'52,54,55'}).restHR,52);
});
test('stepsToday becomes today\'s entry; yesterday keeps sleep only',()=>{
  const r=plain(H.normalize({date:'2026-12-01',steps:8123,sleepMin:354,stepsToday:4512},NOW));
  assert.deepEqual(r.days,[{date:'2026-12-01',sleepMin:354},{date:'2026-12-02',steps:4512}]);
});
test('stepsToday accepts strings, drops a day left with only a date',()=>{
  assert.deepEqual(plain(H.normalize({date:'2026-12-01',steps:'8,123',stepsToday:'4,512'},NOW).days),[{date:'2026-12-02',steps:4512}]);
  assert.deepEqual(plain(H.normalize({days:[{date:'2026-12-01',steps:9,sleepMin:300,'steps today':'0'}]},NOW).days),[{date:'2026-12-01',sleepMin:300},{date:'2026-12-02',steps:0}]);
});
test('stepsToday merges when the day is already today',()=>{
  const r=plain(H.normalize({date:'2026-12-02',steps:9999,sleepMin:400,stepsToday:3000},NOW));
  assert.deepEqual(r.days,[{date:'2026-12-02',sleepMin:400,steps:3000}]);
});
test('unusable stepsToday is ignored and steps stay',()=>{
  assert.deepEqual(plain(H.normalize({date:'2026-12-01',steps:8123,stepsToday:'abc'},NOW).days),[{date:'2026-12-01',steps:8123}]);
  assert.deepEqual(plain(H.normalize({date:'2026-12-01',steps:8123,stepsToday:200000},NOW).days),[{date:'2026-12-01',steps:8123}]);
});
test('absent stepsToday leaves the day unchanged',()=>{
  assert.deepEqual(plain(H.normalize({date:'2026-12-01',steps:8123,sleepMin:354},NOW).days),[{date:'2026-12-01',steps:8123,sleepMin:354}]);
});
