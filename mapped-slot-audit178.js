(function(root){'use strict';
const slots=['19:00','19:30','20:00','20:30','21:00','21:30'],balls=Array.from({length:49},(_,i)=>i+1),uniq=a=>[...new Set(a)],choose=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r*=((n-i+1)/i);return r;},cov=k=>[3,4,5,6].reduce((s,i)=>s+choose(k,i)*choose(49-k,6-i),0)/choose(49,6);
const validDraw=d=>Array.isArray(d?.n)&&d.n.length===6&&uniq([...d.n,d.t]).length===7&&[...d.n,d.t].every(n=>balls.includes(n))&&/^20\d\d-\d\d-\d\d$/.test(d.date);
const signature=d=>JSON.stringify([d.date,d.n.slice().sort((a,b)=>a-b),d.t]);
function ranked(list){if(!Array.isArray(list))return [];if(list.every(x=>typeof x==='number'))return list.slice();if(list.every(x=>Number.isFinite(x?.money))&&list.every((x,i)=>!i||list[i-1].money>=x.money))return list.map(x=>x.n);if(list.every(x=>Number.isInteger(x?.rank))&&uniq(list.map(x=>x.rank)).length===49&&list.every(x=>x.rank>=1&&x.rank<=49))return list.slice().sort((x,y)=>x.rank-y.rank).map(x=>x.n);return []; }
function readSlot(p,slot){
 const s=p?.timeSlots?.[slot];if(!s)return {reason:'缺档'};
 const local=x=>new Date(Date.parse(x)+28800000).toISOString().slice(0,16);
 const at=Date.parse(s.collectedAt),sched=Date.parse(s.scheduledAt);
 if(s.resultSeenAtCollection!==false||s.reviewOnly||s.historicalRead||s.timestampPrecision==='posthoc')return {reason:'非开奖前留档'};
 if(!Number.isFinite(at)||!Number.isFinite(sched)||at<sched||at-sched>60000||!s.scheduledAt.endsWith('+08:00')||local(s.scheduledAt)!==p.result.date+'T'+slot||local(s.collectedAt)!==p.result.date+'T'+slot)return {reason:'非同日准点'};
 if(!s.websiteUpdatedAt||s.websiteUpdatedAt.slice(0,10)!==p.result.date||s.initialBoard159)return {reason:'旧榜/初始化'};
 const nums=ranked(s.numbers);
 if(nums.length!==49||uniq(nums).length!==49||!nums.every(n=>balls.includes(n)))return {reason:'榜单不完整'};
 if(s.numbers.every(x=>typeof x==='object'&&x.money===0))return {reason:'初始化'};
 return {nums};
}
function early(data,other,rawByIssue){
 const periods=(data?.periods||[]).filter(p=>validDraw(p.result)),byIssue=new Map(periods.map(p=>[+p.issue,p]));
 const otherDraws=new Map((other?.periods||[]).filter(p=>validDraw(p.result)).map(p=>[+p.issue,p.result]));
 const hasConflict=p=>otherDraws.has(+p.issue)&&signature(p.result)!==signature(otherDraws.get(+p.issue));
 let rows=[],missing=0,read=0;
 const priorByDate=(p,raw)=>{
  const out=new Map();if(!raw||Number(raw.issue)!==Number(p.issue)||raw.lot!==data.lot||data.sourceId==='B'&&raw.sourceId!=='B')return out;
  for(const o of raw.observations||[]){if(o.resultSeen!==false||o.phase!=='change')continue;
   const at=Date.parse(o.collectedAt);if(!Number.isFinite(at))continue;const local=new Date(at+28800000).toISOString().slice(0,16),slot=local.slice(11);
   if(local.slice(0,10)!==p.result.date||slot<='21:00'||slot>'21:15')continue;
   const snap=raw.snapshots?.find(s=>s.id===o.snapshotId);if(!snap||snap.resultSeenAtCollection!==false||snap.historicalRead||snap.reviewOnly||snap.initialBoard159||snap.websiteUpdatedAt?.slice(0,10)!==p.result.date||Date.parse(snap.collectedAt)!==at)continue;
   const ranks=ranked(snap.numbers);if(ranks.length!==49||uniq(ranks).length!==49||!ranks.every(n=>balls.includes(n)))continue;
   if(!out.has(slot))out.set(slot,ranks);
  }return out;
 };
 const byRank=new Map(periods.map(p=>[+p.issue,priorByDate(p,rawByIssue(+p.issue))]));for(const p of periods){
  const prev=byIssue.get(root.DrawCalendar160?.previousIssue(+p.issue,periods)??+p.issue-1);if(!prev||hasConflict(p)||hasConflict(prev)||prev.result.date>=p.result.date)continue;
  const now=byRank.get(+p.issue),before=byRank.get(+prev.issue);for(const [minute,ranks] of now){read++;if(!before.has(minute)){missing++;continue;}const old=before.get(minute),pool=uniq(prev.result.n.concat(prev.result.t).map(n=>ranks[old.indexOf(n)]));const hits=p.result.n.filter(n=>pool.includes(n)).length;rows.push({issue:+p.issue,minute,hits,special:pool.includes(p.result.t),width:pool.length,full:hits>=3});}
 }
 return {rows,read,missing,periods:uniq(rows.map(x=>x.issue)).length};
}
function audit(data,other){ data=data||{};
 const periods=(data.periods||[]).filter(p=>validDraw(p.result)&&Number(p.issue)%1000===Number(p.period)&&Math.floor(Number(p.issue)/1000)===Number(p.result.date.slice(0,4))),map=new Map(periods.map(p=>[Number(p.issue),p])),otherMap=new Map((other?.periods||[]).filter(p=>validDraw(p.result)).map(p=>[Number(p.issue),p]));
 const conflict=p=>otherMap.has(+p.issue)&&signature(p.result)!==signature(otherMap.get(+p.issue).result),all=[];
 for(const slot of slots){const rows=[],missing={};function bad(reason){missing[reason]=(missing[reason]||0)+1;}
 for(const p of periods){const prev=map.get(root.DrawCalendar160?.previousIssue(Number(p.issue),periods)??Number(p.issue)-1);if(!prev){bad('缺上期');continue;}if(conflict(p)||conflict(prev)){bad('开奖冲突');continue;}if(prev.result.date>=p.result.date){bad('期序冲突');continue;}
 const a=readSlot(prev,slot),b=readSlot(p,slot);if(!b.nums){bad('本期'+b.reason);continue;}if(!a.nums){bad('上期'+a.reason);continue;}
 const pool=uniq(prev.result.n.concat(prev.result.t).map(n=>b.nums[a.nums.indexOf(n)])),single=b.nums[a.nums.indexOf(prev.result.t)],hits=p.result.n.filter(n=>pool.includes(n)).length,full=hits>=3;
 rows.push({issue:+p.issue,previous:+prev.issue,date:p.result.date,poolSize:pool.length,hits,full,special:pool.includes(p.result.t),single:single===p.result.t,baseline:cov(pool.length),specialBaseline:pool.length/49});
 }
 const n=rows.length,avg=k=>n?rows.reduce((s,r)=>s+r[k],0)/n:null;all.push({slot,settled:periods.length,n,missing,width:avg('poolSize'),full:rows.filter(x=>x.full).length,special:rows.filter(x=>x.special).length,single:rows.filter(x=>x.single).length,baseline:avg('baseline'),specialBaseline:avg('specialBaseline'),rows});
 }return all;
}
const pct=x=>x==null?'—':(x*100).toFixed(1)+'%',esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const earlyHistory20261230={"xa-A":{"21:09":{"n":4,"full":0,"special":2},"21:03":{"n":3,"full":0,"special":1},"21:07":{"n":3,"full":0,"special":0}},"xa-B":{"21:01":{"n":8,"full":0,"special":1}},"gc-A":{"21:06":{"n":1,"full":0,"special":1},"21:09":{"n":2,"full":0,"special":0}},"gc-B":{"21:03":{"n":1,"full":0,"special":1},"21:01":{"n":1,"full":0,"special":0}}};
function earlySummary(lot,source){const groups=earlyHistory20261230[lot+'-'+source];if(!groups)return '<p>21点零几分变榜须另有两期同分钟原档，当前未取得。</p>';return '<details><summary>21:01–21:15 临时变榜原档复核（截至2026-12-30）</summary><p>只计同站、前后两期同一分钟真实变榜，不用邻近时间补档；以下为当日已核对原档的固定历史小样本。</p>'+Object.entries(groups).sort().map(([slot,x])=>'<p>'+esc(slot)+'：'+x.n+'组有效配对；三中三 '+x.full+'/'+x.n+'；特码覆盖 '+x.special+'/'+x.n+'</p>').join('')+'</details>';}
function panel(data,other,source='A',rawByIssue=null){
 data=data||{};const earlyData=typeof rawByIssue==='function'?early(data,other,rawByIssue):null;const extra=earlyData?'<h4>21:01–21:15临时变榜 · 同一分钟实采</h4><p>仅统计当前已读取的原档，不用邻近时间补齐；跨期同分钟完整配对 '+earlyData.rows.length+'次／'+earlyData.periods+'期，已读取但缺上期原档 '+earlyData.missing+'次。七码三中三 '+earlyData.rows.filter(r=>r.full).length+'/'+earlyData.rows.length+'，特码覆盖 '+earlyData.rows.filter(r=>r.special).length+'/'+earlyData.rows.length+'。</p>':earlySummary(data.lot,source);
 const all=audit(data,other),lot=data.lot==='xa'?'新澳':data.lot==='gc'?'港彩':data.lot==='la'?'老澳':'当前彩种';
 const common=all[0].rows.map(r=>r.issue).filter(i=>all.every(t=>t.rows.some(r=>r.issue===i)));
 return '<section class="card" aria-label="固定时间历史映射复盘" style="max-width:100%;overflow-wrap:anywhere"><h3>历史复盘 · '+lot+' '+esc(source)+'站</h3><p>上期开奖七球在上期同站同刻的49码名次，映射本期同名次七码。固定时点是实际采集窗口，不等于源站标注更新时间。21:30栏单列仅限原档明示采时未见开奖，开奖结果实际发布时间不可独立证明，故仅供收尾历史核对。21:35不参与。</p><p>只计两期均有合法开奖前留档；缺档不记失败，也不补数据。完整三中三＝七码范围含至少三个正码；不是单组三码必中。特码范围命中另计。</p>'+all.map(t=>'<article style="border:1px solid #d9e1eb;border-radius:7px;padding:8px;margin:8px 0"><b>'+t.slot+'</b> · '+t.n+'期可配对／'+t.settled+'期已结算<br>七码范围完整三中三：'+t.full+'/'+t.n+'（'+pct(t.n?t.full/t.n:null)+'），同范围随机基准 '+pct(t.baseline)+'<br>特码覆盖：'+t.special+'/'+t.n+'（'+pct(t.n?t.special/t.n:null)+'），随机 '+pct(t.specialBaseline)+'<br>特码单名次：'+t.single+'/'+t.n+'；基准 '+pct(1/49)+'<br>未计 '+(t.settled-t.n)+'期：'+esc(Object.entries(t.missing).map(([a,b])=>a+b+'期').join('、')||'无')+'<details><summary>同一批六时点均具备的 '+common.length+'期</summary>三中三 '+t.rows.filter(r=>common.includes(r.issue)&&r.full).length+'，特码覆盖 '+t.rows.filter(r=>common.includes(r.issue)&&r.special).length+'</details></article>').join('')+extra+'<small>以上只有历史表现，不能证明后续规律。</small></section>';
}
root.MappedSlotAudit178={audit,panel,early};if(typeof module!=='undefined')module.exports=root.MappedSlotAudit178;
})(typeof window==='undefined'?globalThis:window);
