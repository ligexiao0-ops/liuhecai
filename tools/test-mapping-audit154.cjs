const assert=require('node:assert/strict');
const rank=require('../rank-study125.js');
const review=require('../prediction-review.js');

const zodiac=n=>'鼠牛虎兔龙蛇马羊猴鸡狗猪'[(18-(n-1)%12)%12];
const draw={n:[1,13,25,2,14,26],t:38};

// Repeated balls of one zodiac count once in a zodiac mapping.
const z=rank.evaluate(['马','蛇'],draw,zodiac,true);
assert.deepEqual(z.zodiacHits,['马','蛇']);
assert.equal(z.seven,2);
assert.equal(z.normalCount,undefined);
assert.equal(rank.evaluate(['马'],draw,zodiac,true).specialZero,1);
assert.equal(rank.evaluate([1,13,25],draw,zodiac).normalCount,3);

// A concrete linked group requires each selected zodiac among the seven balls.
const six={n:[1,2,3,4,5,6],t:13};
assert.equal(review.score({game:'lx',pool:['马','蛇','龙','兔','虎','鼠']},six,zodiac).success,false);
assert.equal(review.score({game:'lx',pool:['马','蛇','龙','兔','虎','牛']},six,zodiac).success,true);

const record={date:'2026-12-04',issue:2026338,snapshot:{
 numbers:Array.from({length:49},(_,i)=>i+1),zodiacs:[...'鼠牛虎兔龙蛇马羊猴鸡狗猪']
},draw};
const report=rank.analyze([record],[{...record,date:'2026-12-03'}],{zod:zodiac,target:339});
assert.equal(report.conflicts,1);
assert.equal(report.rows.find(x=>x.id==='nineA').n,0);
console.log('PASS separated mapping units, linked all-hit and special zodiac, source date conflicts.');
