const assert=require('node:assert/strict');
const C=require('../betting-calibration149'),P=require('../betting-period94'),S=require('../betting-slots82');
const balls=Array.from({length:49},(_,i)=>i+1),lot={periods:[{issue:2026127,period:127,result:{date:'2026-12-03'}},{issue:2026128,period:128}],latest:{issue:2026128}};
const sh=t=>Date.parse(t+'+08:00');
assert.equal(P.selected(lot,{now:sh('2026-12-04T11:59:59')}).period.period,127);
assert.equal(P.selected(lot,{now:sh('2026-12-04T11:59:59'),pinned:2026128}).period.period,128);
assert.equal(P.selected(lot,{now:sh('2026-12-04T12:00:00')}).period.period,128);
assert.equal(P.selected({...lot,latest:{issue:2026127}},{now:sh('2026-12-04T11:59:59')}).held,true);
assert.equal(S.expectedDay('gc',127,'12/02',sh('2026-12-03T22:00:00')),null);
S.setHongKongDates({2026127:'2026-12-03'});
assert.equal(S.expectedDay('gc',127,'12/02',sh('2026-12-05T00:00:00')),'2026-12-03');
const row=i=>{
 const date=new Date(Date.UTC(2026,9,i)).toISOString().slice(0,10);
 const rank=(time,numbers=balls)=>({numbers,collectedAt:date+'T'+time+'+08:00',websiteUpdatedAt:date+' '+time});
 return {issue:2026200+i,period:200+i,result:{date,n:[43,44,45,46,47,48],t:49},changeWindows:{
  date,baseline:rank('21:00:06'),early:rank('21:12:06',balls.slice().reverse()),last:rank('21:27:06',balls.slice().reverse())
 }};
};
const history=Array.from({length:24},(_,i)=>row(i+1));
assert.equal(C.analyze(history.slice(1),'z3',225).weight,1);
assert.equal(C.analyze(history,'z3',225).weight,.5);
assert.equal(C.analyze(history,'te',225).weight,.5);
assert.equal(C.analyze(history,'lx',225),null);
const incomplete=row(1);incomplete.changeWindows.early={...incomplete.changeWindows.early,collectedAt:'2026-09-30T21:12:06+08:00'};
assert.equal(C.analyze([incomplete,...history.slice(1)],'te',225).early.n,23);
assert.equal(C.analyze(history,'te',224).early.n,23);
assert.equal(C.analyze(history,'te',225,[{p:201,d:'10/01',n:[43,44,45,46,47,48],t:2}]).early.n,23);
assert.equal(C.analyze(history,'te',225,[{p:201,d:'10/02',n:[43,44,45,46,47,48],t:49}]).early.n,23);
console.log('PASS exact noon, confirmed/unknown HK dates, independent normal vs special calibration, historical cutoff, date/draw conflicts and minimum sample.');
