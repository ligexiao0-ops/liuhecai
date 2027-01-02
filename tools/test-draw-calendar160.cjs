const assert = require('node:assert/strict');
const calendar = require('../draw-calendar160.js');
const periods = require('../betting-period94.js');
const betting = require('../betting-analysis71.js');

assert.equal(calendar.nextIssue(365, '2027-01-01'), 2027001);
assert.equal(calendar.nextIssue(2026139, '2027-01-02'), 2027001);
assert.equal(calendar.recordKey(2026365), 365);
assert.equal(calendar.recordKey(2027001), 2027001);
assert.equal(calendar.label(2027001), '001');
assert.equal(calendar.periodOn('2027-01-02', [2, 4, 6]), 1);
assert.equal(calendar.periodOn('2027-01-01', [2, 4, 6]), null);
assert.equal(calendar.zodiacFor(1, '2027-01-01'), '马');
assert.equal(calendar.zodiacFor(49, '2027-02-05'), '马');
assert.equal(calendar.zodiacFor(1, '2027-02-06'), '羊');
assert.equal(calendar.validNumbers([1, 2, 3, 4, 5, 6], 6), false);

const last = {issue:2026365,period:365,result:{date:'2026-12-31'}};
const first = {issue:2027001,period:1};
const summary = {lot:'xa',periods:[last,first],latest:first};
const now = Date.parse('2026-12-31T21:36:00+08:00');
assert.equal(periods.selected(summary,{now}).period.issue,2027001);
assert.equal(periods.selected(summary,{now,pinned:2026365}).period.issue,2026365);
assert.equal(calendar.previousIssue(2027001,[last,first]),2026365);

const numbers = Array.from({length:49},(_,i)=>i+1);
const zodiacs = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
const previous = {p:1,d:'01/01',n:[1,2,3,4,5,6],t:7};
const current = {p:2027001,d:'2027-01-01',n:[7,8,9,10,11,12],t:13};
const report = betting.analyze([{...first,last:{numbers,zodiacs}}],
  [previous,current], n=>calendar.zodiacFor(n,'2027-01-01'));
assert.equal(report.items.length,1);
assert.equal(report.items[0].draw.t,13);
assert.equal(report.items[0].zodiacEligible,true);
console.log('PASS annual issue keys, lunar zodiac boundary, duplicate balls and year-specific ranking joins.');
