(function(root){
'use strict';
const issueOf=p=>Number(p)>1000?Number(p):2026000+Number(p),keyOf=i=>i>=2027001?i:i%1000;
const stations=['A','B'],fixed=['19:00','19:30','20:00','20:30','21:00'];
const fmt=n=>typeof n==='number'?String(n).padStart(2,'0'):String(n??'—');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unique=xs=>[...new Set(xs)],intersect=(a,b)=>a&&b?a.filter(x=>b.includes(x)):null;
const values=(s,k)=>root.BettingTimeline134.values(s,k);
const dateOf=draw=>root.BettingSlots82.day(draw?.date||draw?.d);
const validDraw=draw=>root.BettingAnalysis71.validDraw(draw);
const drawKey=d=>d.n.slice().sort((a,b)=>a-b).concat(d.t).join();
const showList=(pool,size)=>pool===null?'缺档':pool.length?'【'+pool.map(fmt).join('、')+'】'+(size?' '+pool.length+size:''):'空集';

function resolve(rows){
 if(!rows.length)return {draw:null,date:null,conflict:false};
 const dates=unique(rows.map(dateOf).filter(Boolean));
 if(dates.length!==1||rows.some(r=>!validDraw(r)||drawKey(r)!==drawKey(rows[0])))return {draw:null,date:null,conflict:true};
 return {draw:rows[0],date:dates[0],conflict:false};
}
function markets(data,{lot,period,expectedDay,draws,zod,slot='latest'}){
 data=Array.isArray(data)?data:[];
 const issue=issueOf(period),timeline=root.BettingTimeline134;
 const oldIssue=root.DrawCalendar160?.previousIssue(issue,data.flatMap(s=>s?.periods||[]))||issue-1;
 const oldPeriod=keyOf(oldIssue);
 const records=[period,oldPeriod].map(p=>stations.map((source,i)=>{
  const s=data[i];if(s?.sourceId!==source||s.lot!==lot)return null;
  const thin=s.periods?.find(row=>Number(row.issue)===issueOf(p));
  return timeline.withRaw(thin,p===period?s.raw:s.previousRaw,lot,source);
 }));
 const context=index=>resolve((draws||[]).filter(d=>+d.p===(index?oldPeriod:period)).concat(records[index].map(x=>x?.result).filter(Boolean)));
 const current=context(0),prior=context(1);
 if(!current.conflict&&!current.date)current.date=expectedDay;
 const pair=!prior.conflict&&!current.conflict&&prior.draw&&prior.date<current.date;
 const out=stations.map((source,i)=>{
  const p=records[0][i],prev=records[1][i];
  const changes=current.date?timeline.changeSnapshots(p,current.date):new Map();
  const times=slot==='latest'?fixed.concat([...changes.keys()]).sort().reverse():[slot];
  const get=(row,time,date)=>{if(!date)return null;const s=timeline.clock(row,time,'number',date).snapshot;
   return s&&!root.BettingSlots82.initialBoard159(s)&&!s.resultSeenAtCollection&&values(s,'zodiac').length===12?s:null;};
  const available=times.map(time=>({time,snapshot:get(p,time,current.date)})).filter(r=>r.snapshot);
  const latest=available[0]||{};
  const paired=pair?available.map(x=>({...x,before:get(prev,x.time,prior.date)})).find(x=>x.before):null;
  return {source,latest:latest.snapshot||null,latestSlot:latest.time||null,now:latest.snapshot||null,early:get(p,'19:00',current.date),
   mappedNow:paired?.snapshot||null,previous:paired?.before||null,mappedSlot:paired?.time||null};
 });
 return {lot,issue,period,current,prior,stations:out,zod};
}
function mapped(market,draw,kind,zod){
 if(!market?.previous||!market?.mappedNow||!draw||kind==='zodiac'&&typeof zod!=='function')return null;
 const old=values(market.previous,kind),next=values(market.mappedNow,kind);
 const ranks=unique(draw.n.concat(draw.t).map(n=>old.indexOf(kind==='number'?n:zod(n))));
 return ranks.some(i=>i<0||next[i]===undefined)?null:ranks.map(i=>next[i]);
}
function signals(stationsData,priorDraw,game,zod){
 const kind=game==='lx'?'zodiac':'number',ranks=stationsData.map(s=>values(s.latest,kind));
 const mappedPools=stationsData.map(s=>mapped(s,priorDraw,kind,zod)),top=ranks.map(a=>a.length?a.slice(0,5):null);
 const shared=intersect(top[0],top[1]),mappedBoth=intersect(...mappedPools);
 const decline=stationsData.map((s,i)=>{
  const early=values(s.early,kind);
  return early.length&&ranks[i].length?ranks[i].filter((v,j)=>early.indexOf(v)>=0&&j-early.indexOf(v)>=2):null;
 });
 const pools={shared,aOnly:shared?top[0].filter(n=>!shared.includes(n)):null,bOnly:shared?top[1].filter(n=>!shared.includes(n)):null,mappedBoth,decline:intersect(...decline)};
 return {top,ranks,mappedPools,pools};
}
function baselines(zod){
 const counts=new Map();
 for(let n=1;n<=49;n++){const z=zod(n);counts.set(z,(counts.get(z)||0)+1);}
 const any=(z,width)=>{
  const size=counts.get(z)||0;
  let none=1;for(let i=0;i<width;i++)none*=(49-size-i)/(49-i);
  return 1-none;
 };
 return {normal:z=>any(z,7),special:z=>(counts.get(z)||0)/49};
}
const names={shared:'两站前五交集',aOnly:'仅A站前五',bOnly:'仅B站前五',mappedBoth:'两站映射交集',decline:'两站均下降至少2位'};
function commonRows(data,period,slot='21:00'){
 const maps=stations.map((source,i)=>{const d=Array.isArray(data)?data[i]:null,items=d?.sourceId===source?d.reports?.find(r=>r.slot===slot)?.report?.items:null;return new Map((Array.isArray(items)?items:[]).map(r=>[+r.issue,r]));});
 return [...maps[0].keys()].sort((a,b)=>a-b).filter(issue=>issue<issueOf(period)).flatMap(issue=>{
  const pair=maps.map(m=>m.get(issue));
  if(!pair.every(Boolean)||!pair.every(r=>validDraw(r.draw))||pair[0].date!==pair[1].date||drawKey(pair[0].draw)!==drawKey(pair[1].draw))return [];
  return [{issue,pair,draw:pair[0].draw,date:pair[0].date}];
 });
}
function measure(rows,pick,actual,base,extra){
 let n=0,hits=0,samples=0,expected=0,variance=0,any=0,extraHits=0;
 for(const row of rows){
  const pool=pick(row);
  if(!pool)continue;
  n++;
  const seen=actual(row.draw),count=pool.filter(x=>seen.includes(x)).length;
  samples+=pool.length;hits+=count;any+=Number(count>0);
  extraHits+=Number(pool.includes(extra(row.draw)));
  for(const value of pool){const p=base(value);expected+=p;variance+=p*(1-p);}
 }
 return {n,hits,samples,expected,any,extraHits,lift:samples?(hits-expected)/samples:0,z:variance?(hits-expected)/Math.sqrt(variance):0};
}
function learn(data,{period,game,zod,slot='21:00'}){
 if(game!=='lx'&&game!=='z3'||typeof zod!=='function')return null;
 const rows=commonRows(data,period,slot),byIssue=new Map(rows.map(r=>[r.issue,r])),zBase=baselines(zod);
 const actual=game==='lx'?r=>unique(r.n.concat(r.t).map(zod)):r=>r.n;
 const extra=game==='lx'?r=>zod(r.t):r=>r.t;
 const base=game==='lx'?zBase.normal:()=>6/49;
 for(const row of rows){
  const prior=byIssue.get(row.issue-1);
  const before=prior?.date<row.date?prior.pair:null;
  const early=stations.map((source,i)=>{
   const d=Array.isArray(data)?data[i]:null;
   const earlyRow=d?.reports?.find(r=>r.slot==='19:00')?.report?.items?.find(r=>r.issue===row.issue);
   return earlyRow?.date===row.date&&drawKey(earlyRow.draw)===drawKey(row.draw)?earlyRow.snapshot:null;
  });
  row.signal=signals(row.pair.map((r,i)=>({latest:r.snapshot,mappedNow:r.snapshot,previous:before?.[i]?.snapshot,early:early[i]})),before?prior.draw:null,game,zod);
 }
 const recentCount=Math.min(15,Math.ceil(rows.length*.35));
 const cut=rows.length-recentCount,train=rows.slice(0,cut),check=rows.slice(cut);
 const factors=Object.keys(names).map(key=>{
  const pick=row=>row.signal.pools[key],a=measure(train,pick,actual,base,extra),b=measure(check,pick,actual,base,extra);
  const total=measure(rows,pick,actual,base,extra);
  const agreed=a.lift*b.lift>0;
  const supported=a.n>=15&&b.n>=7&&a.samples>=30&&b.samples>=15&&Math.abs(a.z)>=1.96&&agreed;
  const weight=supported?Math.max(-.075,Math.min(.075,(a.lift+b.lift)*.28)):0;
  return {key,name:names[key],train:a,check:b,total,weight};
 });
 const rankRows=stations.flatMap((source,i)=>Array.from({length:5},(_,index)=>{
  const pick=row=>[row.signal.ranks[i][index]];
  return {source,rank:index+1,...measure(rows,pick,actual,base,extra)};
 }));
 return {slot,n:rows.length,rankRows,factors,baseline:base,recent:check.length,lastPeriod:rows.at(-1)?.issue%1000};
}
function score(signal,learned,value){
 return (learned?.factors||[]).filter(f=>signal.pools[f.key]?.includes(value)).map(f=>({name:f.name,points:f.weight,
  sample:f.total.n,supported:f.weight!==0}));
}
const chip=n=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=49&&root.CandidateDisplay?.pool?root.CandidateDisplay.pool([n]):esc(fmt(n));
const visibleList=(pool,size)=>pool===null?'缺档':pool.length?'【'+pool.map(chip).join('、')+'】'+(size?' '+pool.length+esc(size):''):'空集';
const rich=html=>({html});
const cell=value=>value&&typeof value==='object'&&typeof value.html==='string'?value.html:esc(value);
function table(head,rows,label){
 return '<div style="overflow-x:auto" tabindex="0" aria-label="'+esc(label)+'"><table style="min-width:560px;width:100%"><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+cell(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const metric=m=>m.samples?m.hits+'/'+m.samples+' · 基准 '+m.expected.toFixed(1)+' 次':'—';
function historyHtml(report,game){
 if(!report?.n)return '<p>暂无两站同一期、同刻且开奖相符的样本。</p>';
 const high=report.factors.filter(r=>r.weight>0).sort((a,b)=>b.weight-a.weight);
 const low=report.factors.filter(r=>r.weight<0).sort((a,b)=>a.weight-b.weight);
 const finding='优先参考 '+(high.map(r=>r.name).join('、')||'暂缺稳定偏高信号')+
  '。降低优先 '+(low.map(r=>r.name).join('、')||'暂缺稳定偏低信号')+'。';
 const estimates=report.factors.filter(r=>r.check.n>=7&&r.check.samples>=15).sort((a,b)=>b.check.lift-a.check.lift);
 const recentLine=estimates.length>=2?'<p>近期观测较高 '+esc(estimates[0].name)+' '+metric(estimates[0].check)+
  '；较低 '+esc(estimates.at(-1).name)+' '+metric(estimates.at(-1).check)+'。</p>':'';
 return '<p><b>'+esc(finding)+'</b></p>'+recentLine+'<p>'+esc(report.slot)+' · 两站同一批 '+report.n+' 期，核对至第'+report.lastPeriod+'期，近期 '+report.recent+' 期。'+(game==='lx'?'七球生肖每期去重；特肖另算。':'正码只核对六球，特码另算。')+'</p>'+
  table(['站／名次',game==='lx'?'七球生肖命中／样本':'正码出现／样本','特码／特肖'],report.rankRows.map(r=>[r.source+' · 第'+r.rank+'名',metric(r),r.extraHits+'/'+r.n]),'前五各名次历史核对')+
  table(['对照集合','全段命中／候选×期','较早样本','最近样本','评分影响'],report.factors.map(r=>[r.name,metric(r.total),metric(r.train),metric(r.check),r.weight?(r.weight*100).toFixed(1)+'分':'0 分']),'两站同批核对')+
  '<small>按开奖顺序把最近最多15期作为复核段。样本不足、方向不一致或历史差异过小的项目计 0 分。前五名对照与总榜同一口径。</small>';
}
function rankTable(current,game,{attrs,zod,draw}){
 const kind=game==='lx'?'zodiac':'number',signal=signals(current.stations,current.prior.draw,game,zod);
 const hint=(value)=>{
  if(value===undefined)return '—';
  if(game==='lx'){const seen=draw&&draw.n.concat(draw.t).map(zod);return value+(seen?.includes(value)?' · 七球出现':'')+(draw&&zod(draw.t)===value?' · 特肖':'');}
  return rich(chip(value)+' · '+esc(root.BettingTimeline134.numberDetails(value,{attrs,zod}))+
   (draw?.n.includes(value)?' · 中正码':draw?.t===value?' · 中特码':''));
 };
 const caption=current.stations.map(s=>s.source+'站 '+(s.latestSlot||'缺档')).join(' ／ ');
 const time=current.stations.map(s=>s.source+'站 '+(s.mappedSlot||'缺上期同刻')).join(' ／ ');
 const unit=game==='lx'?'肖':'码';
 const pools=signal.mappedPools;
 return '<h4>'+(game==='lx'?'生肖榜':'号码榜')+'前五对照 · '+esc(caption)+'</h4>'+
  table(['名次','A站','B站','号码／生肖在另一站的名次'],Array.from({length:5},(_,i)=>{
   const a=signal.top[0]?.[i],b=signal.top[1]?.[i];
   return [i+1,hint(a),hint(b),'A→B：'+(a!==undefined&&(signal.ranks[1].indexOf(a)+1)||'—')+' ／ B→A：'+(b!==undefined&&(signal.ranks[0].indexOf(b)+1)||'—')];
  }),'A B 前五名比较')+
  '<p>两站前五交集 '+visibleList(signal.pools.shared,unit)+'，仅 A '+visibleList(signal.pools.aOnly)+'，仅 B '+visibleList(signal.pools.bOnly)+'。</p>'+
  '<p><b>上期位次映射交集</b> '+visibleList(signal.pools.mappedBoth,unit)+' · '+esc(time)+'</p>'+
  '<p>A 站映射 '+visibleList(pools[0])+' ／ B 站映射 '+visibleList(pools[1])+'</p>'+
  (signal.pools.mappedBoth?.length?'<button type="button" '+(game==='lx'?'data-bet-copy-z':'data-bet-copy')+'="'+signal.pools.mappedBoth.join(',')+'">复制映射交集</button>':'');
}

root.BettingEvidence155={markets,mapped,signals,learn,score,historyHtml,rankTable,table};
if(typeof module!=='undefined')module.exports=root.BettingEvidence155;
})(typeof window==='undefined'?globalThis:window);
