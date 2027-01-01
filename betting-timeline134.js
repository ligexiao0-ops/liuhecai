(function(root){
'use strict';
const slots=['19:00','19:30','20:00','20:30','21:00','21:30','21:35'],animals=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'],balls=Array.from({length:49},(_,i)=>i+1);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),unique=a=>[...new Set(a)],fmt=x=>typeof x==='number'?String(x).padStart(2,'0'):x;
const values=(s,kind)=>{const a=kind==='number'?s?.numbers:kind==='flat'?s?.flatZodiacs:s?.zodiacs;return Array.isArray(a)?a.map(x=>x&&typeof x==='object'?(kind==='number'?x.n:x.z):x):[];};
const valid=(s,kind)=>{const v=values(s,kind),domain=kind==='number'?balls:animals;return v.length===domain.length&&new Set(v).size===domain.length&&v.every(x=>domain.includes(x));};
const sameRanks=(a,b,kind)=>!!a&&!!b&&values(a,kind).join(',')===values(b,kind).join(',');
const validDraw=d=>d?.n?.length===6&&unique(d.n.concat(d.t)).length===7&&d.n.concat(d.t).every(n=>balls.includes(n));
const same=(a,b)=>a.t===b.t&&a.n.slice().sort((x,y)=>x-y).join()===b.n.slice().sort((x,y)=>x-y).join();
function day(row){const d=String(row?.date||row?.d||'');return /^\d{4}-\d\d-\d\d/.test(d)?d.slice(0,10):/^\d\d\/\d\d$/.test(d)?'2026-'+d.replace('/','-'):null;}
function result(p,manual){const locals=(manual||[]).filter(d=>Number(d.p)===(p?.issue>=2027001?Number(p.issue):Number(p?.period))),local=locals[0],remote=p?.result;if(locals.some(d=>!validDraw(d)||validDraw(local)&&!same(local,d))||local&&!validDraw(local)||validDraw(local)&&validDraw(remote)&&(!same(local,remote)||day(local)&&day(remote)&&day(local)!==day(remote)))return {draw:null,reason:'开奖记录冲突'};return {draw:validDraw(local)?local:validDraw(remote)?remote:null,reason:null};}
function snapshotReason138(s,slot,kind,expectedDay,now=Date.now(),archiveView=false){
 if(!s||!valid(s,kind))return '榜单不完整';
 const collected=Date.parse(s.collectedAt),scheduled=Date.parse(s.scheduledAt),delay=collected-scheduled;
 if(!Number.isFinite(collected)||!Number.isFinite(scheduled)||typeof s.scheduledAt!=='string'||delay<0||delay>60000||s.scheduledAt.slice(11,16)!==slot)return '非有效准点记录';
 if(collected>now)return '采集时间在未来';
 const actual=new Date(collected+28800000).toISOString().slice(0,10);if(actual!==s.scheduledAt.slice(0,10)||expectedDay&&s.scheduledAt.slice(0,10)!==expectedDay||root.BettingSlots82&&expectedDay&&!archiveView&&!root.BettingSlots82.observedOn(s,expectedDay))return '旧日期榜单，仅供回看';
 return null;
}
const earlySlot=slot=>slot>'21:00'&&slot<='21:15';
function changeSnapshots(p,expectedDay,now=Date.now(),archiveView=false){
 const changes=new Map();let last=null;
 const list=(p?.snapshots||[]).slice().sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
 for(const s of list){
  const at=Date.parse(s.collectedAt);
  if(s.resultSeenAtCollection!==false||s.historicalRead||s.timestampPrecision==='posthoc'||!Number.isFinite(at)||at>now)continue;
  const local=new Date(at+28800000).toISOString().slice(0,16),date=local.slice(0,10),slot=local.slice(11,16);
  if(expectedDay&&date!==expectedDay||root.BettingSlots82&&!root.BettingSlots82.observedOn(s,date))continue;
  if(String(s.websiteUpdatedAt||'').slice(0,10)!==date||!valid(s,'number')||!valid(s,'zodiac')||root.BettingSlots82?.initialBoard159?.(s))continue;
  const prev=last&&last.date===date?last.snapshot:null;
  const changed=!!prev&&(!sameRanks(prev,s,'number')||!sameRanks(prev,s,'zodiac')||
    valid(prev,'flat')&&valid(s,'flat')&&!sameRanks(prev,s,'flat')||
    prev.websiteUpdatedAt!==s.websiteUpdatedAt||prev.flatWebsiteUpdatedAt!==s.flatWebsiteUpdatedAt);
  last={date,snapshot:s};
  if(!earlySlot(slot)||!changed&&!(s.captureKind==='change'&&!prev))continue;
  const known=changes.get(slot);
  if(!known||Date.parse(known.collectedAt)<at)changes.set(slot,{...s,scheduledAt:local+':00+08:00',changeColumn155:true});
 }
 return changes;
}
// A/B 各自以相同原站更新时段为依据，不要求不同期恰好同一分钟采到。
function comparableEarly(p,current,kind,expectedDay,now=Date.now()){
 if(!current||!expectedDay||!root.BettingSlots82)return null;
 const stamp=String(current.websiteUpdatedAt||'').slice(11,16);
 if(stamp<'21:00'||stamp>'21:15')return null;
 const base=clock(p,'21:00',kind,expectedDay,now).snapshot;
 const choices=[base,...changeSnapshots(p,expectedDay,now).values()].filter(s=>s&&valid(s,kind)&&s.resultSeenAtCollection===false&&String(s.websiteUpdatedAt||'').slice(11,16)===stamp&&!root.BettingSlots82.initialBoard159?.(s));
 const clockMs=s=>((Date.parse(s.collectedAt)+28800000)%86400000+86400000)%86400000;
 return choices.sort((a,b)=>Math.abs(clockMs(a)-clockMs(current))-Math.abs(clockMs(b)-clockMs(current)))[0]||null;
}
function withRaw(period,raw,lot,source){
 if(!period||!raw||Number(raw.issue)!==Number(period.issue)||raw.period!==undefined&&Number(raw.period)!==Number(period.period)||raw.lot&&lot&&raw.lot!==lot||raw.sourceId&&source&&raw.sourceId!==source)return period;
 return {...period,snapshots:raw.snapshots||[],observations:raw.observations||period.observations,timeSlots:{...period.timeSlots,...raw.timeSlots}};
}
function observedSnapshot(p,slot,kind='number',expectedDay,now=Date.now(),archiveView=false){
 const known=[...(Array.isArray(p?.snapshots)?p.snapshots:[]),p?.first,p?.last,p?.retained,p?.eveningLast,p?.snapshot].filter(Boolean);
 for(const o of (Array.isArray(p?.observations)?p.observations:[]).slice().sort((a,b)=>Date.parse(a?.collectedAt)-Date.parse(b?.collectedAt))){if(typeof o?.scheduledAt!=='string'||o.scheduledAt.slice(11,16)!==slot||o.phase!==(slot==='21:35'?'final':'evening'))continue;const snap=known.find(s=>s.id===o.snapshotId);if(!snap)continue;const candidate={...snap,collectedAt:o.collectedAt,scheduledAt:o.scheduledAt,resultSeenAtCollection:typeof o.resultSeen==='boolean'?o.resultSeen:undefined,confirmedObservation138:true};if(!snapshotReason138(candidate,slot,kind,expectedDay,now,archiveView))return candidate;}return null;
}
function captureDays156(raw,now=Date.now()){
 const days=[],boards=new Map();
 const real=(s)=>s&&!s.historicalRead&&s.timestampPrecision!=='posthoc'&&valid(s,'number')&&valid(s,'zodiac');
 const localDay=t=>{const at=Date.parse(t);return Number.isFinite(at)&&at<=now?new Date(at+28800000).toISOString().slice(0,10):null;};
 for(const s of raw?.snapshots||[]){if(real(s)){boards.set(s.id,s);const d=localDay(s.collectedAt);if(d)days.push(d);}}
 for(const o of raw?.observations||[]){const d=localDay(o.collectedAt);if(d&&boards.has(o.snapshotId)&&/^\d{4}-\d\d-\d\dT/.test(o.scheduledAt||'')&&o.scheduledAt.slice(0,10)===d)days.push(d);}
 return unique(days).sort().reverse();
}
function baseline19(p,kind,date,now){
 const options=(p?.snapshots||[]).filter(s=>{
  const at=Date.parse(s.collectedAt);
  if(!Number.isFinite(at)||at>now||s.historicalRead||s.timestampPrecision==='posthoc'||s.resultSeenAtCollection)return false;
  const local=new Date(at+28800000).toISOString(),time=local.slice(11,16);
  if(local.slice(0,10)!==date||time<'19:00'||time>'19:15'||!valid(s,kind))return false;
  const rows=kind==='number'?s.numbers:kind==='flat'?s.flatZodiacs:s.zodiacs;
  return rows.every(r=>Number.isFinite(r?.money));
 }).sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
 return options.length?{...options[0],scheduledAt:date+'T19:00:00+08:00',baseline19:true}:null;
}
function clock(p,slot,kind,expectedDay,now=Date.now(),allowBaseline=false,archiveView=false){
 if(earlySlot(slot)){
  const snapshot=changeSnapshots(p,expectedDay,now).get(slot);
  return snapshot&&valid(snapshot,kind)?{snapshot,reason:null}:{snapshot:null,reason:'该分钟没有完整的变榜快照'};
 }
 const thin=p?.timeSlots?.[slot],reason=thin?snapshotReason138(thin,slot,kind,expectedDay,now,archiveView):null;
 if(thin&&!reason){
  const full=p?.snapshots?.find(s=>s.id===thin.id);
  return {snapshot:full?{...full,collectedAt:thin.collectedAt,scheduledAt:thin.scheduledAt,resultSeenAtCollection:typeof thin.resultSeenAtCollection==='boolean'?thin.resultSeenAtCollection:undefined}:thin,reason:null};
 }
 const confirmed=observedSnapshot(p,slot,kind,expectedDay,now,archiveView);if(confirmed)return {snapshot:{...confirmed,recoveredInvalidThin138:!!thin},reason:null};
 const base=allowBaseline&&slot==='19:00'?baseline19(p,kind,expectedDay,now):null;
 if(base)return {snapshot:base,reason:null};
 return {snapshot:null,reason:reason||'未采到（无法确认是否变化）'};
}
function numberDetails(n,opts){if(!balls.includes(n))return '';let a={};try{a=typeof opts.attrs==='function'?opts.attrs(n):Object.fromEntries(Object.entries(opts.attrs||{}).map(([k,v])=>[k,typeof v==='function'?v(n):v]));}catch{}const z=a.zodiac??a['生肖']??(typeof opts.zod==='function'?opts.zod(n):''),wx=a.element??a['五行']??(typeof opts.element==='function'?opts.element(n):''),sum=Math.floor(n/10)+n%10;return [z,wx,'合'+sum,(n%10)+'尾'].filter(v=>v!==null&&v!==undefined&&v!=='').join('·');}
function numberHtml(n,opts){return '<span class="bet-number138">'+(root.CandidateDisplay?.pool?.([n])||esc(fmt(n)))+'<small class="bet-attrs138">'+esc(numberDetails(n,opts))+'</small></span>';}
function itemHtml(value,model,opts){return model.kind==='number'?numberHtml(value,opts):esc(value);}
function build({periods,issue,kind='number',manual=[],zod,raw,previousRaw,expectedDay,previousDay,lot,source,viewDay}){
 const period=(Array.isArray(periods)?periods:[]).find(p=>Number(p?.issue)===Number(issue)&&Number(p.issue)%1000===Number(p.period));if(!period)return null;
 const p=withRaw(period,raw,lot,source);
 const previousIssue=root.DrawCalendar160?.previousIssue(Number(issue),periods)??Number(issue)-1;
 const priorPeriod=(Array.isArray(periods)?periods:[]).find(p=>Number(p?.issue)===previousIssue&&Number(p.issue)%1000===Number(p.period));
 const previous=withRaw(priorPeriod,previousRaw,lot,source),old=result(previous,manual),current=result(p,manual);
 const oldDay=day(old.draw)||previousDay,newDay=viewDay||day(current.draw)||expectedDay;
 const columns=slots.concat([...changeSnapshots(p,newDay).keys()]).sort().map(slot=>{
  const now=clock(p,slot,kind,newDay,Date.now(),true,lot==='gc'&&!!viewDay),mapping=[];
  let before=clock(previous,slot,kind,oldDay),approximate=false;
  if(earlySlot(slot)&&now.snapshot&&!before.snapshot){const comparable=comparableEarly(previous,now.snapshot,kind,oldDay);if(comparable){before={snapshot:comparable,reason:null};approximate=true;}}
  const seen=root.BettingSlots82?.initialBoard159?.(now.snapshot)||root.BettingSlots82?.initialBoard159?.(before.snapshot)||
   lot==='gc'&&now.snapshot&&root.BettingSlots82&&!root.BettingSlots82.observedOn(now.snapshot,newDay)||!!now.snapshot&&now.snapshot.resultSeenAtCollection!==false||!!before.snapshot&&before.snapshot.resultSeenAtCollection!==false||now.snapshot?.baseline19||!!viewDay&&viewDay!==expectedDay;
  const ready=slot<='21:15'&&now.snapshot&&before.snapshot&&old.draw&&!old.reason&&!seen&&oldDay&&newDay&&oldDay<newDay;
  if(ready){const oldRanks=values(before.snapshot,kind),newRanks=values(now.snapshot,kind);old.draw.n.concat(old.draw.t).forEach((n,i)=>{const value=kind==='number'?n:zod(n),rank=oldRanks.indexOf(value)+1;if(rank>0)mapping.push({position:i===6?'特':'正'+(i+1),number:n,value,rank,mapped:newRanks[rank-1]});});}
  return {slot,...now,approximate,previousCapture:before.snapshot?new Date(Date.parse(before.snapshot.collectedAt)+28800000).toISOString().slice(11,19):null,previousSnapshot:before.snapshot,previousObserver:!!before.snapshot?.resultSeenAtCollection,previousReason:old.reason||(!old.draw?'上期开奖未齐':seen?'采时已见结果，仅核对':before.reason),mapping,pool:mapping.length===7?unique(mapping.map(x=>x.mapped)):null,special:mapping.find(x=>x.position==='特')?.mapped??null};});
 let lastSuccess=null;
 for(let i=0;i<columns.length;i++){const c=columns[i],previousColumn=root.BettingSlots82?.initialBoard159?.(c.snapshot)?null:lastSuccess;c.rows=values(c.snapshot,kind).map((value,index)=>{const previousRank=previousColumn?.snapshot?values(previousColumn.snapshot,kind).indexOf(value)+1:null;const entries=kind==='number'?c.snapshot?.numbers:kind==='flat'?c.snapshot?.flatZodiacs:c.snapshot?.zodiacs;return {value,rank:index+1,money:c.slot==='19:00'?entries?.[index]?.money:null,move:previousRank?previousRank-index-1:null,mapping:c.mapping.filter(m=>m.rank===index+1)};});
  if(kind!=='number'&&c.slot<='21:15'&&c.snapshot&&lastSuccess?.snapshot){
   const before=values(lastSuccess.snapshot,kind);
   c.bigMoves=c.rows.map(row=>({value:row.value,from:before.indexOf(row.value)+1,to:row.rank})).filter(row=>row.from>0&&Math.abs(row.from-row.to)>=3).sort((a,b)=>Math.abs(b.from-b.to)-Math.abs(a.from-a.to));
   c.comparedWith=lastSuccess.slot;
  }
  c.reference=lastSuccess?{slot:lastSuccess.slot,snapshot:lastSuccess.snapshot}:null;
  const sameCurrent=sameRanks(c.snapshot,lastSuccess?.snapshot,kind);
  const sameOld=sameRanks(c.previousSnapshot,lastSuccess?.previousSnapshot,kind);
  c.collectionStatus=root.BettingSlots82?.initialBoard159?.(c.snapshot)?'源站初始化 · 金额为零':c.snapshot?.baseline19?'19:00 基准补采 · 实采 '+new Date(Date.parse(c.snapshot.collectedAt)+28800000).toISOString().slice(11,19):!c.snapshot?(c.reason||'未取得，无法确认变化'):!lastSuccess?'已成功读取':sameCurrent?'已采集，排名较'+lastSuccess.slot+'未变':c.snapshot.websiteUpdatedAt&&c.snapshot.websiteUpdatedAt===lastSuccess.snapshot.websiteUpdatedAt?'原站更新时间相同，实存排名有变化':'已采集，排名较'+lastSuccess.slot+'有变化';
  if(c.pool&&lastSuccess?.pool&&sameCurrent){
   c.mappingStatus=sameOld?'两期榜单排名均未变，映射一致':'本期排名未变，上期同刻榜单排名有变化';
  }
  if(c.snapshot&&!root.BettingSlots82?.initialBoard159?.(c.snapshot))lastSuccess=c;
 }
 return {issue:Number(issue),period:p.period,kind,columns,currentDraw:current.draw,viewDay:newDay,currentReason:current.reason,previousIssue};
}
function copy(pool,kind){return pool?.length?'<button '+(kind==='number'?'data-bet-copy':'data-bet-copy-z')+'="'+pool.join(',')+'">复制</button>':'';}
function actions(column,model,opts,mode='seven'){
 const values=mode==='special'?(column.special===null?[]:[column.special]):column.pool||[];
 const pool=values,sourcePeriod=model.issue>=2027001?model.issue:Number(model.period),targetPeriod=Number(opts.target),referenceMode=sourcePeriod<targetPeriod?'retrospective':'current';
 if(column.slot>'21:15')return '<small>仅核对当日留存和开奖</small>';
 const label=(opts.source||'A')+'站 第'+sourcePeriod+'期 '+column.slot+' '+(mode==='special'?'上期特号单名次映射':'上期七球位次映射');
 const context={lot:opts.lot||'xa',targetPeriod,sourcePeriod,sourceId:opts.source||'A',slot:column.slot,kind:model.kind,sourceMode:mode,originDrawPeriod:model.previousIssue>=2027001?model.previousIssue:model.previousIssue%1000,referenceMode,sourceSettled:!!model.currentDraw,observer:column.slot>='21:30'||column.previousObserver||!!column.snapshot?.resultSeenAtCollection,validUntil:column.snapshot?Date.parse(column.snapshot.scheduledAt.slice(0,10)+'T21:30:00+08:00'):null,blockedReason:column.approximate?'上期为同一原站更新时间的邻近采集记录，仅供核对':column.slot>='21:30'?'21:30起仅供核对，不作为本期或下期选号排除':opts.historical?'当前是历史回看，请回到当前预测期操作':model.currentReason?'当前期开奖结果冲突，暂不可应用':sourcePeriod===targetPeriod&&!opts.expectedDay?'缺少本期开奖日期，仅供核对':!pool.length?column.reason||column.previousReason||'缺少完整同刻映射，暂不可排除':''};
 if(typeof PracticalActions==='undefined'||typeof PracticalActions.excludeButtons!=='function')return copy(values,model.kind)+'<div class="practical-exclude135"><button disabled>排除正码</button> <button disabled>排除特码</button><div class="practical-reason135">操作组件尚未就绪，请刷新页面。</div></div>';
 return copy(values,model.kind)+(PracticalActions.routeButtons?.(pool,model.kind==='number'?'number':'zodiac',label,context)||'');
}
function rankRoutes173(c,model,opts){
 if(!c.snapshot||!c.rows.length)return '';
 const sourcePeriod=model.issue>=2027001?model.issue:Number(model.period),targetPeriod=Number(opts.target);
 const s=c.snapshot,day=opts.expectedDay,valid=!!day&&s.scheduledAt?.slice(0,10)===day&&!s.baseline19&&!s.resultSeenAtCollection&&!root.BettingSlots82?.initialBoard159?.(s)&&!s.historicalRead&&s.timestampPrecision!=='posthoc'&&s.resultSeenAtCollection===false;
 const context={lot:opts.lot||'xa',targetPeriod,sourcePeriod,sourceId:opts.source||'A',slot:c.slot,kind:model.kind,referenceMode:'current',sourceSettled:!!model.currentDraw,observer:c.slot>='21:30',validUntil:day?Date.parse(day+'T21:30:00+08:00'):null,blockedReason:!valid?'未确认本期开奖前真实时点，仅核对':opts.historical||model.currentReason||sourcePeriod!==targetPeriod?'非当前有效预测期，仅核对':''};
 const n=model.kind==='number'?5:3,pairs=[['前'+n+'名',c.rows.slice(0,n).map(x=>x.value)],['后'+n+'名',c.rows.slice(-n).map(x=>x.value)]];
 return '<details><summary>'+c.slot+' 热度组操作（前／后'+n+'名）</summary>'+pairs.map(([label,pool])=>'<p><b>'+label+'</b> '+pool.map(v=>itemHtml(v,model,opts)).join('、')+' '+copy(pool,model.kind)+(root.PracticalActions?.routeButtons?.(pool,model.kind==='number'?'number':'zodiac',(opts.source||'A')+'站 '+c.slot+' '+label,context)||'')+'</p>').join('')+'</details>';
}
function mappingSettlement(column,model,opts){
 const draw=model.currentDraw;
 if(!draw||!column.pool)return '';
 if(model.kind!=='number'){
  if(typeof opts.zod!=='function')return '';
  const actual=new Set(draw.n.concat(draw.t).map(opts.zod)),special=opts.zod(draw.t);
  const hits=unique(column.pool).filter(z=>actual.has(z));
  return '<p><b>七球去重命中 '+hits.length+' 肖</b>【'+esc(hits.join('、')||'无')+'】'+
   (column.special===null?'':' · 单名次核对特肖 '+esc(special)+' '+(column.special===special?'中':'未中'))+'</p>';
 }
 const hits=draw.n.filter(n=>column.pool.includes(n)),n=hits.length,triples=n>=3?n*(n-1)*(n-2)/6:0;
 return '<p><b>实开正码覆盖 '+n+' 个</b>【'+((root.CandidateDisplay?.pool?.(hits)||hits.map(fmt).join('、'))||'无')+'】'+
  (triples?' · 该范围包含 '+triples+' 个命中三码组':'')+' · 特码另核对 '+(column.pool.includes(draw.t)?'中 '+(root.CandidateDisplay?.pool?.([draw.t])||fmt(draw.t)):'未中')+'</p>';
}

function specialSummary168(model,opts){
 if(model.kind!=='zodiac')return '';
 const cols=model.columns.filter(c=>c.slot>='19:00'&&c.slot<'21:30'&&c.special!=null&&c.snapshot&&!c.snapshot.resultSeenAtCollection&&!c.previousObserver&&!c.approximate);
 const seen=new Set(),valid=cols.filter(c=>{const k=c.snapshot.websiteUpdatedAt;if(!k||seen.has(k))return false;seen.add(k);return true;});
 const vals=unique(valid.map(c=>c.special)),targetIssue=Number(model.issue),source=opts.source||'A',lot=opts.lot||'xa';
 const ready=vals.length&&!opts.historical&&!model.currentDraw&&!model.currentReason&&targetIssue===DrawCalendar160.issue(opts.target)&&opts.expectedDay&&Date.now()<Date.parse(opts.expectedDay+'T21:30:00+08:00');
 return '<section class="card" data-map-summary168><h4>特肖位次映射汇总 · '+esc(source)+'站</h4><p>19:00—21:30前实采同刻，按源站更新去重；缺档及相近时点不计。'+valid.map(c=>esc(c.slot+' '+c.special)).join('、')+'</p><b>去重生肖：'+esc(vals.join('、')||'暂无完整资料')+'</b> '+copy(vals,'zodiac')+(ready?'<button type="button" data-map-apply168="'+esc(JSON.stringify({vals,targetIssue,lot,source,day:opts.expectedDay}))+'">🚫 应用到特码生肖排除</button>':'<small>仅核对，未达到本期应用条件；不跨期应用。</small>')+'</section>';
}
function render(opts){const model=build(opts);if(!model)return '';const title=model.kind==='number'?'49码':model.kind==='flat'?'独立平特12肖':'生肖汇总12肖',source=opts.source||'A',count=model.kind==='number'?49:12;
 let h='<section class="bet-timeline134" data-timeline-source134="'+esc(source)+'"><style>.bet-timeline134{margin:10px 0;border:1px solid #dbe3ed;border-radius:9px;background:#fff;padding:9px}.bet-grid134{overflow:auto;max-height:640px;border:1px solid #dce4ec}.bet-grid134 table{border-collapse:separate;border-spacing:0;width:100%;min-width:790px;font-size:12px}.bet-grid134 th,.bet-grid134 td{padding:7px 6px;border-bottom:1px solid #e4eaf0;border-right:1px solid #edf1f5;text-align:center;min-width:94px;vertical-align:top}.bet-grid134 thead th{position:sticky;top:0;background:#edf4fb;z-index:2}.bet-grid134 th:first-child{position:sticky;left:0;background:#f4f7fb;min-width:40px;z-index:1}.bet-grid134 thead th:first-child{z-index:3}.bet-grid134 tbody tr:nth-child(even) td{background:#fafcfe}.bet-map134{display:block;color:#875400;font-size:10px;line-height:1.5}.bet-value134{font-size:16px;color:#172b43;font-weight:700}.bet-pools134{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:9px}.bet-pools134 article{border:1px solid #dce6f0;border-radius:6px;padding:7px;line-height:1.7}.bet-pools134 button{margin:3px 3px 0 0}.bet-number138{display:inline-block;margin:0 3px;vertical-align:top;text-align:center}.bet-number138 .number-chip{width:25px;height:25px;font-size:13px;margin:1px;border-radius:50%}.bet-map134 .number-chip{width:17px;height:17px;min-width:17px;font-size:9px;vertical-align:middle}.bet-attrs138{display:block;font-size:11px;line-height:1.5;color:#405268;font-weight:500;white-space:nowrap}.bet-reference138{padding:5px;background:#f1f5f9;color:#49566a;border:1px dashed #a6b4c5;font-size:12px}</style>';
 h+='<style>.bet-timeline134{color:#172b43}.bet-grid134 table{display:table}.bet-grid134 th{color:#173249;font-size:13px;font-weight:700}.bet-grid134 td{color:#172b43;font-size:13px}.bet-grid134 td[style]{color:#526071!important}.bet-grid134 small{font-size:12px;font-weight:600}.bet-value134{font-size:17px;color:#102a43}.bet-map134{color:#684000;background:#fff3cd;border:1px solid #d9b66f;border-radius:3px;font-size:12px;padding:1px 3px;margin-top:3px}.bet-pools134 article{background:#fff;color:#172b43;font-size:14px}.bet-pools134 button{font-size:13px;min-height:34px;padding:5px 8px;border:1px solid #64748b;border-radius:4px;background:#f1f5f9;color:#172b43}.bet-pools134 .practical-exclude-button135{background:#992424;color:#fff;border-color:#7f1d1d;font-weight:700}.bet-pools134 button:disabled{background:#e5e7eb;color:#4b5563;border-color:#9ca3af;opacity:1;cursor:not-allowed}.practical-target135{font-size:13px;font-weight:700;color:#354a65}.practical-reason135{font-size:12px;line-height:1.6;color:#753600;background:#fff4dc;padding:4px;margin-top:3px}.bet-pool-mode135{margin-top:9px;padding-top:6px;border-top:1px solid #dce6f0}</style>';
 h+='<h4>'+esc(source)+'站 · 第'+model.period+'期 · '+title+'排名时间表</h4>'+(model.viewDay?'<p>采集日 '+esc(model.viewDay)+' · 榜单目标第'+model.period+'期</p>':'')+'<p>每列为本站该时点榜单，行号就是名次。号码球底色与开奖记录波色一致。↑升／↓降是同一个号码或生肖较左边相邻时点的变化；缺少相邻时点不推算。手机可横向滑动。</p><p>金色“映”标记：本站上期同刻开奖所在名次 → 本期同刻该名次的号码／生肖。21点变榜如缺上期同分钟，只对照相同原站更新时间的邻近实采，并明确标注（仅参考、不自动排除）。A、B站不互借资料。</p>';
 h+='<div class="bet-grid134" data-scroll-key138="'+esc(source+'|'+model.period+'|'+model.kind)+'" tabindex="0" aria-label="'+esc(source+title)+'各时点排名与映射"><table><thead><tr><th>名次</th>'+model.columns.map(c=>'<th>'+c.slot+(c.snapshot?.changeColumn155?'<small style="display:block;color:#0e644f">变榜</small>':'')+(c.slot>='21:30'?'<small style="display:block">仅最终核对</small>':'')+'<small style="display:block;font-weight:normal">'+esc(c.collectionStatus)+(c.snapshot?'<br>原站更新 '+esc(c.snapshot.websiteUpdatedAt?.slice(11,19)||'未标时'):'')+(c.snapshot&&c.reference?'<br>对比 '+esc(c.reference.slot)+' / 实际 '+esc(new Date(Date.parse(c.reference.snapshot.collectedAt)+28800000).toISOString().slice(11,19)):'')+(c.mappingStatus?'<br>'+esc(c.mappingStatus):'')+(c.approximate?'<br>上期邻近实采 '+esc(c.previousCapture)+'（仅参考）':'')+'</small></th>').join('')+'</tr></thead><tbody>';
 for(let i=0;i<count;i++)h+='<tr data-rank134="'+(i+1)+'"><th>'+(i+1)+'</th>'+model.columns.map(c=>{const r=c.rows[i];if(!r)return '<td style="color:#84909e">—</td>';return '<td><span class="bet-value134">'+itemHtml(r.value,model,opts)+'</span> <small style="color:'+(r.move>0?'#08775c':r.move<0?'#b33d3d':'#6b7683')+'">'+(r.move===null?'—':r.move===0?'持平':r.move>0?'↑'+r.move:'↓'+(-r.move))+'</small>'+(Number.isFinite(r.money)?'<small style="display:block">金额 '+r.money.toLocaleString('zh-CN')+'</small>':'')+r.mapping.map(m=>'<span class="bet-map134">映 '+esc(m.position)+'·'+(model.kind==='number'?(root.CandidateDisplay?.pool?.([m.value])||esc(fmt(m.value))):esc(m.value))+'</span>').join('')+(c.snapshot.resultSeenAtCollection?'<small style="display:block;color:#a25c00">采时已见结果</small>':'')+'</td>';}).join('')+'</tr>';
 h+='</tbody></table></div>'+specialSummary168(model,opts)+'<h4 style="margin-top:10px">上期第'+model.previousIssue%1000+'期七球名次 → 本期各时点映射</h4><p>号码旁附生肖、五行、具体合数（十位＋个位）和尾数。仅有成功读取记录才能确认榜单未变；未采到不能推断为未更新。</p><div class="bet-pools134">'+model.columns.map(c=>'<article data-bet-map-key138="'+esc(source+'|'+model.period+'|'+model.kind+'|'+c.slot)+'"><b>'+c.slot+' · '+esc(source)+'站'+(c.slot>='21:30'?' · 仅最终核对':'')+'</b><p>'+esc(c.collectionStatus)+'</p>'+(c.bigMoves?.length?'<p><b>'+c.comparedWith+' → '+c.slot+' 变动至少3位：</b>'+c.bigMoves.map(m=>esc(m.value)+' '+m.from+'→'+m.to).join('、')+'</p>':'')+(!c.snapshot&&c.reference?'<div class="bet-reference138">上次成功 '+esc(c.reference.slot)+'，仅显示旧参考，不能视为本时点资料：'+values(c.reference.snapshot,model.kind).slice(0,5).map(v=>itemHtml(v,model,opts)).join('、')+copy(values(c.reference.snapshot,model.kind).slice(0,5),model.kind)+'</div>':'')+rankRoutes173(c,model,opts)+'<div class="bet-pool-mode135"><b>七球映射</b>：【'+(c.pool?.length?c.pool.map(x=>itemHtml(x,model,opts)).join('、'):esc(c.reason||c.previousReason||'缺少同刻资料'))+'】</div>'+mappingSettlement(c,model,opts)+actions(c,model,opts,'seven')+'<div class="bet-pool-mode135"><b>'+ (model.kind==='number'?'特码单名次':'特肖单名次') +'</b>：'+(c.special===null?'—':itemHtml(c.special,model,opts))+'</div>'+actions(c,model,opts,'special')+'<details><summary>上期号码／名次明细</summary>'+c.mapping.map(m=>'<div>'+esc(m.position)+' '+numberHtml(m.number,opts)+(model.kind==='number'?'':'（'+esc(m.value)+'）')+' → 第'+m.rank+'名 → <b>'+itemHtml(m.mapped,model,opts)+'</b></div>').join('')+'</details></article>').join('')+'</div></section>';
 return h;
}

if(typeof document!=='undefined')document.addEventListener('click',e=>{
 const b=e.target.closest('[data-map-apply168]');if(!b)return;
 try{const x=JSON.parse(b.dataset.mapApply168),source=CUR_LOT==='la'?'B':UP.te_betting_source103||'A';
 if(x.lot!==CUR_LOT||x.source!==source||x.targetIssue!==DrawCalendar160.issue(NEXT)||winCurOff()||Date.now()>=Date.parse(x.day+'T21:30:00+08:00'))throw Error('资料期号已变化，当前仅供核对');
 const vals=x.vals.filter(z=>ZODS.includes(z));if(!vals.length)throw Error('没有可应用的生肖');
 UP.te_excl_zods=[...new Set([...(UP.te_excl_zods||[]),...vals])];saveData({preferencesOnly:true});window.render();showClickFeedback('已应用到本期特码生肖排除：'+vals.join('、')+'；原手工条件保留');
 }catch(err){showClickFeedback(err.message);}
});
function audit(report,periods,source){const rows=report.items||[],eligible=rows.filter(r=>r.zodiacEligible),unknown=eligible.filter(r=>r.zodiacAmountStatus==='unknown').length,unreconciled=eligible.filter(r=>r.zodiacAmountStatus==='unreconciled').length,cohort=report.clockCounts;
 const label=report.focusLabel||report.clockSlot||report.mode,total=cohort?.total??new Set((periods||[]).map(p=>String(p.issue))).size;
 return '<section class="card" id="bet-denominator134"><h3>生肖分母说明 · '+esc(source||'A')+'站 · '+esc(label)+'</h3><p><b>归档总数 '+total+'期 → 本口径已有开奖可核对 '+rows.length+'期 → 生肖有效分母 '+eligible.length+'期。</b> 分母按期计算，12个名次分别使用同一批期数，不能把12行相加。</p>'+(cohort?'<p>未采该时点 '+cohort.missing+'；无效 '+cohort.invalid+'；超时 '+cohort.late+'；采时已开奖 '+cohort.postResult+'；日期不符 '+cohort.dateMismatch+'；待结果 '+cohort.pending+'；开奖冲突 '+cohort.conflicts+'；已配对 '+cohort.matched+'。以上各项合计 '+Object.entries(cohort).filter(([k])=>['missing','invalid','late','postResult','dateMismatch','pending','conflicts','matched'].includes(k)).reduce((s,[,v])=>s+v,0)+'期。</p>':'<p>没有所选快照、无效榜单、缺开奖结果及记录冲突不进入核对分母；历史末次榜单和准点留存不能混为一项。</p>')+'<p>已配对中，生肖日期／映射不支持 '+(rows.length-eligible.length)+'期；旧金额校验未通过标记 '+unreconciled+'期、未留金额校验状态 '+unknown+'期，<b>这两类仍按完整原站12肖排名核对</b>，不再误删生肖期数。旧标记可能受旧版取余错误影响，不直接代表金额确有差异。当前仅支持2026年2月17日至12月31日的开奖生肖映射。</p><details><summary>查看实际计入生肖分母的期号（'+eligible.length+'期）</summary><p>'+eligible.map(r=>r.period+'期').join('、')+'</p></details></section>';
}
root.BettingTimeline134={build,render,audit,values,clock,observedSnapshot,numberDetails,changeSnapshots,withRaw,captureDays156};if(typeof module!=='undefined')module.exports=root.BettingTimeline134;
})(typeof window==='undefined'?globalThis:window);

