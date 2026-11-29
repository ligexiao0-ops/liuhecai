(function(root){
'use strict';
const finalSlot='21:00', anchors=['20:30','20:00','19:30','19:00'], stations=['A','B'];
const poolNames=['A站映射','B站映射','A∩B 交集','A∪B 并集'];
const fmt=value=>typeof value==='number'?String(value).padStart(2,'0'):value;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const signature=draw=>JSON.stringify([...draw.n].sort((a,b)=>a-b).concat(draw.t));
const inZodiacYear=date=>date>='2026-02-17'&&date<='2026-12-31';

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
  return [...new Set(draw.n.concat(draw.t).map(n=>latest[old.indexOf(kind==='number'?n:zod(n))]))];
 });
 const [a,b]=stationPools;
 return [...stationPools,a&&b?a.filter(value=>b.includes(value)):null,a&&b?[...new Set(a.concat(b))]:null];
}

function normalHistory(sources,cutoff){
 const reports=sources.map(source=>source.reports.find(row=>row.slot===finalSlot)?.report);
 const maps=reports.map(report=>new Map((report?.items||[]).map(row=>[Number(row.issue),row])));
 const rejected=new Set(reports.flatMap(report=>(report?.conflicts||[]).map(row=>Number(row.issue))));
 const issues=[...new Set([...maps.flatMap(map=>[...map.keys()]),...rejected])].filter(issue=>issue<=cutoff).sort((a,b)=>a-b);
 const entries=[];
 let missingCurrent=0,missingPrevious=0,conflicts=0;
 for(const issue of issues){
  const current=maps.map(map=>map.get(issue)),previous=maps.map(map=>map.get(issue-1));
  if(rejected.has(issue)||rejected.has(issue-1)){conflicts++;continue;}
  if(current.some(row=>!row)){missingCurrent++;continue;}
  if(previous.some(row=>!row)){missingPrevious++;continue;}
  if(!matchingDraw(...current)||!matchingDraw(...previous)||previous[0].date>=current[0].date){conflicts++;continue;}
  const pools=mappedPools(previous.map(row=>row.snapshot),current.map(row=>row.snapshot),previous[0].draw,'number');
  const results=pools.map(pool=>({
   pool,hits:current[0].draw.n.filter(n=>pool.includes(n)),baseline:root.BettingLab133.coverage(pool.length)
  }));
  entries.push({issue,date:current[0].date,results});
 }
 const summary=poolNames.map((name,i)=>{
  const hist=Array(7).fill(0);
  let width=0,baseline=0;
  for(const entry of entries){
   const result=entry.results[i];
   hist[result.hits.length]++;
   width+=result.pool.length;
   baseline+=result.baseline;
  }
  return {name,hist,n:entries.length,h:hist.slice(3).reduce((sum,count)=>sum+count,0),width,baseline};
 });
 return {entries,summary,missingCurrent,missingPrevious,conflicts};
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

function build(sources,{lot,period,expectedDay,draws=[],zod}){
 const context=p=>{
  const records=sources.map(source=>source.periods.find(row=>Number(row.period)===p&&Number(row.issue)===2026000+p));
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
 const current=context(period),previous=context(period-1);
 const dateOrder=previous.date&&current.date&&previous.date<current.date;
 const kinds=['number','zodiac'].map(kind=>{
  const final=stations.map((_,i)=>current.snapshot(i,finalSlot,kind));
  const initial=stations.map((_,i)=>dateOrder?previous.snapshot(i,finalSlot,kind):null);
  const zodiacOk=inZodiacYear(previous.date)&&inZodiacYear(current.date);
  const pools=mappedPools(initial,final,previous.draw,kind,zodiacOk?zod:null);
  const changes=anchors.map(time=>({time,comparison:movements(stations.map((_,i)=>current.snapshot(i,time,kind)),final,kind)}));
  return {kind,final,pools,changes};
 });
 return {lot,period,current,previous,kinds,history:normalHistory(sources,2026000+period)};
}

const list=values=>values===null?'待同刻榜单':values.length?values.map(fmt).join('、'):'空集';
const items=rows=>rows.length?rows.map(row=>fmt(row.value)).join('、'):'无';
const rank=(row,index)=>row.old[index]+' → '+row.next[index]+(row.delta[index]===0?' 持平':row.delta[index]>0?' ↑'+row.delta[index]:' ↓'+(-row.delta[index]));
const pctChange=value=>(value>0?'+':'')+(value*100).toFixed(3)+' 个百分点';
function table(headers,rows){
 return '<div style="overflow-x:auto;max-width:100%"><table style="width:100%;min-width:420px;font-size:13px"><thead><tr>'+
  headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+
  row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function observed(pool,draw,kind,zod,date){
 if(!pool||!draw||(kind==='zodiac'&&!inZodiacYear(date)))return '—';
 const hit=kind==='number'?draw.n.filter(n=>pool.includes(n)):[...new Set(draw.n.map(zod))].filter(z=>pool.includes(z));
 const special=kind==='number'?draw.t:zod(draw.t);
 return (kind==='number'?'正码 ':'平肖 ')+hit.length+' 个'+(hit.length?'【'+list(hit)+'】':'')+' · '+(kind==='number'?'特码':'特肖')+(pool.includes(special)?'中 '+fmt(special):'未中');
}
function poolControls(pool,label,model,apply){
 const copy='<button type="button" data-bet-copy="'+pool.join(',')+'">复制号码</button>';
 if(!apply||!root.PracticalActions)return copy;
 const context={lot:model.lot,targetPeriod:model.period,sourcePeriod:model.period,sourceId:'A∩B／A∪B',
  slot:finalSlot,kind:'number',sourceMode:'seven',originDrawPeriod:model.period-1,referenceMode:'current',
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
     [fmt(row.value),rank(row,0),rank(row,1),...(comparison.hasShares?row.share.map(pctChange):[])]))+'</details>':'');
  return i===0?'<p><b>'+time+' → 21:00</b></p>'+content:
   '<details id="'+id+'-'+time.replace(':','')+'"><summary>'+time+' → 21:00</summary>'+content+'</details>';
 }).join('');
}
function view(model,{zod,apply}){
 const {period,current,previous,kinds,history}=model;
 const out=['<p>第'+period+'期'+(current.date?' · '+esc(current.date):'')+'。两站各用上期七码在本站21:00的排名，映射到本期本站相同名次。</p>'];
 if(current.conflict||previous.conflict)out.push('<p role="alert">本期或上期开奖记录冲突，相关映射暂停核对。</p>');
 else if(!previous.draw||!previous.date)out.push('<p>缺上期开奖或开奖日期。仍可查看本期同日升降。</p>');
 else if(!current.draw)out.push('<p>本期正码与平肖待开奖核对。</p>');
 for(const kind of kinds){
  const label=kind.kind==='number'?'号码':'生肖';
  out.push('<h4>21:00 · '+label+'映射与两站交集</h4>');
  for(const [i,pool] of kind.pools.entries()){
   out.push('<div style="margin:6px 0;padding:6px 9px;border-left:3px solid '+(i>=2?'#44738b':'#d5e0ea')+'"><b>'+poolNames[i]+
    '</b> '+esc(list(pool))+(pool?'（'+pool.length+(kind.kind==='number'?'码':'肖')+'）':'')+
    (current.draw&&pool?'<br><small>'+esc(observed(pool,current.draw,kind.kind,zod,current.date))+'</small>':''));
   if(pool?.length&&i>=2){
    if(kind.kind==='number')out.push('<div>'+poolControls(pool,'21:00 '+poolNames[i]+' · 七球号码映射',model,apply)+'</div>');
    else out.push(' <button type="button" data-bet-copy-z="'+pool.join(',')+'">复制生肖</button>');
   }
   out.push('</div>');
  }
 }
 out.push('<h4>21:00 · 号码映射覆盖至少3个正码</h4><p>四组共用 '+history.entries.length+
  ' 个截至所选期的有效期，仅数六个正码。空交集和不足3码照计入分母。缺当期配对 '+history.missingCurrent+' 期，缺上期配对 '+history.missingPrevious+
  ' 期，配对日期或结果冲突 '+history.conflicts+' 期。各期的同宽随机按实际池大小计算。</p>');
 out.push(table(['范围','至少3正码','平均池宽','同宽随机','命中0至6码的期数'],history.summary.map(r=>[
  r.name,r.n?r.h+'/'+r.n+'（'+(r.h*100/r.n).toFixed(1)+'%）':'暂无样本',r.n?(r.width/r.n).toFixed(1)+' 码':'—',
  r.n?(r.baseline*100/r.n).toFixed(1)+'%':'—',r.n?r.hist.join(' / '):'—'
 ])));
 const union=history.summary[3];
 if(union.n){
  out.push('<p>两站并集历史覆盖至少3个正码 '+union.h+'/'+union.n+' 期。可结合平均池宽和同宽随机基准，判断是否值得放入三中三候选池。单组仍按实际选出的三个号码逐组核对。</p>');
  out.push('<details id="paired141-history"><summary>逐期核对命中号码</summary>'+
   table(['期号／日期',...poolNames],history.entries.slice().reverse().map(entry=>[
    entry.issue%1000+'期 · '+entry.date,...entry.results.map(r=>r.hits.length+' 中／'+r.pool.length+' 码'+(r.hits.length?'【'+list(r.hits)+'】':''))
   ]))+'</details>');
 }
 out.push('<p>升降以名次为准，第2名到第5名为下降。金额占比单独列出。持平只比较两个端点。</p>');
 for(const kind of kinds.slice().reverse())out.push(changeView(kind,model.lot,period));
 return out.join('');
}
function panel(lot,period){
 return '<details id="bet-paired141" class="card" data-pair-scope141="'+lot+'|'+period+'"><summary><b>21:00 两站对照 · 映射交集、升降与正码覆盖</b></summary>'+
  '<p><button type="button" data-pair-refresh141>重读两站留存</button></p><div data-pair-output141></div></details>';
}

const requests=new WeakMap(), rendered=new WeakMap();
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
 const request=Promise.allSettled(stations.map(source=>root.BettingData71.study125(lot,source,draws,target,{force})));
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
  const model=build(sources,{lot,period,expectedDay:root.BettingSlots82.expectedDay(lot,period,period===target?pToDate(period):null),
   draws,zod:gz});
  const apply=period===target&&!winCurOff()&&!model.current.conflict&&!model.current.draw&&!!model.current.date;
  const markup=view(model,{zod:gz,apply});
  if(rendered.get(out)!==markup){
   const state=root.PracticalActions?.captureView();
   out.innerHTML=markup;
   rendered.set(out,markup);
   root.PracticalActions?.restoreView(state);
  }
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
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-pair-refresh141]');
  if(button)refresh(button.closest('#bet-paired141'),{force:true});
 });
}
root.BettingPaired141={build,view,panel,refresh};
if(typeof module!=='undefined')module.exports=root.BettingPaired141;
})(typeof window==='undefined'?globalThis:window);
