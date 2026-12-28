const assert = require('node:assert/strict');
const calendar = require('../draw-calendar160.js');
const {analyze} = require('../coverage-study162.js');

const prior = Array.from({length:6},(_,i)=>({
  p: 181+i, d: calendar.stepDay('2026-06-30',i), n: [1,2,3,4,5,6], t: 7
}));
const draw = {p:187,d:'2026-07-06',n:[8,9,10,11,12,13],t:1};
const report = analyze(prior.concat(draw),calendar);
const byKey = key=>report.items.find(x=>x.rule.key===key);
assert.equal(report.n,1);
assert.equal(byKey('unseen').total.hit,6);
assert.equal(byKey('unseen').total.size,42);
assert.equal(byKey('repeated').total.hit,0,'特码不可计为正码覆盖');
assert.equal(byKey('active').total.hit,1,'生肖按七码，重复生肖只计一次');
assert.ok(report.items.every(x=>x.signal===0),'单期不能认证规律');
assert.equal(analyze(prior.slice(1).concat(draw),calendar).n,0,'缺期不得拼出六期窗口');
assert.equal(analyze(prior.concat({...draw,t:8}),calendar).n,0,'重复开奖号不得进入分母');
assert.equal(analyze(prior.concat(draw,{...draw,t:2}),calendar).n,0,'冲突期不得进入分母');

const rollover = prior.map((r,i)=>({...r,p:360+i,d:calendar.stepDay('2026-12-26',i)}));
assert.equal(analyze(rollover.concat({...draw,p:2027001,d:'2027-01-01'}),calendar).n,1);
console.log('PASS six-draw windows, actual normal balls, unique zodiac coverage, annual reset and gap rejection.');
