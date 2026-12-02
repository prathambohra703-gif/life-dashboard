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
  assert.equal(H.normalize({steps:5}).days.length,0);assert.equal(H.normalize(null).days.length,0);assert.equal(H.normalize([1]).days.length,0);
});
