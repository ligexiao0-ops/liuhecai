(function(root){'use strict';
const legacyYear=2026, horseStart='2026-02-17', goatStart='2027-02-06';
const zodiacOrder=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
function day(value,year=legacyYear){
 const m=String(value||'').trim().match(/^(?:(20\d\d)[/-])?(\d{1,2})[/-](\d{1,2})(?:$|[ T])/);
 if(!m)return null;
 const date=`${m[1]||year}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`,time=Date.parse(date);
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date?date:null;
}
function validIssue(value){const n=Number(value);return Number.isInteger(n)&&n>=2025001&&n<2100000&&n%1000>=1&&n%1000<=366;}
function issue(period,date){
 const n=Number(period);
 if(validIssue(n))return n;
 const d=day(date);
 return Number.isInteger(n)&&n>=1&&n<=366?Number(d?.slice(0,4)||legacyYear)*1000+n:null;
}
function recordKey(value){return validIssue(value)?Math.floor(Number(value)/1000)===legacyYear?Number(value)%1000:Number(value):null;}
function label(period){return Number.isInteger(Number(period))&&Number(period)>0?String(Number(period)%1000).padStart(validIssue(period)?3:2,'0'):'';}
function stepDay(value,offset=0,weekdays){
 const d=new Date(value+'T00:00:00Z'),step=Math.sign(offset);
 if(!Number.isFinite(+d))return null;
 for(let i=0;i<Math.abs(offset);i++){do{d.setUTCDate(d.getUTCDate()+step);}while(weekdays?.length&&!weekdays.includes(d.getUTCDay()));}
 return d.toISOString().slice(0,10);
}
function nextIssue(value,targetDay){
 const current=issue(value),year=Number(targetDay?.slice(0,4));
 if(!current||!Number.isInteger(year))return null;
 return year===Math.floor(current/1000)?current+1:year*1000+1;
}
function isNextIssue(previous,next){
 const a=Number(previous),b=Number(next);
 return validIssue(a)&&validIssue(b)&&(b===a+1||
  a%1000>=100&&b%1000===1&&Math.floor(b/1000)===Math.floor(a/1000)+1);
}
function recordDate(row){
 const p=Number(row?.p),year=validIssue(p)?Math.floor(p/1000):legacyYear;
 const d=day(row?.d||row?.date,year);
 return d&&Number(d.slice(0,4))===year?d:null;
}
function recordIssue(row){const d=recordDate(row);return d?issue(Number(row.p),d):null;}
function recordLabel(row){const p=recordIssue(row);return p?label(recordKey(p)):label(row?.p);}
function rangeLabel(rows){return rows?.length?recordLabel(rows[0])+'~'+recordLabel(rows.at(-1))+'期':'';}
function recordsConsecutive(a,b){
 const left=recordIssue(a),right=recordIssue(b),d1=recordDate(a),d2=recordDate(b);
 if(!left||!right||!d1||!d2||d1>=d2||!isNextIssue(left,right))return false;
 if(Math.floor(left/1000)===Math.floor(right/1000))return true;
 return d1.slice(5)==='12-31'||(left===2026137&&d1==='2026-12-27'&&right===2027001&&d2==='2027-01-02');
}
// Read-only compatibility for the known daily Macau year rollover. Never infer year from a short date.
function dailyRolloverRow(lot,row){
 if(!['xa','la'].includes(lot)||Number(row?.p)!==366||row?.d!=='2027-01-01'||!validNumbers(row.n,row.t))return row;
 return {...row,p:2027001};
}
function previousIssue(value,records){
 const n=Number(value);
 if(!validIssue(n))return null;
 if(n%1000>1)return n-1;
 const last=records.filter(r=>Math.floor(Number(r.issue)/1000)===Math.floor(n/1000)-1&&
  (/^20\d\d-12-(29|30|31)$/.test(r.result?.date||'')||n===2027001&&Number(r.issue)===2026137&&day(r.result?.date)==='2026-12-27')).map(r=>Number(r.issue));
 return last.length?Math.max(...last):null;
}
function periodOn(dayValue,weekdays){
 const d=day(dayValue);
 if(!d)return null;
 if(!weekdays?.length)return Math.round((Date.parse(d)-Date.parse(d.slice(0,4)+'-01-01'))/86400000)+1;
 if(!weekdays.includes(new Date(d).getUTCDay()))return null;
 let count=0;
 for(let i=d.slice(0,4)+'-01-01';i<=d;i=stepDay(i,1))if(weekdays.includes(new Date(i).getUTCDay()))count++;
 return count;
}
// For daily Macau issues from 2027, the complete issue is the calendar-day ordinal.
// This independent canonical date prevents a stale legacy date helper from disabling valid current-year data.
// Hong Kong and legacy issues continue to use their existing schedule; no daily calendar inference.
function actionDay(period,lot,scheduleDate){
 const n=issue(period);
 if(!validIssue(n))return null;
 const year=Math.floor(n/1000),ordinal=n%1000;
 if((lot==='xa'||lot==='la')&&year>=2027){
  const canonical=stepDay(year+'-01-01',ordinal-1);
  return canonical?.startsWith(String(year)+'-')&&periodOn(canonical)===ordinal?canonical:null;
 }
 return day(scheduleDate);
}
function validNumbers(numbers,special){
 return Array.isArray(numbers)&&numbers.length===6&&new Set([...numbers,special]).size===7&&
  [...numbers,special].every(n=>Number.isInteger(n)&&n>=1&&n<=49);
}
function zodiacFor(n,date){
 const d=day(date);
 if(!Number.isInteger(n)||n<1||n>49||!d||d<horseStart||d>='2028-01-26')return null;
 const first=d<goatStart?6:7;
 return zodiacOrder[(first-(n-1)%12+12)%12];
}
const api={legacyYear,horseStart,goatStart,day,issue,recordKey,validIssue,label,recordDate,recordIssue,recordLabel,rangeLabel,recordsConsecutive,dailyRolloverRow,stepDay,nextIssue,isNextIssue,previousIssue,periodOn,actionDay,validNumbers,zodiacFor};
root.DrawCalendar160=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
