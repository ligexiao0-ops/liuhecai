(function(root){'use strict';
const slots=['19:00','19:30','20:00','20:30','21:00','21:30','21:35'];
const analysisSlots=slots.filter(slot=>slot<='21:00');
// HKJC 27 Dec 2026 announcement cancels Dec 29/31 draws; next Jan 2, 2027.
const hkDates=new Map([[2026125,'2026-11-28'],[2027001,'2027-01-02']]);
function day(value,year=2026){
 const text=String(value||''),full=text.match(/^\d{4}-\d\d-\d\d/)?.[0],short=text.match(/^(\d\d)\/(\d\d)$/);
 return full||(short?year+'-'+short[1]+'-'+short[2]:null);
}
function chinaDay(now=Date.now()){return new Date(now+28800000).toISOString().slice(0,10);}
function setHongKongDates(dates){
 for(const [issue,value] of Object.entries(dates||{})){
  if(/^20\d{5}$/.test(issue)&&/^\d{4}-\d\d-\d\d$/.test(value)&&value.slice(0,4)===issue.slice(0,4))hkDates.set(Number(issue),value);
 }
}
function expectedDay(lot,period,estimated,now=Date.now()){
 const date=day(estimated);
 if(lot!=='gc')return date;
 return confirmedHongKongDay(period)||(date&&date>=chinaDay(now)?date:null);
}
function confirmedHongKongDay(period){const p=Number(period);return hkDates.get(p>1000?p:2026000+p)||null;}
function confirmedHongKongPeriod(date){
 for(const [issue,known] of hkDates)if(known===date)return issue>=2027001?issue:issue%1000;
 return null;
}
function initialBoard159(s){
 if(!s)return false;
 return !!s.initialBoard159||s.numbers?.length===49&&s.numbers.every(x=>x?.money===0)||
  s.zodiacAmounts?.length===12&&s.zodiacAmounts.every(x=>x?.money===0);
}
function observedOn(s,date){
 const collected=Date.parse(s?.collectedAt),updated=String(s?.websiteUpdatedAt||'');
 return !!date&&Number.isFinite(collected)&&collected<=Date.now()&&chinaDay(collected)===date&&(!updated||!day(updated)||day(updated)===date);
}
function extract(record){const result={},dates=(record?.observations||[]).map(o=>o.scheduledAt?.slice(0,10)).filter(Boolean).sort(),day=record?.result?.date?.slice(0,10)||dates.at(-1);for(const o of record?.observations||[]){if(o.scheduledAt?.slice(0,10)!==day)continue;const key=o.scheduledAt?.slice(11,16),delay=(Date.parse(o.collectedAt)-Date.parse(o.scheduledAt))/1000;if(!slots.includes(key)||!Number.isFinite(delay)||delay<0||delay>60)continue;const date=new Date(Date.parse(o.collectedAt)+8*3600000).toISOString().slice(0,10);if(date!==o.scheduledAt.slice(0,10))continue;if(key==='21:35'?o.phase!=='final':o.phase!=='evening')continue;const s=record.snapshots?.find(s=>s.id===o.snapshotId);if(!s)continue;const snap={...s,numbers:s.numbers.map(x=>typeof x==='number'?x:x.n),zodiacs:s.zodiacs.map(x=>typeof x==='string'?x:x.z),collectedAt:o.collectedAt,scheduledAt:o.scheduledAt,zodiacAmounts:s.zodiacs.filter(x=>typeof x!=='string'),resultSeenAtCollection:!!o.resultSeen};if(!result[key]||Date.parse(snap.collectedAt)<Date.parse(result[key].collectedAt))result[key]=snap;}return result;}
function reports(periods,manual,zod,B,{target,targetDay}={}){return analysisSlots.map(slot=>{
 const unique=[...new Map(periods.map(p=>[String(p.issue),p])).values()],counts={total:unique.length,duplicateRows:periods.length-unique.length,missing:0,invalid:0,late:0,postResult:0,dateMismatch:0};const eligible=[];
 const drawDays=new Map((manual||[]).map(r=>[Number(r.p)>1000?Number(r.p):2026000+Number(r.p),day(r.date||r.d)]));
 for(const p of unique){
  const snap=p.timeSlots?.[slot];if(!snap){counts.missing++;continue;}if(initialBoard159(snap)||!B.validRanks(snap)){counts.invalid++;continue;}
  const delay=Date.parse(snap.collectedAt)-Date.parse(snap.scheduledAt);
  if(!Number.isFinite(delay)||delay<0||delay>60000||snap.scheduledAt?.slice(11,16)!==slot){counts.late++;continue;}
  if(snap.resultSeenAtCollection){counts.postResult++;continue;}
  const collectedDay=day(snap.scheduledAt),local=drawDays.get(Number(p.issue)),remote=day(p.result?.date);
  const expected=remote||local||(Number(p.issue)===(Number(target)>1000?Number(target):2026000+Number(target))?targetDay:null)||collectedDay;
  if(!observedOn(snap,expected)||local&&remote&&local!==remote){counts.dateMismatch++;continue;}
  eligible.push(p);
 }
 const preview=B.analyze(eligible.map(p=>({...p,last:p.timeSlots[slot]})),manual,zod,{mode:'final'}),wrong=new Set(preview.items.filter(r=>!r.date||r.date!==r.snapshot.scheduledAt?.slice(0,10)).map(r=>String(r.issue)));counts.dateMismatch+=wrong.size;
 const valid=eligible.filter(p=>!wrong.has(String(p.issue))),r=B.analyze(valid.map(p=>({...p,last:p.timeSlots[slot]})),manual,zod,{mode:'final'});
 counts.matched=r.items.length;counts.pending=r.pending.length;counts.conflicts=r.conflicts.length;counts.invalid+=r.invalid.length;
 return {slot,observer:false,captured:valid.length,missing:unique.length-valid.length,dateMismatch:counts.dateMismatch,counts,report:r};
 });}


function commonIssues(series,key=row=>Number(row.issue)){
 if(!series.length)return new Set();
 const [first,...rest]=series.map(rows=>new Set(rows.map(key)));
 return new Set([...first].filter(issue=>rest.every(issues=>issues.has(issue))));
}

root.BettingSlots82={slots,analysisSlots,commonIssues,extract,reports,day,chinaDay,expectedDay,confirmedHongKongDay,confirmedHongKongPeriod,setHongKongDates,observedOn,initialBoard159};if(typeof module!=='undefined')module.exports=root.BettingSlots82;
})(typeof window==='undefined'?globalThis:window);
