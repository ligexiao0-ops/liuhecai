const assert=require('node:assert/strict');
global.BettingSlots82=require('../betting-slots82.js');
global.BettingAnalysis71=require('../betting-analysis71.js');
const T=require('../betting-timeline134.js'),E=require('../betting-evidence155.js'),M=require('../applied-model137.js'),L=require('../betting-live85.js');
const animals=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'],zod=n=>animals[(6-(n-1)%12+12)%12];
const numbers=Array.from({length:49},(_,i)=>i+1);
const shift=(a,k)=>a.slice(k).concat(a.slice(0,k));
const day1='2026-12-06',day2='2026-12-07';
const rank=(day,slot,amountShift=0,change=false)=>{
 const stamp=day+'T'+slot+':12+08:00';
 return {id:stamp,numbers:shift(numbers,amountShift).map((n,i)=>({n,money:500-i})),zodiacs:shift(animals,amountShift%12).map((z,i)=>({z,money:100-i})),
  collectedAt:new Date(stamp).toISOString(),...(change?{captureKind:'change'}:{scheduledAt:day+'T'+slot+':00+08:00'}),
  websiteUpdatedAt:day+' 20:00:00',resultSeenAtCollection:false};
};
const before={issue:2026340,period:340,result:{date:day1,n:[1,2,3,13,15,32],t:7},timeSlots:{'21:00':rank(day1,'21:00')}};
const after={issue:2026341,period:341,result:{date:day2,n:[6,18,30,11,23,35],t:49},timeSlots:{'21:00':rank(day2,'21:00'),'21:30':rank(day2,'21:30',5),'21:35':rank(day2,'21:35',6)}};
const raw=(source,row,slots)=>({lot:'xa',sourceId:source,issue:row.issue,snapshots:slots.map(([day,slot,j])=>rank(day,slot,j,true))});
const aRaw=raw('A',after,[[day2,'21:03',1],[day2,'21:12',2],[day1,'21:15',3],[day2,'21:18',4]]);
const bRaw=raw('B',after,[[day2,'21:06',3]]);
const aPrev=raw('A',before,[[day1,'21:03',1]]);
const data=['A','B'].map((source,i)=>({lot:'xa',sourceId:source,periods:[before,after],raw:i?bRaw:aRaw,previousRaw:i?null:aPrev}));
for(const kind of ['number','zodiac']){
 const model=T.build({periods:[before,after],raw:aRaw,previousRaw:aPrev,issue:after.issue,kind,zod,lot:'xa',source:'A'});
 const slots=model.columns.map(c=>c.slot);
 assert.deepEqual(slots.slice(-5),['21:00','21:03','21:12','21:30','21:35']);
 assert.equal(model.columns.find(c=>c.slot==='21:03').rows.length,kind==='number'?49:12);
 assert.equal(model.columns.find(c=>c.slot==='21:03').snapshot.websiteUpdatedAt,day2+' 20:00:00');
 assert.ok(model.columns.find(c=>c.slot==='21:03').pool?.length);
 assert.equal(model.columns.find(c=>c.slot==='21:12').pool,null);
}
const current=E.markets(data,{lot:'xa',period:341,zod,draws:[]});
assert.deepEqual(current.stations.map(x=>[x.latestSlot,x.mappedSlot]),[['21:12','21:03'],['21:06','21:00']]);
const signal=E.signals(current.stations,current.prior.draw,'z3',zod);
assert.equal(signal.top[0].length,5);
assert.equal(signal.top[1].length,5);
assert.deepEqual(signal.pools.mappedBoth,[1,2,3,13,15,32,7]);
const z=E.signals(current.stations,current.prior.draw,'lx',zod);
assert.ok(z.pools.mappedBoth.length<signal.pools.mappedBoth.length);
assert.ok(z.pools.mappedBoth.every(v=>animals.includes(v)));
const blocked=M.chooseLinked(animals,1,group=>group.includes('虎')&&!group.includes('鼠'),3);
assert.equal(blocked[0].length,3);
assert.ok(blocked[0].includes('虎')&&!blocked[0].includes('鼠'));
const cmp=L.comparison(rank(day2,'21:00'),rank(day2,'21:03',1,true));
assert.equal(cmp.number.ranks,49);
assert.equal(cmp.zodiac.ranks,12);
assert.equal(cmp.sameClock,true);
(async()=>{
 const calls=[];
 const reader=L.create({fetch:async url=>{
  calls.push(url);
  if(url.includes('railway.app'))return {ok:false,status:502,json:async()=>({error:'连接超时'})};
  return {ok:true,json:async()=>({lot:'xa',issue:after.issue,period:341,sourceId:'B',snapshot:rank(day2,'21:12')})};
 }});
 assert.equal((await reader.read('xa','B')).sourceId,'B');
 assert.equal(calls.length,2);
 assert.ok(calls.every(u=>u.endsWith('/b-latest?lot=xa&fresh=1')));
 console.log('PASS dynamic columns, raw same-day matching, independent station clocks, zodiacs vs numbers, group constraints, direct refresh and timestamp/rank distinction.');
})().catch(e=>{console.error(e);process.exitCode=1});
