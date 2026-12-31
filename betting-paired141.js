(function(root){
'use strict';
const finalSlot='21:00', anchors=['20:30','20:00','19:30','19:00'], stations=['A','B'];
const poolNames=['A站映射','B站映射','A∩B 交集','A∪B 并集'];
const fmt=value=>typeof value==='number'?String(value).padStart(2,'0'):value;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const signature=draw=>JSON.stringify([...draw.n].sort((a,b)=>a-b).concat(draw.t));
const issueOf=p=>Number(p)>1000?Number(p):2026000+Number(p);
const inZodiacYear=date=>date>='2026-02-17'&&date<='2027-02-05';

function resolveDraw(rows){
 if(!rows.length)return {draw:null,date:null,conflict:false};
 const dates=[...new Set(rows.map(row=>root.BettingSlots82.day(row.date||row.d)).filter(Boolean))];
 if(dates.length>1||rows.some(row=>!root.BettingAnalysis71.validDraw(row)||signature(row)!==signature(rows[0]))){
  return {draw:null,date:null,conflict:true};
 }
 return {draw:rows[0],date:dates[0]||null,conflict:false};
}

function matchingDraw(a,b){
 return a&&b&&a.date===b.date&&signature(a.draw)===signature(b.draw);
}

function mappedPools(previous,current,draw,kind,zod){
 const stationPools=previous.map((before,i)=>{
  if(!before||!current[i]||!draw||(kind==='zodiac'&&!zod))return null;
  const old=root.BettingTimeline134.values(before,kind),latest=root.BettingTimeline134.values(current[i],kind);
  const marks=draw.n.concat(draw.t).map(n=>old.indexOf(kind==='number'?n:zod(n)));
  return marks.some(i=>i<0||latest[i]===undefined)?null:[...new Set(marks.map(i=>latest[i]))];
 });
 const [a,b]=stationPools;
 return [...stationPools,a&&b?a.filter(value=>b.includes(value)):null,a&&b?[...new Set(a.concat(b))]:null];
}

function summarizeCoverage(name,results){
 const hist=Array(7).fill(0);
 let width=0,baseline=0;
 for(const result of results){
  hist[result.hits.length]++;
  width+=result.pool.length;
  baseline+=result.baseline;
 }
 return {name,hist,n:results.length,exactThree:hist[3],h:hist.slice(3).reduce((sum,count)=>sum+count,0),width,baseline};
}

function normalHistory(sources,cutoff,slot){
 const reports=sources.map(source=>source.reports.find(row=>row.slot===slot)?.report);
 const maps=reports.map(report=>new Map((report?.items||[]).map(row=>[Number(row.issue),row])));
 const rejected=new Set(reports.flatMap(report=>(report?.conflicts||[]).map(row=>Number(row.issue))));
 const issues=[...new Set([...maps.flatMap(map=>[...map.keys()]),...rejected])].filter(issue=>issue<=cutoff).sort((a,b)=>a-b);
 const entries=[],detailsEntries=[];
 let missingCurrent=0,missingPrevious=0,conflicts=0;
 for(const issue of issues){
  const current=maps.map(map=>map.get(issue)),previous=maps.map(map=>map.get(issue-1));
  const conflictsWithin=rows=>rows.every(Boolean)&&!matchingDraw(...rows);
  if(rejected.has(issue)||rejected.has(issue-1)||conflictsWithin(current)||conflictsWithin(previous)){conflicts++;continue;}
  const usable=current.map((row,i)=>!!row&&!!previous[i]&&previous[i].date<row.date);
  const pools=mappedPools(previous.map((row,i)=>usable[i]?row.snapshot:null),current.map(row=>row?.snapshot),previous.find(Boolean)?.draw,'number');
  const results=pools.map((pool,i)=>{
   if(!pool)return null;
   const draw=(i===1?current[1]:current[0]).draw;
   return {pool,hits:draw.n.filter(n=>pool.includes(n)),baseline:root.BettingLab133.coverage(pool.length)};
  });
  const row={issue,date:current.find(Boolean).date,results};
  if(results.some(Boolean))detailsEntries.push(row);
  if(current.some(row=>!row))missingCurrent++;
  else if(usable.some(x=>!x))missingPrevious++;
  else entries.push(row);
 }
 const summary=poolNames.map((name,i)=>summarizeCoverage(name,detailsEntries.map(e=>e.results[i]).filter(Boolean)));
 return {entries,detailsEntries,summary,missingCurrent,missingPrevious,conflicts};
}

function shares(snapshot){
 const rows=snapshot?.zodiacAmounts;
 if(!Array.isArray(rows)||rows.length!==12||new Set(rows.map(row=>row.z)).size!==12||rows.some(row=>!Number.isFinite(row.money)||row.money<0))return null;
 const total=rows.reduce((sum,row)=>sum+row.money,0);
 return total?new Map(rows.map(row=>[row.z,row.money/total])):null;
}

function movements(before,after,kind){
 if(before.some(s=>!s)||after.some(s=>!s))return null;
 const from=before.map(s=>root.BettingTimeline134.values(s,kind)),to=after.map(s=>root.BettingTimeline134.values(s,kind));
 const beforeShare=kind==='zodiac'?before.map(shares):[],afterShare=kind==='zodiac'?after.map(shares):[];
 const rows=to[0].slice().sort((a,b)=>kind==='number'?a-b:a.localeCompare(b,'zh-CN')).map(value=>{
  const old=from.map(list=>list.indexOf(value)+1),next=to.map(list=>list.indexOf(value)+1),delta=old.map((rank,i)=>rank-next[i]);
  const share=beforeShare.length&&beforeShare.concat(afterShare).every(map=>map?.has(value))?beforeShare.map((map,i)=>afterShare[i].get(value)-map.get(value)):null;
  return {value,old,next,delta,share};
 });
 return {
  rows,
  down:rows.filter(row=>row.delta.every(n=>n<0)),
  up:rows.filter(row=>row.delta.every(n=>n>0)),
  unchanged:rows.filter(row=>row.delta.every(n=>n===0)),
  near:rows.filter(row=>row.delta.some(Boolean)&&row.delta.every(n=>Math.abs(n)<=2)),
  shareDown:rows.filter(row=>row.share?.every(n=>n< -0.00005)),
  hasShares:rows.every(row=>row.share!==null)
 };
}

function build(sources,{lot,period,expectedDay,draws=[],zod,slot=finalSlot,histories=root.BettingSlots82.analysisSlots.map(time=>normalHistory(sources,issueOf(period),time))}){
 if(!root.BettingSlots82.analysisSlots.includes(slot))slot=finalSlot;
 const context=p=>{
  const records=sources.map(source=>source.periods.find(row=>Number(row.issue)===issueOf(p)));
  const results=draws.filter(row=>Number(row.p)===p).concat(records.map(row=>row?.result).filter(Boolean));
  // Use the actual draw date for past issues, including a draw rescheduled by the Hong Kong calendar.
  const result=resolveDraw(results),date=result.conflict?null:result.date||
    (p===period?expectedDay:null);
  const snapshot=(i,time,kind)=>{
   if(!date)return null;
   const {snapshot:s}=root.BettingTimeline134.clock(records[i],time,kind,date);
   return s&&!s.resultSeenAtCollection?s:null;
  };
  return {...result,date,snapshot};
 };
 const previousIssue=root.DrawCalendar160?.previousIssue(issueOf(period),sources.flatMap(s=>s.periods));
 const priorKey=previousIssue?(previousIssue>=2027001?previousIssue:previousIssue%1000):period-1;
 const current=context(period),previous=context(priorKey);
 const dateOrder=previous.date&&current.date&&previous.date<current.date;
 const kinds=['number','zodiac'].map(kind=>{
  const final=stations.map((_,i)=>current.snapshot(i,slot,kind));
  const terminal=slot===finalSlot?final:stations.map((_,i)=>current.snapshot(i,finalSlot,kind));
  const initial=stations.map((_,i)=>dateOrder?previous.snapshot(i,slot,kind):null);
  const zodiacOk=inZodiacYear(previous.date)&&inZodiacYear(current.date);
  const pools=mappedPools(initial,final,previous.draw,kind,zodiacOk?zod:null);
  const changes=anchors.map(time=>({time,comparison:movements(stations.map((_,i)=>current.snapshot(i,time,kind)),terminal,kind)}));
  return {kind,final,pools,changes};
 });
 const periodClocks=root.BettingSlots82.analysisSlots.concat('21:30').map(time=>{
  const pools=mappedPools(stations.map((_,i)=>dateOrder?previous.snapshot(i,time,'number'):null),
   stations.map((_,i)=>current.snapshot(i,time,'number')),previous.draw,'number');
  return {time,pools};
 });
 return {lot,period,slot,current,previous,kinds,periodClocks,history:histories[root.BettingSlots82.analysisSlots.indexOf(slot)],timing:clockCoverage(histories)};
}

function clockCoverage(histories){
 const slots=root.BettingSlots82.analysisSlots;
 return poolNames.map((name,index)=>{
  const available=histories.map(history=>history.detailsEntries.filter(row=>row.results[index]));
  const issues=root.BettingSlots82.commonIssues(available);
  const clocks=available.map((rows,i)=>{
   const paired=rows.filter(row=>issues.has(row.issue));
   const result=paired.map(row=>row.results[index]);
   return {slot:slots[i],available:rows.length,...summarizeCoverage(name,result),
    successes:paired.filter(row=>row.results[index].hits.length>=3).map(row=>row.issue),
    meanHits:result.length?result.reduce((sum,row)=>sum+row.hits.length,0)/result.length:null};
  });
  return {name,issues,clocks};
 });
}

const list=values=>values===null?'待同刻榜单':values.length?values.map(fmt).join('、'):'空集';
const chip=n=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=49&&root.CandidateDisplay?.pool?root.CandidateDisplay.pool([n]):esc(fmt(n));
const listMarkup=values=>values===null?'待同刻榜单':values.length?values.map(chip).join('、'):'空集';
const items=rows=>rows.length?rows.map(row=>chip(row.value)).join('、'):'无';
const rich=html=>({html});
const cell=value=>value&&typeof value==='object'&&typeof value.html==='string'?value.html:esc(value);
const rank=(row,index)=>row.old[index]+' → '+row.next[index]+(row.delta[index]===0?' 持平':row.delta[index]>0?' ↑'+row.delta[index]:' ↓'+(-row.delta[index]));
const pctChange=value=>(value>0?'+':'')+(value*100).toFixed(3)+' 个百分点';
function table(headers,rows){
 return '<div style="overflow-x:auto;max-width:100%"><table style="width:100%;min-width:420px;font-size:13px"><thead><tr>'+
  headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+
  row.map(value=>'<td>'+cell(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function timingView(timing,scopes){
 const first=scopes[0];
 const rate=row=>row.n?row.h+'/'+row.n+'（'+(100*row.h/row.n).toFixed(1)+'%）':'—';
 const comparisons=scopes.map(i=>timing[i]).map(({name,issues,clocks})=>{
  const n=issues.size,best=Math.max(...clocks.map(row=>row.h));
  const leads=clocks.filter(row=>row.h===best).map(row=>row.slot);
  const note=!n?'缺少五个时点都可配对的期数。':!best?'共同样本里各时点均未覆盖3个正码。':
   leads.length===clocks.length?'五个时点各 '+best+'/'+n+'，持平。':
   leads.join('、')+'的历史覆盖次数最高，为 '+best+'/'+n+'。';
  return '<details'+(name===poolNames[first]?' open':'')+' id="paired-clock144-'+poolNames.indexOf(name)+'"><summary>'+esc(name)+' · '+n+'个共同核对期</summary>'+
   '<p>'+esc(note)+'</p>'+table(['时点','覆盖≥3正码','恰中3／中4至6期数','平均中正码','同宽随机','可配对期／超出共同样本','覆盖期号'],clocks.map(row=>[
     row.slot,rate(row),row.n?row.exactThree+'／'+(row.h-row.exactThree):'—',row.n?row.meanHits.toFixed(2):'—',row.n?(row.baseline/row.n*100).toFixed(1)+'%':'—',
     row.available+'／'+(row.available-row.n),row.successes.map(issue=>issue%1000).join('、')||'—'
   ]))+
   (n?'<p>共同期号 '+esc([...issues].map(issue=>issue%1000).join('、'))+'</p>':'')+'</details>';
 });
 return '<h4 id="paired-timing144">哪个时点更有参考 · 同一批期数</h4><p>每个范围内，五个时点用完全相同的开奖期。单站需要上期和本期同刻榜单。交集、并集需要两站都齐。覆盖数只看6个正码，映射的号码池最多7码。超过共同样本的记录仍在下方逐期明细里。</p>'+
   comparisons.join('')+'<p>覆盖次数相同可先看更早的时点。历史覆盖和同宽随机用于衡量这批资料的参考价值。</p>';
}
function periodClockView(model,scopes){
 const cell=(pool,draw)=>{
  if(!pool)return '缺同刻榜单';
  if(!draw)return rich('待开奖 · '+listMarkup(pool));
  const hits=draw.n.filter(n=>pool.includes(n)),n=hits.length;
  return rich('中'+n+'个 '+(n?'【'+listMarkup(hits)+'】':'')+(n>=3?' · 覆盖三中三':'')+' ｜ 候选 '+listMarkup(pool));
 };
 return '<h4 id="paired-period146">第'+model.period+'期 · 各时点正码命中</h4>'+
  '<p>开奖六正码 '+(model.current.draw?listMarkup(model.current.draw.n):'待核对')+
  '。覆盖三中三表示候选范围含有至少3个正码。实际保存的三码组在复盘逐组核对。</p>'+
  table(['时点',...scopes.map(i=>poolNames[i])],model.periodClocks.map(({time,pools})=>
   [time+(time>'21:00'?'（只核对）':''),...scopes.map(i=>cell(pools[i],model.current.draw))]));
}
function observed(pool,draw,kind,zod,date){
 if(!pool||!draw||(kind==='zodiac'&&!inZodiacYear(date)))return '—';
 const hit=kind==='number'?draw.n.filter(n=>pool.includes(n)):[...new Set(draw.n.concat(draw.t).map(zod))].filter(z=>pool.includes(z));
 const special=kind==='number'?draw.t:zod(draw.t);
 return (kind==='number'?'正码 ':'七球去重 ')+hit.length+(kind==='number'?' 个':' 肖')+(hit.length?'【'+listMarkup(hit)+'】':'')+' · '+(kind==='number'?'特码':'特肖')+(pool.includes(special)?'中 '+chip(special):'未中');
}
function poolControls(pool,label,model,apply,sourceId){
 const copy='<button type="button" data-bet-copy="'+pool.join(',')+'">复制号码</button>';
 if(!apply||!root.PracticalActions)return copy;
 const context={lot:model.lot,targetPeriod:model.period,sourcePeriod:model.period,sourceId,
  slot:model.slot,kind:'number',sourceMode:'seven',originDrawPeriod:model.period-1,referenceMode:'current',
  validUntil:Date.parse(model.current.date+'T21:30:00+08:00')};
 return copy+root.PracticalActions.excludeButtons(pool,label,context,{allowNormalPool:true});
}
function changeView(kind,lot,period){
 const label=kind.kind==='number'?'号码':'生肖',id='paired141-'+lot+'-'+period+'-'+kind.kind;
 return '<h4>'+label+'升降 · 以21:00为终点</h4>'+kind.changes.map(({time,comparison},i)=>{
  const content=!comparison?'<p>两站缺少 '+time+' 或 21:00 的有效榜单，无法判断升降。</p>':
   '<p><b>一起下降</b> '+items(comparison.down)+'<br><b>一起上升</b> '+items(comparison.up)+
   '<br><b>两站两端均持平</b> '+items(comparison.unchanged)+'<br><b>两站变动均在2位内（有变化）</b> '+items(comparison.near)+'</p>'+
   (comparison.hasShares?'<p><b>两站金额占比都下降</b> '+items(comparison.shareDown)+'</p>':'')+
   (i===0?'<details id="'+id+'-ranks"><summary>查看'+label+'排名变化明细</summary>'+
    table(['项目','A站名次','B站名次',...(comparison.hasShares?['A占比变化','B占比变化']:[])],comparison.rows.map(row=>
     [rich(chip(row.value)),rank(row,0),rank(row,1),...(comparison.hasShares?row.share.map(pctChange):[])]))+'</details>':'');
  return i===0?'<p><b>'+time+' → 21:00</b></p>'+content:
   '<details id="'+id+'-'+time.replace(':','')+'"><summary>'+time+' → 21:00</summary>'+content+'</details>';
 }).join('');
}
function view(model,{zod,apply}){
 const {period,slot,current,previous,kinds,history,timing}=model;
 const scopes=model.lot==='la'?[1]:[0,1,2,3];
 const out=['<p>第'+period+'期'+(current.date?' · '+esc(current.date):'')+'。两站各用上期七码在本站 '+slot+' 的排名，映射到本期本站同刻的相同名次。</p>'];
 if(current.conflict||previous.conflict)out.push('<p role="alert">本期或上期开奖记录冲突，相关映射暂停核对。</p>');
 else if(!previous.draw||!previous.date)out.push('<p>缺上期开奖或开奖日期。仍可查看本期同日升降。</p>');
 else if(!current.draw)out.push('<p>本期正码与平肖待开奖核对。</p>');
 out.push(periodClockView(model,scopes),timingView(timing,scopes));
 for(const kind of kinds){
  const label=kind.kind==='number'?'号码':'生肖';
  out.push('<h4>'+slot+' · '+label+'映射与两站交集</h4>');
  for(const i of scopes){
   const pool=kind.pools[i];
   out.push('<div style="margin:6px 0;padding:6px 9px;border-left:3px solid '+(i>=2?'#44738b':'#d5e0ea')+'"><b>'+poolNames[i]+
    '</b> '+listMarkup(pool)+(pool?'（'+pool.length+(kind.kind==='number'?'码':'肖')+'）':'')+
    (current.draw&&pool?'<br><small>'+observed(pool,current.draw,kind.kind,zod,current.date)+'</small>':''));
   if(pool?.length){
    if(kind.kind==='number')out.push('<div>'+poolControls(pool,slot+' '+poolNames[i]+' · 七球号码映射',model,apply,stations[i]||poolNames[i])+'</div>');
    else out.push(' <button type="button" data-bet-copy-z="'+pool.join(',')+'">复制生肖</button>');
   }
   out.push('</div>');
  }
 }
 out.push('<h4>'+slot+' · 号码映射覆盖至少3个正码</h4><p>单站使用本站有效期，交集和并集使用 '+history.entries.length+
  ' 个双站都完整的有效期。只数六个正码。空交集和不足3码照计入分母。缺当期配对 '+history.missingCurrent+' 期，缺上期配对 '+history.missingPrevious+
  ' 期，配对日期或结果冲突 '+history.conflicts+' 期。各期的同宽随机按实际池大小计算。</p>');
 out.push(table(['范围','至少3正码','平均池宽','同宽随机','命中0至6码的期数'],scopes.map(i=>history.summary[i]).map(r=>[
  r.name,r.n?r.h+'/'+r.n+'（'+(r.h*100/r.n).toFixed(1)+'%）':'暂无样本',r.n?(r.width/r.n).toFixed(1)+' 码':'—',
  r.n?(r.baseline*100/r.n).toFixed(1)+'%':'—',r.n?r.hist.join(' / '):'—'
 ])));
 if(history.detailsEntries.length){
  out.push('<details id="paired141-history"><summary>逐期核对正码、候选及命中明细</summary>'+
   table(['期号／日期',...scopes.map(i=>poolNames[i])],history.detailsEntries.slice().reverse().map(entry=>[
    entry.issue%1000+'期 · '+entry.date,...scopes.map(i=>entry.results[i]).map(r=>!r?'缺同刻配对':rich(r.hits.length+' 中／'+r.pool.length+
     ' 码'+(r.hits.length?'【'+listMarkup(r.hits)+'】':'')+'；候选 '+listMarkup(r.pool)))
   ]))+'</details>');
 }
 out.push('<p>升降以名次为准，第2名到第5名为下降。金额占比单独列出。持平只比较两个端点。</p>');
 if(model.lot!=='la')for(const kind of kinds.slice().reverse())out.push(changeView(kind,model.lot,period));
 return out.join('');
}
function panel(lot,period){
 return '<details id="bet-paired141" class="card" data-pair-scope141="'+lot+'|'+period+'"><summary><b>按时点对照 · '+(lot==='la'?'B站映射与正码覆盖':'A/B 前五、映射交集与正码覆盖')+'</b></summary>'+
  '<p><label>核对时点 <select data-pair-slot143>'+root.BettingSlots82.analysisSlots.map(slot=>'<option'+(slot===finalSlot?' selected':'')+'>'+slot+'</option>').join('')+'</select></label> <button type="button" data-pair-refresh141>重读两站留存</button></p><div data-pair-output141></div></details>';
}

const requests=new WeakMap(), rendered=new WeakMap(), retained=new WeakMap();
function paint(panel,out,context){
 const slot=panel.querySelector('[data-pair-slot143]').value;
 const model=build(context.sources,{...context,slot,zod:gz});
 const apply=context.period===NEXT&&!winCurOff()&&!model.current.conflict&&!model.current.draw&&!!model.current.date;
 const current=root.BettingEvidence155?.markets(context.sources,{...context,zod:gz});
 const extra=current&&context.lot!=='la'?'<section data-betting155-comparison><h3>A/B 最新有效榜单 · 前五与映射交集</h3><p>两站可用各自时点。上期到本期的映射在各站内部同刻进行；本期榜单用于开奖前观察，21:30、21:35在排名表中另行核对。</p>'+
  ['z3','lx'].map(game=>root.BettingEvidence155.rankTable(current,game,{zod:gz,draw:current.current.draw,attrs:n=>({'生肖':gz(n),'五行':gwx(n)})})+
  '<details><summary>'+ (game==='lx'?'生肖':'号码') +'前五历史核对与结论</summary>'+root.BettingEvidence155.historyHtml(root.BettingEvidence155.learn(context.sources,{period:context.period,game,zod:gz,slot}),game)+'</details>').join('')+'</section>':'';
 const histAudit=root.MappedSlotAudit178?'<details open id="mapped-slot-audit178"><summary><b>历史真实固定时点映射 · 三中三与特码覆盖</b></summary>'+context.sources.map((sourceData,i)=>context.lot==='la'&&i===0?'':root.MappedSlotAudit178.panel({...sourceData,lot:context.lot},context.sources[1-i],stations[i])).join('')+'</details>':'';
 const markup=histAudit+extra+view(model,{zod:gz,apply});
 if(rendered.get(out)===markup)return;
 const state=root.PracticalActions?.captureView();
 out.innerHTML=markup;
 rendered.set(out,markup);
 root.PracticalActions?.restoreView(state);
}
async function refresh(panel,{force=false}={}){
 if(!panel?.open||requests.has(panel))return;
 const [lot,text]=panel.dataset.pairScope141.split('|'),period=Number(text),target=NEXT;
 const out=panel.querySelector('[data-pair-output141]'),button=panel.querySelector('[data-pair-refresh141]');
 let notice=panel.querySelector('[data-pair-notice141]');
 if(!notice){
  notice=document.createElement('p');notice.setAttribute('data-pair-notice141','');notice.setAttribute('role','status');out.before(notice);
 }
 if(!rendered.has(out)){notice.hidden=false;notice.textContent='正在读取两站已存快照…';}
 button.disabled=true;
 const draws=(typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR).slice();
 const request=Promise.allSettled(stations.map(source=>lot==='la'&&source==='A'?{periods:[],reports:[]}:root.BettingData71.study125(lot,source,draws,period,{force})));
 requests.set(panel,request);
 try{
  const reads=await request;
  if(!panel.isConnected||lot!==CUR_LOT||target!==NEXT)return;
  const missing=reads.flatMap((result,i)=>result.status==='rejected'?[stations[i]+'站']:[]);
  if(missing.length&&rendered.has(out)){
   notice.hidden=false;
   notice.textContent='本次'+missing.join('、')+'读取失败，以下显示上次对照。';
   return;
  }
  notice.textContent=missing.length?'本次'+missing.join('、')+'读取失败。':'';
  notice.hidden=!notice.textContent;
  const sources=reads.map(result=>result.status==='fulfilled'?result.value:{periods:[],reports:[]});
  const histories=root.BettingSlots82.analysisSlots.map(slot=>normalHistory(sources,issueOf(period),slot));
  const context={sources,lot,period,histories,expectedDay:root.BettingSlots82.expectedDay(lot,period,period===target?recordDay160(period):null),draws};
  retained.set(panel,context);
  paint(panel,out,context);
 }catch{
  notice.hidden=false;
  notice.textContent='本次对照未完成，可以重读两站留存。';
 }finally{
  button.disabled=false;
  requests.delete(panel);
 }
}
if(typeof document!=='undefined'){
 document.addEventListener('toggle',event=>{
  const panel=event.target;
  if(panel.id==='bet-paired141'&&!rendered.has(panel.querySelector('[data-pair-output141]')))refresh(panel);
 },true);
 document.addEventListener('change',event=>{
  if(!event.target.matches('[data-pair-slot143]'))return;
  const panel=event.target.closest('#bet-paired141'),context=retained.get(panel);
  if(context)paint(panel,panel.querySelector('[data-pair-output141]'),context);
 });
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-pair-refresh141]');
  if(button)refresh(button.closest('#bet-paired141'),{force:true});
 });
}
root.BettingPaired141={build,clockCoverage,view,panel,refresh};
if(typeof module!=='undefined')module.exports=root.BettingPaired141;
})(typeof window==='undefined'?globalThis:window);
