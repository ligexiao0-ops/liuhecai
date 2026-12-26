(function(root){
'use strict';
const issueOf=p=>Number(p)>1000?Number(p):2026000+Number(p);
const animals=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'],balls=Array.from({length:49},(_,i)=>i+1);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zs=s=>(s?.zodiacs||[]).map(x=>typeof x==='string'?x:x.z);
const ns=s=>(s?.numbers||[]).map(x=>typeof x==='number'?x:x.n);
const flat=s=>(s?.flatZodiacs||[]).map(x=>typeof x==='string'?x:x.z);
const valid=(a,universe)=>a.length===universe.length&&new Set(a).size===a.length&&a.every(x=>universe.includes(x));
function choose(n,k){if(k<0||k>n)return 0;let a=1;for(let i=1;i<=k;i++)a=a*(n-i+1)/i;return a;}
function zero(size,k){return choose(49-size,k)/choose(49,k);}
function stats(tests,zodiac=false){
  const n=tests.length,sum=k=>tests.reduce((a,t)=>a+t[k],0);
  if(zodiac)return {n,sevenZero:sum('sevenZero'),specialZero:sum('specialZero'),linkedFull:sum('linkedFull'),
   baseSpecial:sum('baseSpecial'),meanZodiac:n?sum('seven')/n:null};
  return {n,normalZero:sum('normalZero'),specialZero:sum('specialZero'),triple:sum('triple'),baseNormal:sum('baseNormal'),baseSpecial:sum('baseSpecial'),baseTriple:sum('baseTriple'),meanNormal:n?sum('normalCount')/n:null};
}
function evaluate(pool,draw,zod,zodiac=false){
  if(zodiac){
   const chosen=new Set(pool),actual=new Set(draw.n.concat(draw.t).map(zod));
   const hits=[...chosen].filter(z=>actual.has(z)),special=zod(draw.t);
   return {zodiacHits:hits,seven:hits.length,sevenZero:Number(!hits.length),specialZero:Number(!chosen.has(special)),
    linkedFull:Number(chosen.size>0&&hits.length===chosen.size),baseSpecial:1-balls.filter(n=>chosen.has(zod(n))).length/49};
  }
  const p=new Set(pool),normal=draw.n.filter(n=>p.has(n)).length;
  let triple=0;for(let k=3;k<=6;k++)triple+=choose(p.size,k)*choose(49-p.size,6-k)/choose(49,6);
  return {normalZero:Number(!normal),specialZero:Number(!p.has(draw.t)),triple:Number(normal>=3),normalCount:normal,baseNormal:zero(p.size,6),baseSpecial:1-p.size/49,baseTriple:triple};
}
const rules=[
  {id:'sameNumber',label:'当期两站同名次号码',pool:(a,b)=>ns(a).filter((n,i)=>n===ns(b)[i])},
  {id:'sameZodiac',label:'当期两站同名次生肖',zodiac:true,pool:(a,b)=>zs(a).filter((z,i)=>z===zs(b)[i])},
  {id:'previousNumber',label:'上期两站同名次号码→本期',previous:true,pool:(a,b)=>ns(a).filter((n,i)=>n===ns(b)[i])},
  {id:'previousZodiac',label:'上期两站同名次生肖→本期',previous:true,zodiac:true,pool:(a,b)=>zs(a).filter((z,i)=>z===zs(b)[i])},
  ...['A','B','flat'].map(key=>({id:'nine'+key,label:(key==='flat'?'B站独立平特':key+'站生肖榜')+'前九肖',zodiac:true,nine:true,source:key==='A'?'A':'B',pool:(a,b)=>key==='A'?zs(a).slice(0,9):key==='B'?zs(b).slice(0,9):valid(flat(b),animals)?flat(b).slice(0,9):null}))
];
function analyze(aItems,bItems,{zod,target,currentA,currentB}={}){
  const clean=items=>new Map(items.filter(r=>valid(ns(r.snapshot),balls)&&valid(zs(r.snapshot),animals)&&r.date>='2026-02-17'&&r.date<='2027-02-05').map(r=>[Number(r.issue),r]));
  const A=clean(aItems),B=clean(bItems),paired=[...A.keys()].filter(i=>B.has(i)).sort((a,b)=>a-b);
  const conflicts=paired.filter(i=>A.get(i).date!==B.get(i).date||JSON.stringify([...A.get(i).draw.n].sort((a,b)=>a-b).concat(A.get(i).draw.t))!==JSON.stringify([...B.get(i).draw.n].sort((a,b)=>a-b).concat(B.get(i).draw.t)));
  const usable=paired.filter(i=>!conflicts.includes(i));
  const rows=rules.map(rule=>{
    const tests=[];let empty=0,missing=0;
    const ruleIssues=rule.source?[...(rule.source==='A'?A:B).keys()].filter(i=>!conflicts.includes(i)).sort((a,b)=>a-b):usable;
    for(const issue of ruleIssues){
      const sourceIssue=rule.previous?issue-1:issue;
      if(!ruleIssues.includes(sourceIssue)){missing++;continue;}
      const pool=rule.pool(A.get(sourceIssue)?.snapshot,B.get(sourceIssue)?.snapshot);
      if(!pool?.length){empty++;continue;}
      const draw=(rule.source==='B'?B.get(issue):A.get(issue)).draw,hit=evaluate(pool,draw,zod,rule.zodiac);
      tests.push({...hit,issue,pool});
    }
    const previousIssue=target?issueOf(target)-1:null;
    const aa=rule.previous?A.get(previousIssue)?.snapshot:currentA,bb=rule.previous?B.get(previousIssue)?.snapshot:currentB;
    const current=(rule.source==='A'?aa:rule.source==='B'?bb:aa&&bb)?rule.pool(aa,bb):null,split=Math.floor(tests.length*.7);
    return {...rule,tests,...stats(tests,rule.zodiac),early:stats(tests.slice(0,split),rule.zodiac),check:stats(tests.slice(split),rule.zodiac),empty,missing,current};
  });
  return {target,a:A.size,b:B.size,paired:paired.length,conflicts:conflicts.length,n:usable.length,rows};
}
const rate=(h,n)=>n?h+'/'+n+'（'+(100*h/n).toFixed(1)+'%）':'暂无样本';
function table(heads,rows){return '<div style="overflow-x:auto"><table style="min-width:650px;width:100%;font-size:12px"><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</table></div>';}
function html(report){
  return '<h4>两站同排名／前九肖验证</h4><p>A站有效 '+report.a+'期，B站有效 '+report.b+'期，同期同刻可配对 '+report.paired+'期，开奖冲突 '+report.conflicts+'期，实际核对 '+report.n+'期。下表每条规则每期仅计一次，空集合跳过，不记成排除成功。</p>'
    +table(['号码规则','有效期／空组／缺上期','正码全避开','特码避开','池内至少3个正码','平均中正码'],report.rows.filter(r=>!r.zodiac).map(r=>[r.label,r.n+' / '+r.empty+' / '+r.missing,rate(r.normalZero,r.n),rate(r.specialZero,r.n),rate(r.triple,r.n),r.meanNormal?.toFixed(2)??'—']))
    +table(['生肖规则','有效期／空组／缺上期','七球未见候选肖','特肖避开','候选生肖全出现','平均覆盖几肖'],report.rows.filter(r=>r.zodiac).map(r=>[r.label,r.n+' / '+r.empty+' / '+r.missing,rate(r.sevenZero,r.n),rate(r.specialZero,r.n),rate(r.linkedFull,r.n),r.meanZodiac?.toFixed(2)??'—']))
    +report.rows.filter(r=>r.current?.length).map(r=>'<p><b>'+esc(r.label)+'</b> 【'+r.current.map(x=>esc(typeof x==='number'?String(x).padStart(2,'0'):x)).join('、')+'】'+(r.nine?' · 连肖候选池 <button type="button" data-nine125="'+r.current.join(',')+'" data-target125="'+report.target+'">应用到本期九肖①</button>':'')+'。</p>').join('')
    +report.rows.filter(r=>r.nine).map(r=>'<p>'+esc(r.label)+'覆盖的七球不同生肖数分布 '+Array.from({length:8},(_,k)=>k+'肖 '+r.tests.filter(t=>t.seven===k).length+'期').join(' · ')+'。不等于九连肖全中。</p>').join('')
    +'<p>前九肖集合可以连续两期相同，名次顺序相同也并非不可能。两站同排名只是待检验特征；正码避开、特码避开和三中三至少3码分开核对。多规则筛选所得表现不等于下期保证。</p>';
}
function attributesRaw126(rows,attrs,model){
  if(!rows.length)return '<p>没有可用开奖记录。</p>';
  const keys=['单双','大小','合数单双','波色','五行','家野','尾数'],latest=model.compute(rows,attrs,keys),tests=[];
  for(let i=Math.max(20,rows.length-30);i<rows.length;i++){
    if(rows[i-1].p+1!==rows[i].p)continue;
    const prior=model.compute(rows.slice(0,i),attrs,keys);
    tests.push({actual:attrs(rows[i].t),selected:Object.fromEntries(keys.map(k=>[k,prior.evidence[k][0]]))});
  }
  const normal=[];
  for(const key of ['生肖','尾数']){
    const recent=rows.slice(-60),values=[...new Set(balls.map(n=>attrs(n)[key]))];
    const scored=values.map(v=>{const size=balls.filter(n=>attrs(n)[key]===v).length,base=1-zero(size,6),hits=recent.filter(r=>r.n.some(n=>attrs(n)[key]===v)).length;return {v,size,base,hits,n:recent.length,estimate:(hits+24*base)/(recent.length+24)};}).sort((a,b)=>(a.estimate-a.base)-(b.estimate-b.base));
    const lo=scored[0],hi=scored.at(-1);
    normal.push([key,'候选保留 '+hi.v,rate(hi.hits,hi.n),'候选排除 '+lo.v,rate(lo.n-lo.hits,lo.n),'排除随机 '+(100*(1-lo.base)).toFixed(1)+'%']);
  }
  return '<h4>特码各属性候选 · 每项明确给出一个选择</h4><p>依据截至第'+rows.at(-1).p+'期的记录重新计算；历史回算逐期只使用此前资料；回算并非当时提前保存的推荐成绩。相同建议可能连续出现，不为变化而随机更换。</p>'+table(['属性','本期候选','对应码数','近30期逐期回算','同宽随机','候选排除'],keys.map(k=>{const a=latest.evidence[k],top=a[0],hit=tests.filter(t=>t.actual[k]===t.selected[k].v).length,base=tests.length?tests.reduce((n,t)=>n+t.selected[k].base,0)/tests.length:0;return [k,top.v,top.width,rate(hit,tests.length),tests.length?(100*base).toFixed(1)+'%':'—',a.at(-1).v];}))+'<h4>正码／平肖候选保留与排除</h4>'+table(['属性','保留观察','过去60期出现','排除观察','过去60期全避开','基准'],normal)+'<p>正码候选按近60期相对同宽基准排序，属于当前样本内探索，还未获得前向验证。特码表为不同属性各自的选择，不能把这些属性的概率相乘，也不会自动叠加排除。排除一个生肖或尾数会同时排走其中可能开出的号码。</p>';
}
const attributeCache126=new Map();
function attributes125(rows,attrs,model){const key=JSON.stringify([rows.slice(-90),balls.map(attrs)]);if(attributeCache126.has(key))return attributeCache126.get(key);const html=attributesRaw126(rows,attrs,model);if(attributeCache126.size>=3)attributeCache126.delete(attributeCache126.keys().next().value);attributeCache126.set(key,html);return html;}
function migration127(a,b,{zod,target,currentA,currentB}={}){
 const maps=[a,b].map(rows=>new Map(rows.map(r=>[Number(r.issue),r]))),same=(x,y)=>x&&y&&x.date===y.date&&x.draw.t===y.draw.t&&x.draw.n.slice().sort((a,b)=>a-b).join()===y.draw.n.slice().sort((a,b)=>a-b).join();
 function move(previous,current,kind,mode){
  if(!previous||!valid(ns(previous.snapshot),balls)||!valid(zs(previous.snapshot),animals))return null;
  const old=kind==='number'?ns(previous.snapshot):zs(previous.snapshot),ready=!!current&&valid(ns(current),balls)&&valid(zs(current),animals),next=kind==='number'?ns(current):zs(current),numbers=mode==='special'?[previous.draw.t]:previous.draw.n.concat(previous.draw.t),values=numbers.map(n=>kind==='number'?n:zod(n));
  const positions=[...new Set(values.map(v=>old.indexOf(v)))];if(positions.some(i=>i<0))return null;
  return {positions:positions.map(i=>i+1),pool:ready?positions.map(i=>next[i]):null,details:numbers.map((n,i)=>({position:mode==='special'||i===6?'特码':'正码'+(i+1),number:n,zodiac:zod(n),rank:old.indexOf(values[i])+1,mapped:ready?next[old.indexOf(values[i])]:null})),sourcePeriod:previous.period??Number(previous.issue)%1000,previousUpdated:previous.snapshot.websiteUpdatedAt,currentUpdated:current?.websiteUpdatedAt};
 }
 const groups=[];
 for(const mode of ['seven','special'])for(const kind of ['number','zodiac'])for(const source of (mode==='special'?['A','B']:['A','B','intersection','union'])){
  const combine=(x,y)=>source==='A'?(x?.pool??null):source==='B'?(y?.pool??null):!x?.pool||!y?.pool?null:source==='intersection'?x.pool.filter(v=>y.pool.includes(v)):[...new Set(x.pool.concat(y.pool))];
  const tests=[];let empty=0;
  const issues=[...new Set([...maps[0].keys(),...maps[1].keys()])].sort((a,b)=>a-b);
  for(const issue of issues){
   if(maps[0].has(issue)&&maps[1].has(issue)&&!same(maps[0].get(issue),maps[1].get(issue)))continue;
   const prev=maps.map(m=>m.get(issue-1));
   if(prev[0]&&prev[1]&&!same(prev[0],prev[1])||['intersection','union'].includes(source)&&!same(prev[0],prev[1]))continue;
   const current=maps.map(m=>m.get(issue)),moved=maps.map((m,i)=>move(prev[i]?.date&&current[i]?.date&&prev[i].date>=current[i].date?null:prev[i],current[i]?.snapshot,kind,mode)),pool=combine(...moved),draw=(source==='B'?current[1]:current[0])?.draw;
   if(!pool||!draw)continue;if(!pool.length){empty++;continue;}
   tests.push({...evaluate(pool,draw,zod,kind==='zodiac'),issue});
  }
  const previous=maps.map(m=>m.get(issueOf(target)-1)),moved=[move(previous[0],currentA,kind,mode),move(previous[1],currentB,kind,mode)];
  const conflict=previous[0]&&previous[1]&&!same(previous[0],previous[1]);
  const current=conflict||(['intersection','union'].includes(source)&&!same(previous[0],previous[1]))?null:combine(...moved);
  groups.push({kind,mode,source,current,samplePeriods:tests.map(t=>t.issue%1000),positions:source==='A'?moved[0]?.positions:source==='B'?moved[1]?.positions:null,details:source==='A'?moved[0]?.details:source==='B'?moved[1]?.details:null,sourcePeriod:source==='A'?moved[0]?.sourcePeriod:source==='B'?moved[1]?.sourcePeriod:null,previousUpdated:source==='A'?moved[0]?.previousUpdated:moved[1]?.previousUpdated,currentUpdated:source==='A'?moved[0]?.currentUpdated:moved[1]?.currentUpdated,...stats(tests,kind==='zodiac'),empty});
 }
 return {target,groups};
}
function migrationHtml127(report){
 const names={A:'A站迁移',B:'B站迁移',intersection:'两站迁移交集',union:'两站迁移并集'};
 return '<section class="card"><h3>A／B分站生肖与号码 · 上期名次迁移选择／排除</h3><p>勾选映射号码后加入三中三池。多组自动合并去重，池内号码可再组合。</p>'+report.groups.map(r=>{
  const label=(r.mode==='special'?(r.kind==='number'?'上期特码单名次 · ':'上期特肖单名次 · '):'上期七球名次 · ')+(r.kind==='number'?'号码 · ':'生肖 · ')+names[r.source];
  const mapping=r.details?'<p>上期第'+r.sourcePeriod+'期 → 本期第'+report.target+'期，同一来源、同一时点</p>'+table(['上期开奖位置','上期号码','上期生肖','上期'+(r.kind==='number'?'号码投注':'生肖投注')+'排名','本期该名次对应'+(r.kind==='number'?'号码':'生肖')],r.details.map(d=>[d.position,String(d.number).padStart(2,'0'),d.zodiac,'第'+d.rank+'名',d.mapped===null?'待本期同刻榜单':typeof d.mapped==='number'?String(d.mapped).padStart(2,'0'):d.mapped])):'';
  const body=r.current===null?'<p>缺少上期或本期同刻榜单，暂不生成。</p>':!r.current?.length?'<p>交集为空，未添加其他项目。</p>':'<p>'+r.current.map(v=>'<label style="display:inline-block;padding:4px"><input type="checkbox" data-migration-value127="'+v+'" checked> '+(typeof v==='number'?String(v).padStart(2,'0'):esc(v))+'</label>').join(' ')+'</p><p><select data-migration-game127>'+(r.kind==='zodiac'?'<option value="lx">连肖N选K候选生肖</option>':'<option value="z3">三中三号码池</option><option value="te">特码号码池</option>')+'</select> <button data-migration-action127="copy">复制勾选项</button> <button type="button" data-migration-action127="pick">加入所选候选池</button> <button data-migration-action127="exclude">排除勾选项</button>'+(r.kind==='zodiac'&&r.current.length>=5?' <button data-migration-action127="max4">本组最多取4肖</button>':'')+'</p><small data-migration-status140 role="status" style="display:block;min-height:1.4em;line-height:1.4;overflow-x:auto;white-space:nowrap"></small>';
  return '<div style="border:1px solid #d9e3ea;padding:8px;margin:6px 0" data-migration-card127 data-review-only="'+(report.reviewOnly?'1':'0')+'" data-deadline="'+(report.deadline||'')+'" data-target="'+report.target+'" data-lot="'+esc(CUR_LOT)+'" data-kind="'+r.kind+'" data-label="'+esc(label)+'"><b>'+esc(label)+'</b>'+(r.positions?'<p>上期名次【'+r.positions.join('、')+'】</p>':'')+'<p>原站更新 '+esc(r.previousUpdated||'未知')+' → '+esc(r.currentUpdated||'尚未取得')+'。采集同刻不一定代表源站更新同刻。</p>'+mapping+body+'<p>本项有效期号【'+(r.samplePeriods||[]).join('、')+'】</p><p>历史有效 '+r.n+'期；'+(r.kind==='zodiac'?(r.mode==='special'?'特肖命中 '+rate(r.n-r.specialZero,r.n):'七球去重生肖组全中 '+rate(r.linkedFull,r.n)+'；平均覆盖 '+(r.meanZodiac?.toFixed(2)??'—')+' 肖'):'正码全避开 '+rate(r.normalZero,r.n)+'；特码避开 '+rate(r.specialZero,r.n)+'；池内至少3正码 '+rate(r.triple,r.n))+'。'+'空组 '+r.empty+'期未算成功。</p></div>';
 }).join('')+'</section>';
}
function archiveBuild129(a,b,target,zod){return BettingSlots82.analysisSlots.map(slot=>{
 const rows=x=>x.reports.find(r=>r.slot===slot)?.report.items||[];
 const period=x=>x.periods?.find(p=>Number(p.period)===target);
 const valid=x=>{
  const record=period(x),s=record?.timeSlots?.[slot],delay=Date.parse(s?.collectedAt)-Date.parse(s?.scheduledAt);
  const scheduled=BettingSlots82.day(record?.result?.date)||BettingSlots82.expectedDay(x.lot||CUR_LOT,target,pToDate(target));
  return s&&BettingAnalysis71.validRanks(s)&&BettingSlots82.observedOn(s,scheduled)&&delay>=0&&delay<=60000&&s.scheduledAt?.slice(11,16)===slot&&!s.resultSeenAtCollection?s:null;
 };
 return {slot,report:migration127(rows(a),rows(b),{zod,target,currentA:valid(a),currentB:valid(b)})};
});}
let archiveDb129;
function db129(){return archiveDb129||(archiveDb129=new Promise((resolve,reject)=>{const r=indexedDB.open('rank-migration129',1);r.onupgradeneeded=()=>r.result.createObjectStore('pools',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);}));}
async function retain129(lot,records){const db=await db129();return new Promise((resolve,reject)=>{const tx=db.transaction('pools','readwrite'),store=tx.objectStore('pools');for(const r of records)for(const group of r.report.groups){if(!Array.isArray(group.current))continue;const id=[lot,r.report.target,r.slot,group.kind,group.source,group.mode||'seven'].join('|'),req=store.get(id);req.onsuccess=()=>{if(!req.result)store.add({id,lot,target:r.report.target,slot:r.slot,group,createdAt:new Date().toISOString(),origin:'archive-reconstruction'});};}tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
async function read129(lot,target){const db=await db129();return new Promise((resolve,reject)=>{const q=db.transaction('pools').objectStore('pools').getAll();q.onsuccess=()=>resolve(q.result.filter(r=>r.lot===lot&&(target==null||r.target===target)));q.onerror=()=>reject(q.error);});}
const view130=new Map();
function compact130(records,retained,lot,period,a,b){
 const key=lot+'|'+period;const entries=records.flatMap(r=>r.report.groups.filter(g=>['A','B'].includes(g.source)).map(g=>{const old=period!==NEXT?retained.find(x=>x.slot===r.slot&&x.group.kind===g.kind&&x.group.source===g.source&&(x.group.mode||'seven')===(g.mode||'seven'))?.group:null;return {slot:r.slot,target:period,group:old?{...g,current:old.current,details:old.details,positions:old.positions,sourcePeriod:old.sourcePeriod}:g};}));
 view130.set(key,entries);if(view130.size>4)view130.delete(view130.keys().next().value);
 const results=[a,b].map(x=>x.reports.flatMap(r=>r.report.items).find(r=>r.period===period)?.draw),d=results[0]||results[1],conflict=results.every(Boolean)&&(results[0].t!==results[1].t||results[0].n.slice().sort().join()!==results[1].n.slice().sort().join());
 const alreadyDrawn=!!d||[a,b].some(source=>source.periods?.some(row=>Number(row.period)===period&&row.result));
 const deadline=Date.parse(BettingSlots82.expectedDay(lot,period,pToDate(period))+'T21:30:00+08:00');
 const reviewOnly=period!==NEXT||alreadyDrawn||!Number.isFinite(deadline);
 const settled=group=>{if(conflict)return '开奖冲突，暂停核对';if(!d)return '待开奖／待录入';if(!group.current?.length)return '无有效候选';const pool=group.current;if(group.kind==='zodiac'){
 if(group.mode==='special')return '实开特肖 '+gz(d.t)+' · '+(pool.includes(gz(d.t))?'中':'未中');
 const h=[...new Set(pool)].filter(z=>new Set(d.n.concat(d.t).map(gz)).has(z));
 return '七球去重命中 '+h.length+' 肖【'+(h.join('、')||'无')+'】';
 }
 if(group.mode==='special')return '实开特码 '+d.t+' · '+(pool.includes(d.t)?'中':'未中');
 const hit=d.n.filter(n=>pool.includes(n));return '正码 '+hit.length+'个【'+hit.join('、')+'】；特码 '+(pool.includes(d.t)?'中 '+d.t:'未中');};
 const name={A:'A站',B:'B站',intersection:'交集',union:'并集'},format=pool=>pool===null?'缺少同刻资料':pool.length?pool.map(v=>typeof v==='number'?String(v).padStart(2,'0'):v).join('、'):'空集';
 return '<p>按时点分组，A、B站各自独立。所有候选都保留在这里；点“复制／排除”只展开当前一项。</p><p><b>本期核对</b>：每组分别统计，不跨组相加。</p>'+records.map(record=>'<section style="margin:12px 0;padding:8px;border:1px solid #d9e3ea;border-radius:9px"><h4 style="margin:4px 0 8px">'+record.slot+(record.slot>='21:30'?' · 最终观察':' · 开奖前观察')+'</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">'+['A','B'].map(source=>'<div data-source-card133="'+source+'" style="padding:9px;border-radius:7px;background:'+(source==='A'?'#f0f7ff':'#faf3ff')+'"><b style="color:'+(source==='A'?'#155baa':'#7e379f')+'">'+source+'站 · 第'+period+'期</b>'+entries.filter(r=>r.slot===record.slot&&r.group.source===source).map(r=>{const g=r.group,index=entries.indexOf(r),label=g.mode==='special'?(g.kind==='number'?'上期特码单名次':'上期特肖单名次'):(g.kind==='number'?'七球号码位次':'七球生肖位次');return '<div data-option133 style="padding:9px 0;border-top:1px solid #dbe3eb;margin-top:7px"><div style="font-size:12px;color:#4d5965">'+label+'</div><div style="font-size:15px;font-weight:600;color:#111;line-height:1.8;word-break:break-word">'+esc(format(g.current))+'</div><small>上期名次 '+(g.positions?.join('、')||'暂无')+' · '+esc(settled(g))+'</small><div><button data-pool-open130="'+index+'" data-view130="'+esc(key)+'" data-pool-row132="'+esc(JSON.stringify({...r,lot,reviewOnly,deadline}))+'" style="margin-top:5px">复制／排除／排名明细</button></div></div>';}).join('')+'</div>').join('')+'</div></section>').join('')+'<p>号码按球核对，生肖按七球去重核对。上期特肖单名次只与本期特肖对照。</p><details><summary>其他迁移策略历史统计</summary>'+weak130(entries)+'</details>';

}
function weak130(entries){const rows=entries.filter(r=>r.group.kind==='number'&&r.group.mode==='seven'&&r.group.n>0).map(r=>{const g=r.group;return {r,delta:g.triple/g.n-g.baseTriple/g.n};}).sort((a,b)=>a.delta-b.delta).slice(0,4);return '<h4>表现偏低的三中三范围 · 供反向观察</h4>'+table(['时点／来源','类型','≥3正码／有效期','同池宽随机','差值','解释'],rows.map(({r,delta})=>{const g=r.group;return [r.slot+' '+g.source,'号码',rate(g.triple,g.n),(100*g.baseTriple/g.n).toFixed(1)+'%',(100*delta).toFixed(1)+'个百分点',g.n<12?'不足12期，先观察':'样本内比较，不能直接认定下期全避开'];}));}
async function history129(a,b,lot,target,slot){
 let savedPeriods=[];try{savedPeriods=(await read129(lot,null)).map(r=>r.target);}catch{}
 const allPeriods=[...new Set([target,...savedPeriods,...(a.periods||[]).map(p=>Number(p.period)),...(b.periods||[]).map(p=>Number(p.period))])].filter(p=>p<=target).sort((x,y)=>y-x),chosen=Number(UP['rank_history129_'+lot])||target,period=allPeriods.includes(chosen)?chosen:target;
 const records=archiveBuild129(a,b,period,gz);let retained=[],warning='';try{await retain129(lot,records);retained=await read129(lot,period);}catch{warning='<p role="alert">本机留档失败，当前仍可从来源归档重建，请勿把本次结果视为已保存。</p>';}
 const denominator=table(['来源／时点','去重总期','无快照','无效','超时','采时已开奖','日期不符','待结果','冲突','号码核对期','生肖有效期','独立平特有效期'],[a,b].flatMap((x,i)=>x.reports.map(r=>{const c=r.counts||{};return [['A','B'][i]+' '+r.slot,c.total,c.missing,c.invalid,c.late,c.postResult,c.dateMismatch,c.pending,c.conflicts,c.matched,r.report.items.filter(x=>x.zodiacEligible).length,r.report.items.filter(x=>valid(flat(x.snapshot),animals)).length];})));
 return '<section class="card"><h3>各时点候选留档 · 开奖后继续保留</h3><label>查看期号 <select data-rank-history129>'+allPeriods.map(p=>'<option value="'+p+'"'+(period===p?' selected':'')+'>'+p+'期</option>').join('')+'</select></label><p>各时点号码与生肖分别留存。历史重建不计为事前推荐成绩；21:30、21:35仅作最终观察。旧期可复制核对，不能冒充本期直接应用。</p>'+warning+compact130(records,retained,lot,period,a,b)+'<h4>A／B分母逐项核对</h4><p>每行：去重总期＝无快照＋无效＋超时＋采时已开奖＋日期不符＋待结果＋冲突＋号码核对期。生肖与独立平特有效期是其中的子集，不再加进总数。A、B有效期允许不同，两站交集只计配对齐全且排除组非空的期。</p>'+denominator+'</section>';
}
function paths126(a,b,zod){
 const bm=new Map(b.map(r=>[Number(r.issue),r])),rows=[],compared=[];
 for(const list of [a,b]){const map=new Map(list.map(r=>[Number(r.issue),r]));for(const r of list){const next=map.get(Number(r.issue)+1);if(next){const before=r.draw.n.concat(r.draw.t).map(n=>zs(r.snapshot).indexOf(zod(n))+1),after=next.draw.n.concat(next.draw.t).map(n=>zs(next.snapshot).indexOf(zod(n))+1);compared.push({same:before.join()===after.join()});}}}
 for(const r of a.slice().sort((x,y)=>y.issue-x.issue).slice(0,30)){
  const other=bm.get(Number(r.issue)),next=a.find(x=>Number(x.issue)===Number(r.issue)+1),nextB=bm.get(Number(r.issue)+1);
  rows.push([r.period,r.draw.n.concat(r.draw.t).map(n=>String(n).padStart(2,'0')+zod(n)).join('、'),r.draw.n.concat(r.draw.t).map(n=>zs(r.snapshot).indexOf(zod(n))+1).join('、'),other?r.draw.n.concat(r.draw.t).map(n=>zs(other.snapshot).indexOf(zod(n))+1).join('、'):'缺B站',next?next.draw.n.concat(next.draw.t).map(n=>zs(next.snapshot).indexOf(zod(n))+1).join('、'):'缺下期',nextB?nextB.draw.n.concat(nextB.draw.t).map(n=>zs(nextB.snapshot).indexOf(zod(n))+1).join('、'):'缺下期B站']);
 }
 return '<h4>七球生肖排名路径 · 最后一位为特码</h4><p>每期使用自己的同期榜单。A、B站分列，下一期同样核对，重复生肖保留其落球位置。连续期排名序列完全相同 '+rate(compared.filter(x=>x.same).length,compared.length)+'（来源×连续期配对）。未重复也不能证明下期不会重复。</p>'+table(['期号','七球号码生肖','本期A排名','本期B排名','下期A排名','下期B排名'],rows);
}
function declining126(early,late){
 const get=s=>s?.zodiacAmounts||s?.zodiacs;
 const a=get(early),b=get(late);if(!a?.length||!b?.length||a.some(x=>typeof x.money!=='number')||b.some(x=>typeof x.money!=='number'))return null;
 const total=x=>x.reduce((n,r)=>n+r.money,0),ta=total(a),tb=total(b);if(!ta||!tb)return null;
 return b.map((r,i)=>{const old=a.find(x=>x.z===r.z);return old?{z:r.z,rankBefore:a.indexOf(old)+1,rankAfter:i+1,money:r.money-old.money,share:r.money/tb-old.money/ta}:null;}).filter(Boolean);
}
function motion126(a,b){
 const x=declining126(a.changeEarly||a.currentEarly,a.changeLate||a.currentLate),y=declining126(b.changeEarly||b.currentEarly,b.changeLate||b.currentLate);
 if(!x||!y)return '<h4>两站共同降温生肖</h4><p>本期需两站各有两份金额资料，优先使用晚间最近两次实际变化，缺失时不使用其他期代替。</p>';
 const common=x.filter(r=>r.share< -0.00005&&y.some(t=>t.z===r.z&&t.share< -0.00005));
 return '<h4>两站共同降温生肖</h4><p>A站 '+esc((a.changeEarly||a.currentEarly)?.collectedAt)+' → '+esc((a.changeLate||a.currentLate)?.collectedAt)+'；B站 '+esc((b.changeEarly||b.currentEarly)?.collectedAt)+' → '+esc((b.changeLate||b.currentLate)?.collectedAt)+'。两站各按自身更新路径比较，时间不同不能称为同步变化。</p><p>候选观察交集【'+(common.map(r=>r.z).join('、')||'无')+'】。按投注占比下降判断，原金额变化另列。共同降温不能直接等同于不会开平肖或特肖。</p>'+table(['生肖','A金额变化','A占比变化','B金额变化','B占比变化','A名次变化','B名次变化'],x.map(r=>{const t=y.find(t=>t.z===r.z);return [r.z,r.money,(100*r.share).toFixed(3)+'个百分点',t?.money,t?(100*t.share).toFixed(3)+'个百分点':'—',r.rankBefore+'→'+r.rankAfter,t?t.rankBefore+'→'+t.rankAfter:'—'];}));
}
function panel(){return '<details class="card" id="rank-study125" data-rank-scope140="'+esc(CUR_LOT+'|'+NEXT+'|'+BettingFocus88.mode(UP.te_betting_analysis88))+'"><summary>两站／两彩对照、九肖与正码排除结论</summary><button type="button" data-rank-study125>计算同刻对照</button><div data-rank-result125></div><h4>假设赔付核算</h4><p>独立记账示例，不能据此断定实际开奖受投注控制。仅包含输入的特码和单平特肖，不含连肖等未知负债。A、B站金额不可直接相加。</p><label>特码总收入 <input type="number" min="0" value="0" data-liability126="teTotal"></label><label>中奖特码投注额 <input type="number" min="0" value="0" data-liability126="teWin"></label><label>特码口径 <select data-liability126="multiplier"><option value="46">净赔率45倍，返本金后46倍</option><option value="45">总返还45倍，已含本金</option></select></label><label>单平特肖总收入 <input type="number" min="0" value="0" data-liability126="flatTotal"></label><label>中奖单平特肖投注合计 <input type="number" min="0" value="0" data-liability126="flatWin"></label><button type="button" data-calc126>计算</button><p data-profit126>单平特肖净赢1倍，对应总返还2倍；同生肖重复开出只计该笔投注中奖一次。</p></details>';}
async function show(box){
  const lot=CUR_LOT,target=NEXT,out=box.querySelector('[data-rank-result125]');
  if(!['xa','gc'].includes(lot)){out.textContent='目前只有新澳与港彩提供两站榜单。';return;}
  if(winCurOff()>0){out.textContent='请回到当前预测期后计算候选。';return;}out.textContent='正在读取两站独立留存…';
  const results=await Promise.allSettled(['A','B'].map(s=>BettingData71.study125(lot,s,DR.slice(),target)));
  if(!box.isConnected||CUR_LOT!==lot||NEXT!==target)return;
  const unavailable=results.map((r,i)=>r.status==='rejected'?['A','B'][i]+'站本次读取失败，保留已有留档':'' ).filter(Boolean).join('；');
  const [a,b]=results.map(r=>r.status==='fulfilled'?r.value:{periods:[],reports:BettingSlots82.reports([],DR.slice(),gz,BettingAnalysis71),currentEarly:null,currentLate:null}),slot=UP.te_betting_analysis88==='slot2030'?'20:30':'21:00';
  const items=x=>x.reports.find(r=>r.slot===slot)?.report.items||[];
  const report=analyze(items(a),items(b),{zod:gz,target,currentA:slot==='20:30'?a.currentEarly:a.currentLate,currentB:slot==='20:30'?b.currentEarly:b.currentLate});
  const migration=migration127(items(a),items(b),{zod:gz,target,currentA:slot==='20:30'?a.currentEarly:a.currentLate,currentB:slot==='20:30'?b.currentEarly:b.currentLate});
  out.innerHTML=(unavailable?'<p role="alert">'+esc(unavailable)+'</p>':'')+'<p>当前彩种 '+(lot==='xa'?'新澳':'港彩')+' · '+slot+' · 第'+target+'期。20:30与21:00独立计算，其他更新点保留实际采集时间。</p>'+(window.BettingLab133?'<details style="margin:10px 0"><summary style="font-weight:700;color:#155baa">三中三范围优先／连肖固定肖／排名下降验证</summary>'+BettingLab133.view(a,b,lot,target,slot)+'</details>':'')+(await history129(a,b,lot,target,slot))+'<details><summary>两站同排名与前九肖 · 补充对照</summary>'+html(report)+'</details>';
  // Other lottery stays a separate dated observation; its issue number is never joined to this lottery.
  const other=lot==='xa'?'gc':'xa';
  const cross=await Promise.allSettled(['A','B'].map(s=>BettingData71.study125(other,s,[],null)));
  if(!box.isConnected||CUR_LOT!==lot||NEXT!==target)return;
  if(cross.every(x=>x.status==='fulfilled')){
    const maps=cross.map(x=>new Map(items(x.value).map(r=>[r.date,r]))),dates=[...new Set(items(a).map(r=>r.date))].filter(d=>maps.every(m=>m.has(d)));
    const own=new Map(items(a).map(r=>[r.date,r]));
    out.insertAdjacentHTML('beforeend','<h4>新澳／港彩同期日期对照</h4><p>仅按日期与'+slot+'配对，各彩期号独立。两彩同日榜单相似度用于观察，不移用对方开奖结果。</p>'+table(['日期','本彩期号','另一彩期号','A站前九肖重合','B站前九肖重合'],dates.sort().slice(-20).map(d=>{const x=own.get(d),y=maps[0].get(d),ownB=items(b).find(r=>r.date===d);return [d,x.period,y.period,zs(x.snapshot).slice(0,9).filter(z=>zs(y.snapshot).slice(0,9).includes(z)).length,ownB?zs(ownB.snapshot).slice(0,9).filter(z=>zs(maps[1].get(d).snapshot).slice(0,9).includes(z)).length:'缺本彩B站'];})));
  }else out.insertAdjacentHTML('beforeend','<p>另一彩同刻资料暂缺，保留本彩结果。</p>');
}
if(typeof document!=='undefined')document.addEventListener('click',e=>{if(e.target.closest('[data-calc126]')){const box=e.target.closest('#rank-study125'),read=k=>Number(box.querySelector('[data-liability126="'+k+'"]').value),t=read('teTotal'),w=read('teWin'),f=read('flatTotal'),v=read('flatWin'),m=read('multiplier'),out=box.querySelector('[data-profit126]');if([t,w,f,v].some(n=>!Number.isFinite(n)||n<0)||w>t||v>f){out.textContent='金额须非负，中奖投注额不能超过对应总收入。';return;}out.textContent='总收入 '+(t+f).toFixed(2)+'；含本金赔付 '+(m*w+2*v).toFixed(2)+'；此两项假设净额 '+(t+f-m*w-2*v).toFixed(2)+'。未计其他玩法和运营成本。';return;}const nine=e.target.closest('[data-nine125]');if(nine){const list=nine.dataset.nine125.split(',');if(Number(nine.dataset.target125)!==NEXT||winCurOff()>0){showClickFeedback('期号已变化，请重新计算当前期');return;}if(list.length===9&&new Set(list).size===9&&list.every(z=>animals.includes(z))){UP.lx9_seq1=list;UP.lx9_seq1_period=NEXT;saveData();showClickFeedback('已应用本期九肖①，原有必选和排除限制继续保留');}return;}const b=e.target.closest('[data-rank-study125]');if(!b)return;b.disabled=true;show(b.closest('#rank-study125')).catch(()=>{b.parentElement.querySelector('[data-rank-result125]').textContent='本次对照未完成，请重试。';}).finally(()=>b.disabled=false);});
if(typeof document!=='undefined')document.addEventListener('click',e=>{
 const button=e.target.closest('[data-migration-action127]');if(!button)return;const card=button.closest('[data-migration-card127]');
 if(button.dataset.migrationAction127==='copy'){const values=[...card.querySelectorAll('[data-migration-value127]:checked')].map(e=>e.dataset.migrationValue127);navigator.clipboard.writeText(values.join('、')).then(()=>showClickFeedback('已复制留档候选')).catch(()=>showClickFeedback('复制失败，请手动选择文字'));return;}
 if(card.dataset.reviewOnly==='1'||(card.dataset.deadline&&Date.now()>=Number(card.dataset.deadline))||card.dataset.lot!==CUR_LOT||Number(card.dataset.target)!==NEXT||winCurOff()>0){showClickFeedback('请重新计算当前彩种、当前预测期');return;}
 const kind=card.dataset.kind,chosen=[...card.querySelectorAll('[data-migration-value127]:checked')].map(el=>kind==='number'?Number(el.dataset.migrationValue127):el.dataset.migrationValue127),game=card.querySelector('[data-migration-game127]').value,action=button.dataset.migrationAction127;
 if(!chosen.length){showClickFeedback('请先勾选项目');return;}
 if(action==='max4'){
  if(chosen.length<5){showClickFeedback('最多4肖限制需要至少勾选5肖');return;}
  const rule={zods:chosen.slice(),min:0,max:4};UP.lx_grp_limits=UP.lx_grp_limits||[];if(!UP.lx_grp_limits.some(r=>JSON.stringify(r)===JSON.stringify(rule)))UP.lx_grp_limits.push(rule);
 }else{
  const pool=chosen,exclude=action==='exclude';
  const key=game==='lx'?(exclude?'lx_excl_zods':'lx_pick_n_zods'):game==='z3'?(exclude?'zm3_excl_nums':'zm3_pick_pool'):(exclude?'te_excl_nums':'te_pick_pool');
  if(game==='lx'&&exclude&&chosen.some(z=>(UP.lx_force_zods||[]).includes(z))){showClickFeedback('与必选生肖冲突，请先调整必选');return;}
  if(!exclude&&game==='z3'){
   const merge=PracticalActions.mergeNormalPool(pool),note=merge.error||merge.note;
   card.querySelector('[data-migration-status140]').textContent=note;
   if(merge.added?.length){
    UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push({lot:CUR_LOT,sourcePeriod:NEXT-1,targetPeriod:NEXT,game,label:card.dataset.label,action:'track',pool:merge.next,previous:merge.previous,key,savedAt:new Date().toISOString()});
    UP[key]=merge.next;
    saveData({preferencesOnly:true});
    PracticalActions.refreshExclusions();
   }
   showClickFeedback(note);
   return;
  }
  const allowed=game==='lx'?z=>!(UP.lx_excl_zods||[]).includes(z):getPracticeContext()?.teAllowed;
  const selected=exclude?pool:allowed?pool.filter(allowed):[];if(!selected.length){showClickFeedback('勾选项与已有排除条件冲突');return;}
  const next=exclude?[...new Set((UP[key]||[]).concat(selected))]:selected;
  if(game==='lx'&&exclude&&next.length>=12){showClickFeedback('不能排除全部生肖');return;}
  UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push({lot:CUR_LOT,sourcePeriod:NEXT-1,targetPeriod:NEXT,game,label:card.dataset.label,action:exclude?'exclude':'track',pool:selected.slice(),savedAt:new Date().toISOString(),key,previous:(UP[key]||[]).slice()});UP[key]=next;
 }
 saveData({preferencesOnly:true});PracticalActions.refreshExclusions();showClickFeedback(action==='max4'?'已设置本组最多4肖，允许取0肖':game==='lx'&&action==='pick'?'已放入N选K候选，不强制每组全含':'已应用到所选玩法');
});
if(typeof document!=='undefined'){
 document.addEventListener('DOMContentLoaded',()=>{const base=window.render;window.render=function(){const result=base.apply(this,arguments);if(activeTab==='te'&&!document.getElementById('attribute-picks125'))document.getElementById('tabContent')?.insertAdjacentHTML('afterbegin','<section class="card" id="attribute-picks125"><h3>正特属性取舍建议</h3><button type="button" data-attribute125>计算当前属性与历史表现</button><div data-attribute-output125></div></section>');requestAnimationFrame(()=>{const box=document.getElementById('rank-study125');if(activeTab==='betting'&&box&&!box.dataset.loading126){box.dataset.loading126='1';show(box).catch(()=>{box.querySelector('[data-rank-result125]').textContent='两站对照暂未完成，请点计算重试。';});}const attr=document.querySelector('[data-attribute125]');if(activeTab==='te'&&attr)attr.click();});return result;};});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-attribute125]'))return;const out=document.querySelector('[data-attribute-output125]'),rows=planClean(DR).rows.filter(r=>{const d=String(r.date||r.d||'').replace('/','-'),date=d.length===5?'2026-'+d:d;return date>='2026-02-17'&&date<='2027-02-05';});out.innerHTML=attributes125(rows,n=>({'生肖':gz(n),'单双':gpar(n),'大小':gsz(n),'合数单双':ghe(n),'波色':gwv(n),'五行':gwx(n),'家野':gfam(n),'尾数':n%10}),EvidenceModel80);});
}
if(typeof document!=='undefined')document.addEventListener('change',e=>{if(!e.target.matches('[data-rank-history129]'))return;UP['rank_history129_'+CUR_LOT]=Number(e.target.value);saveData({preferencesOnly:true});const box=e.target.closest('#rank-study125');if(box){const view=PracticalActions.captureView(e.target);show(box).then(()=>PracticalActions.restoreView(view)).catch(()=>showClickFeedback('本次期号未读取，请重试'));}});
function detail132(row){return '<h4>'+esc(row.group.source)+'站 · 上期第'+esc(row.group.sourcePeriod??'未知')+'期 → 本期第'+esc(row.target)+'期 · '+esc(row.slot)+'</h4><p>仅把本站上期'+esc(row.slot)+'开奖号码所处的名次，映射到本站本期'+esc(row.slot)+'榜单；A、B不混用。</p>'+migrationHtml127({target:row.target,groups:[row.group],reviewOnly:row.slot>'21:00'||row.target!==NEXT||row.reviewOnly,deadline:row.deadline});}
if(typeof document!=='undefined')document.addEventListener('click',e=>{
 const b=e.target.closest('[data-pool-open130]');if(!b)return;let row;try{row=JSON.parse(b.dataset.poolRow132);}catch{showClickFeedback('明细数据未读齐，请刷新候选列表');return;}
 const tr=b.closest('tr');if(!tr){const item=b.closest('[data-option133]');if(!item){showClickFeedback('无法定位明细，请刷新');return;}const existing=item.querySelector('[data-inline132]');if(existing){existing.remove();b.textContent='复制／排除／排名明细';return;}const detail=document.createElement('div');detail.setAttribute('data-inline132','');detail.innerHTML=detail132(row);item.appendChild(detail);b.textContent='收起明细';return;}
 const existing=tr.nextElementSibling;if(existing?.hasAttribute('data-inline132')){existing.remove();b.textContent='操作／排名明细';return;}
 const detail=document.createElement('tr');detail.setAttribute('data-inline132','');const cell=document.createElement('td');cell.colSpan=7;cell.style.background=row.group.source==='A'?'#f0f7ff':'#faf3ff';cell.innerHTML=detail132(row);detail.appendChild(cell);tr.after(detail);b.textContent='收起明细';
});
root.RankStudy125={analyze,evaluate,html,panel,attributes125,paths126,declining126,migration127,archiveBuild129,weak130,compact130,detail132};if(typeof module!=='undefined')module.exports=root.RankStudy125;
})(typeof window==='undefined'?globalThis:window);
