(function(root){'use strict';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>String(n).padStart(2,'0'),p=n=>Number.isFinite(n)?(100*n).toFixed(1)+'%':'—',f=n=>Number.isFinite(n)?n.toFixed(1):'—',num=n=>Number.isFinite(n)?Math.round(n).toLocaleString('zh-CN'):'—';
const localAt=s=>{const n=Date.parse(s);return Number.isFinite(n)?new Date(n).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):String(s||'未注明')};
const WAVE_COLORS={'红波':'#c0392b','蓝波':'#1a6baa','绿波':'#1e8449'},ELEMENT_COLORS={金:'#b8860b',木:'#1e8449',水:'#1a6baa',火:'#c0392b',土:'#7d6608'};
const drawBall=(n,sz=22)=>{if(!Number.isInteger(n)||n<1||n>49)return '—';if(typeof root.ball==='function')return root.ball(n,sz);const wave=root.MoneyAudit169?.wave(n),color=WAVE_COLORS[wave]||'#bbb';return '<span class="ball" style="width:'+sz+'px;height:'+sz+'px;background:'+color+';font-size:'+(sz>20?10:8)+'px">'+fmt(n)+'</span>';};
const keys=['size','parity','sumParity','farm','wave','zodiac','element','tail'],labels=['大小','单双','合数单双','家野','波色','生肖','五行','尾数'];
const directions={highest:'热度最高组',lowest:'热度最低组',middle:'中间组',tie:'并列，不硬判'};
const TREND_SLOTS=['19:00','19:30','20:00','20:30','21:00'],DAY_RE=/^\d{4}-\d{2}-\d{2}$/,STAMP_RE=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
function chinaStamp(at){const n=typeof at==='number'?at:Date.parse(at);return Number.isFinite(n)?new Date(n+8*3600000).toISOString().slice(0,19).replace('T',' '):'';}
function trendTime(r,day,now=Date.now()){
 const stamp=String(r?.sourceStamp||r?.websiteUpdatedAt||'').replace('T',' '),at=chinaStamp(r?.collectedAt);
 if(!DAY_RE.test(day||'')||!STAMP_RE.test(stamp)||!STAMP_RE.test(at)||stamp.slice(0,10)!==day||at.slice(0,10)!==day||at<stamp||stamp.slice(11,19)<'19:00:00'||stamp.slice(11,19)>='21:30:00'||at.slice(11,19)<'19:00:00'||at.slice(11,19)>='21:30:00'||Date.parse(r.collectedAt)>now)return null;
 return {sourceStamp:stamp,collectedAt:r.collectedAt,at};
}
function cleanTrendGroups(input){
 const groups={};for(const k of keys){const a=input?.[k];if(!Array.isArray(a)||!a.length||new Set(a.map(x=>x?.value??x?.key)).size!==a.length)continue;
 const g=a.map(x=>({value:String(x.value??x.key??''),share:x.share,mean:x.mean,count:x.count}));
 if(g.every(x=>x.value&&Number.isFinite(x.share)&&x.share>=0&&x.share<=1&&Number.isFinite(x.mean)&&x.mean>=0&&Number.isInteger(x.count)&&x.count>=1)&&g.reduce((s,x)=>s+x.count,0)===49&&Math.abs(g.reduce((s,x)=>s+x.share,0)-1)<1e-7)groups[k]=g;
 }return groups;
}
// Historical rows are independently verified, source-time de-duplicated records. A single
// later read of a 19:00 board may prove that source update, not an independent 19:30 capture.
function historyTrendRows(rows,source,lot,issue,day,now=Date.now()){
 return (Array.isArray(rows)?rows:[]).filter(r=>r.source===source&&r.lot===lot&&Number(r.issue)===Number(issue)&&r.day===day).map(r=>{const time=trendTime(r,day,now),groups=cleanTrendGroups(r.groups);return time&&Object.keys(groups).length?{...time,groups,actual:r.actual,issue:r.issue,lot,source}:null;}).filter(Boolean);
}
function rawTrendRows(raw,source,lot,issue,day,now=Date.now()){
 // Do not accept an archive from the other station, other lottery or nearby period.
 if(!raw||raw.lot!==lot||Number(raw.issue)!==Number(issue)||(raw.sourceId||'A')!==source||!Array.isArray(raw.snapshots)||raw.result?.date&&String(raw.result.date).slice(0,10)!==day)return [];
 const candidates=raw.snapshots.slice(),byId=new Map(raw.snapshots.map(s=>[s.id,s]));
 for(const obs of raw.observations||[]){const s=byId.get(obs.snapshotId);if(s&&obs.resultSeen===false&&s.resultSeenAtCollection===false)candidates.push({...s,collectedAt:obs.collectedAt,resultSeenAtCollection:false});}
 const seen=new Set(),out=[];
 for(const s of candidates){if(s.resultSeenAtCollection!==false||s.historicalRead||s.reviewOnly||s.initialBoard159||s.timestampPrecision==='posthoc'||s.sourceId&&s.sourceId!==source||s.issue!=null&&Number(s.issue)!==Number(issue))continue;
 const time=trendTime(s,day,now);if(!time)continue;const id=time.sourceStamp+'|'+time.collectedAt;if(seen.has(id))continue;
 const a=root.MoneyAudit169?.groups(s,day);if(!a)continue;
 const groups=cleanTrendGroups(Object.fromEntries(keys.map((k,i)=>[k,a.result[i]])));if(!Object.keys(groups).length)continue;
 seen.add(id);out.push({...time,groups,issue:Number(issue),source,lot});
 }return out;
}
function trendModel(rows,{sourceOnly=false,day,now=Date.now()}={}){
 const sorted=(Array.isArray(rows)?rows:[]).slice().sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt)||a.sourceStamp.localeCompare(b.sourceStamp)),used=new Set(),slots=Object.fromEntries(TREND_SLOTS.map(s=>[s,null]));
 const identity=r=>r.sourceStamp+'|'+r.collectedAt;
 // Prefer an actual source board stamped at that minute. Earliest real capture wins.
 for(const slot of TREND_SLOTS){const r=sorted.find(x=>x.sourceStamp.slice(11,16)===slot&&!used.has(identity(x)));if(r){slots[slot]={...r,kind:'source'};used.add(identity(r));}}
 // Only raw observations may independently demonstrate a half-hour reading of an unchanged board.
 if(!sourceOnly)for(const slot of TREND_SLOTS){if(slots[slot])continue;const r=sorted.find(x=>x.at.slice(11,16)===slot&&!used.has(identity(x)));if(r){slots[slot]={...r,kind:'capture'};used.add(identity(r));}}
 const current=chinaStamp(now),pending=DAY_RE.test(day||'')&&current.slice(0,16)<day+' 21:00';
 return {slots,pending,day,current,complete:!!slots['21:00']};
}
function changePP(now,before){if(!Number.isFinite(now)||!Number.isFinite(before))return '—';const n=100*(now-before);if(Math.abs(n)<.005)return '→ 0.00pp';return (n>0?'↑ +':'↓ −')+Math.abs(n).toFixed(2)+'pp';}
const p2=n=>Number.isFinite(n)?(100*n).toFixed(2)+'%':'—';
function groupValues(m,k){const v=new Set;for(const s of TREND_SLOTS)for(const x of m.slots[s]?.groups[k]||[])v.add(x.value);return [...v].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));}
function oneGroup(point,k,v){return point?.groups?.[k]?.find(x=>x.value===v);}
function trendTableRows(m,actual){
 return keys.flatMap((k,i)=>{const vals=groupValues(m,k);if(!vals.length)return [[labels[i],'映射／原值缺档',...TREND_SLOTS.map(()=>'-'),'-','-']];return vals.map(v=>{
  let prev=null,prevSlot='';const cells=TREND_SLOTS.map(s=>{const g=oneGroup(m.slots[s],k,v);if(!g)return '— 缺档';let text=p2(g.share);if(prev!==null)text+=' '+changePP(g.share,prev)+'（较'+prevSlot+'）';prev=g.share;prevSlot=s;return text;});
  const first=oneGroup(m.slots['19:00'],k,v),last=oneGroup(m.slots['21:00'],k,v);
  return [labels[i],v+(actual?.[k]===v?'（实际特属性）':''),...cells,first&&last?changePP(last.share,first.share):'— 缺19或21',last?num(last.mean):'—'];
 });});
}
function trendGrid(rows){
 const head=['属性','属性值',...TREND_SLOTS.map(s=>s==='21:00'?'★21:00参考':s),'19→21净变化','21每码均值'];
 return '<div style="overflow-x:auto"><table style="font-size:11px;width:100%;min-width:840px"><thead><tr>'+head.map((h,i)=>'<th'+(i===6?' style="background:#deedff!important;color:#164c83!important;border-left:2px solid #79a7dc;border-right:2px solid #79a7dc"':'')+'>'+E(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>{
 const str=String(v??''),direction=str.includes('↑')?'up':str.includes('↓')?'down':str.includes('→')?'flat':'',focus=i===6;
 const color={up:'#1e8449',down:'#c0392b',flat:'#555d66'}[direction]||'#20384c',bg=focus?'#edf5ff':{up:'#edf7f0',down:'#fff1ef',flat:'#f4f5f6'}[direction]||'';
 return '<td'+(direction?' data-trend-direction="'+direction+'"':'')+(focus?' data-trend-reference="21:00"':'')+' style="color:'+color+';'+(bg?'background:'+bg+'!important;':'')+(focus?'font-weight:700;border-left:2px solid #a9c8e9;border-right:2px solid #a9c8e9;':'')+(direction?'font-weight:700;':'')+'">'+E(v)+'</td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>';
}
function refText(point,actual){
 if(!point)return '';
 return keys.map((k,i)=>{const gs=point.groups[k];if(!gs?.length)return '<p><b>'+E(labels[i])+'：</b>缺少已核验属性分组。</p>';
 const hi=Math.max(...gs.map(g=>g.share)),lo=Math.min(...gs.map(g=>g.share)),mh=Math.max(...gs.map(g=>g.mean)),ml=Math.min(...gs.map(g=>g.mean)),names=(metric,val)=>gs.filter(g=>g[metric]===val).map(g=>E(g.value)).join('、');
 return '<p><b>'+E(labels[i])+'：</b>总量最高 '+names('share',hi)+' '+p2(hi)+'；最低 '+names('share',lo)+' '+p2(lo)+'；每码均值最高 '+names('mean',mh)+' '+num(mh)+'，最低 '+names('mean',ml)+' '+num(ml)+(actual?.[k]?'；实际特属性 '+E(actual[k]):'')+'。</p>';
 }).join('');
}
function trendHTML(m,{title,actual=null,historical=false}={}){
 let h='<div class="card" style="padding:8px;border-left:4px solid #1a6baa"><h4>'+E(title||'19:00–21:00 属性变化')+'</h4><p><b>21:00 为特码属性参考时点（仅观察）</b>。金额占比变化用百分点 pp（↑上升／↓下降／→基本不变）；每格与上一真实有效时点比较，并注明时点，缺失不补。原站标时与北京时间实采分列。'+(historical?'历史档按源更新时间去重，半点若没有独立源数据，则缺档。':'有独立半点实采但源站未更新时间时，标“实采观察”，不冒称新榜。')+'</p>';
 if(m.complete){const t=m.slots['21:00'];h+='<p style="background:#edf7f4;padding:6px">21点有记录：'+(t.kind==='source'?'源标时21:00（实际读取 '+E(t.at.slice(11))+'）':'21:00实采观察（源标时 '+E(t.sourceStamp.slice(11))+'，并非21:00新榜）')+'。以下只是该次观察的热度结构，不代表开奖结果。</p>';}
 else h+='<p style="background:#fff4d4;padding:6px">'+(m.pending?'尚未到该期开奖日21:00，北京时间 '+E(m.current)+'；现有各点为临时观察，21点正式留档待取得。':'21:00参考缺档：没有符合此期、此站和时点的实际记录；不使用19、20点或其他期补作21点。')+'</p>';
 h+=table(['时点','证据口径','原站标时（北京时间）','实采（北京时间）'],TREND_SLOTS.map(slot=>{const t=m.slots[slot];return [slot,t?(t.kind==='source'?'原站标时匹配':'实采观察（源榜可不变）'):(m.current.slice(0,16)<m.day+' '+slot?'尚未到点':'缺档'),t?.sourceStamp||'—',t?.at||'—'];}));
 if(TREND_SLOTS.some(s=>m.slots[s]))h+=trendGrid(trendTableRows(m,actual));
 else h+='<p>此期还没有可比较的完整49码有效热度原值。缺档不计作升降。</p>';
 if(m.complete)h+='<div style="background:#edf5fd;padding:7px"><b>21:00各属性参考结构</b>'+refText(m.slots['21:00'],actual)+'</div>';
 return h+'<small>这是原站未认证的显示热度，不是已证实的真实投注额。升降仅是逐时点原值的差异，不能据此保证、推荐或排除下一期开奖结果。</small></div>';
}
function trendPanel({source,lot,issue,day,raw,now=Date.now()}={}){
 if(!['A','B'].includes(source))return '';
 const d=String(day||'').slice(0,10),rawRows=rawTrendRows(raw,source,lot,issue,d,now),staticAll=root.MoneyHistory170Data?.rows||[],staticRows=staticAll.filter(r=>r.source===source&&r.lot===lot&&Number(r.issue)===Number(issue)&&r.day===d),fallback=rawRows.length?[]:historyTrendRows(staticRows,source,lot,issue,d,now),usingHistory=fallback.length>0,rows=usingHistory?fallback:rawRows,m=trendModel(rows,{day:d,now,sourceOnly:usingHistory});
 if(!DAY_RE.test(d)||!Number.isInteger(Number(issue)))return '<p>当前期号或开奖日未核实，不能生成19–21点变化。</p>';
 const rr=raw?.lot===lot&&Number(raw?.issue)===Number(issue)&&(raw?.sourceId||'A')===source&&String(raw?.result?.date||'').slice(0,10)===d?raw.result:null,t=rr?.t,nums=rr&&Array.isArray(rr.n)?[...rr.n,t]:[];
 let actual=null,special=null;
 if(nums.length===7&&new Set(nums).size===7&&nums.every(n=>Number.isInteger(n)&&n>=1&&n<=49)){
  const z=root.DrawCalendar160?.zodiacFor(t,d),element=root.MoneyAudit169?.element(t,d),wave=root.MoneyAudit169?.wave(t);
  special=t;
  actual={size:t<=24?'小':'大',parity:t%2?'单':'双',sumParity:(Math.floor(t/10)+t%10)%2?'合单':'合双',farm:z?('牛马羊鸡狗猪'.includes(z)?'家禽':'野兽'):null,wave,zodiac:z,element,tail:t%10+'尾'};
 }
 if(usingHistory&&staticRows[0]?.actual&&Number.isInteger(staticRows[0].special)&&staticRows[0].special>=1&&staticRows[0].special<=49){actual=staticRows[0].actual;special=staticRows[0].special;}
 let h='<section class="card" id="money-trend173">'+(usingHistory?'<p style="color:#805900">原始详情暂不可读，当前显示同一期、同一站已核验的固定历史档，仅复盘；不冒称实时或独立半点采集。</p>':'')+(actual?'<p>本期已核验实际特码 '+drawBall(special)+'；下表仅为开奖后复盘。</p>':'')+trendHTML(m,{title:E(source)+'站 · 第'+(Number(issue)%1000)+'期 '+d+' 热度属性变化',actual,historical:usingHistory})+'</section>';
 return h;
}
function source21Rows(rows){
 const m=new Map();for(const r of (rows||[]).slice().sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt))){if((r.sourceStamp||'').slice(11,16)==='21:00'&&trendTime(r,r.day)&&!m.has(r.issue))m.set(r.issue,r);}return [...m.values()];
}
function table(head,rows){return '<div style="overflow-x:auto"><table style="font-size:11px;width:100%;min-width:500px"><thead><tr>'+head.map(h=>'<th>'+E(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+E(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function w(rows,fn){let m=new Map();for(const r of rows){let v=fn(r);if(typeof v==='boolean')v=+v;if(!Number.isFinite(v))continue;if(!m.has(r.issue))m.set(r.issue,[]);m.get(r.issue).push(v);}let a=[...m.values()];return {value:a.length?a.reduce((sum,v)=>sum+v.reduce((s,x)=>s+x,0)/v.length,0)/a.length:null,n:a.length,samples:a.reduce((s,v)=>s+v.length,0)};}
function rate(rows,fn){return p(w(rows,fn).value);}
function bands(r,type){return type==='number'?[r.specialRank,r.specialRankLast]:[r.actualZodiacRank,r.actualZodiacRankLast];}
function inBand(r,type,a,b){let [l,h]=bands(r,type);return l>=a&&h<=b?1:h<a||l>b?0:null;}
function zBaseline(r,a,b){const gs=r.groups.zodiac;return gs.filter(x=>{const l=1+gs.filter(y=>y.amount>x.amount).length,h=gs.filter(y=>y.amount>=x.amount).length;return l>=a&&h<=b;}).reduce((s,x)=>s+x.count,0)/49;}
function summary(rows){
 const same=rows.filter(r=>r.topNumberZodiacMatchesGroupTop),diff=rows.filter(r=>!r.topNumberZodiacMatchesGroupTop),wb=(l,fn)=>w(l,fn),ranksData=[];
 for(const [type,b] of [['number',[[1,10],[11,39],[40,49]]],['zodiac',[[1,3],[4,9],[10,12]]]])for(const [a,c] of b)ranksData.push({label:(type==='number'?'特码号码':'实际特肖')+'第'+a+'–'+c+'名',actual:wb(rows,r=>inBand(r,type,a,c)),base:type==='number'?(c-a+1)/49:wb(rows,r=>inBand(r,type,a,c)==null?null:zBaseline(r,a,c)).value});
 const attrs=keys.map((k,i)=>{let make=metric=>{const valid=r=>!!r.directions?.[k]?.[metric]&&r.directions[k][metric].direction!=='tie';return {hi:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='highest':null),low:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='lowest':null),mid:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='middle':null),baseHigh:wb(rows,r=>valid(r)?r.directions[k][metric].highestRandom:null).value,baseLow:wb(rows,r=>valid(r)?r.directions[k][metric].lowestRandom:null).value,ties:rows.filter(r=>r.directions?.[k]?.[metric]?.direction==='tie').length};};return {label:labels[i],total:make('total'),mean:make('mean'),gap:wb(rows,r=>{let x=r.groups?.[k]?.map(g=>g.share);if(!x?.length)return null;return 100*(Math.max(...x)-Math.min(...x));}).value};});
 return {n:w(rows,()=>1).n,snapshots:rows.length,regular:rows.filter(r=>r.regularSpacing===true).length,zodiacEqual:rows.filter(r=>r.equalZodiacAmounts===true).length,same:w(rows,r=>r.topNumberZodiacMatchesGroupTop),numberRank:w(rows,r=>(r.specialRank+r.specialRankLast)/2),zodiacRank:w(rows,r=>(r.actualZodiacRank+r.actualZodiacRankLast)/2),numberHit:w(rows,r=>r.topNumberHit),numberZodiacHit:w(rows,r=>r.topNumberZodiacHit),numberZodiacBase:w(rows,r=>r.groups.zodiac.find(g=>g.value===r.topNumberZodiac)?.count/49),groupZodiacHit:w(rows,r=>r.groupTopZodiacHit),groupZodiacBase:w(rows,r=>r.groups.zodiac[0].count/49),sameRows:same,diffRows:diff,ranksData,attrs};
}
const pp=(n,b)=>Number.isFinite(n)&&Number.isFinite(b)?((n-b>=0?'+':'')+(100*(n-b)).toFixed(1)+'个百分点'):'—';
function directionBrief(a,b){
 if(!a?.low?.n||!b?.low?.n)return '本项存在缺档，暂不作跨站比较。';
 const da=a.low.value-a.baseLow,db=b.low.value-b.baseLow;
 if(!Number.isFinite(da)||!Number.isFinite(db))return '同范围基准缺失，不能判断。';
 return (da*db<0?'A、B相对基准方向相反。':da>0&&db>0?'两站这一口径均高于各自理论基准，但仅为有限期历史观察。':da<0&&db<0?'两站这一口径均低于各自理论基准，但仅为有限期历史观察。':'相对基准方向接近或持平。');
}
function overallPanel(){
 const d=root.MoneyHistory170Data;if(!d||d.scope!=='xa'||!Array.isArray(d.rows))return '<p>全属性历史资料尚未加载；不使用未核实金额代替。</p>';
 const aa=summary(d.rows.filter(r=>r.source==='A'&&r.lot==='xa')),bb=summary(d.rows.filter(r=>r.source==='B'&&r.lot==='xa'));
 if(!aa.n||!bb.n)return '<p>两站尚未取得同口径完整历史，不能进行跨站总体比较。</p>';
 let h='<section id="money-history-overall172" class="card" style="border:2px solid #1a6baa"><h3>总体历史结论 · 新澳 A/B 八项属性</h3><p><b>A站 '+aa.n+'期 / '+aa.snapshots+'份；B站 '+bb.n+'期 / '+bb.snapshots+'份</b>，截至 '+E(d.through||'未注明')+'，只用已核验的开奖前真实留存，按原站更新时间去重、每期先合并时刻再等权。A/B独立统计，不把两站期数相加。</p><p style="background:#fff4d4;padding:7px"><b>总体判断：</b>两站 '+(aa.regular+bb.regular)+'/'+(aa.snapshots+bb.snapshots)+' 份金额接近等差排列，且生肖原站金额与49码汇总完全一致 '+(aa.zodiacEqual+bb.zodiacEqual)+'/'+(aa.snapshots+bb.snapshots)+' 份。只反映站内显示热度，不能证明真实市场投注、控盘或未来规律；以下不是选号或排除建议。</p>';
 h+='<p>号码榜实际特码平均名次 A '+f(aa.numberRank.value)+'、B '+f(bb.numberRank.value)+'（随机平均25名）；前10名命中 A '+p(aa.ranksData[0].actual.value)+'、B '+p(bb.ranksData[0].actual.value)+'（基准20.4%）。特肖总量榜平均名次 A '+f(aa.zodiacRank.value)+'、B '+f(bb.zodiacRank.value)+'；后3肖命中 A '+p(aa.ranksData[5].actual.value)+'、B '+p(bb.ranksData[5].actual.value)+'，基准 '+p(aa.ranksData[5].base)+' / '+p(bb.ranksData[5].base)+'，偏冷现象未在两站稳定复现。</p><p>单号榜首所属肖与生肖总量榜首相同 A '+p(aa.same.value)+'、B '+p(bb.same.value)+'；单号榜首实际中特 A '+p(aa.numberHit.value)+'、B '+p(bb.numberHit.value)+'（基准2.04%）；整肖总量榜首中特 A '+p(aa.groupZodiacHit.value)+'（基准 '+p(aa.groupZodiacBase.value)+'）、B '+p(bb.groupZodiacHit.value)+'（基准 '+p(bb.groupZodiacBase.value)+'）。单号与整肖是两种统计对象，不是两个独立信号。</p>';
 const a21=summary(source21Rows(d.rows.filter(r=>r.source==='A'&&r.lot==='xa'))),b21=summary(source21Rows(d.rows.filter(r=>r.source==='B'&&r.lot==='xa')));
 const referenceRow=x=>[p(x.hi.value)+'／'+p(x.low.value),p(x.baseHigh)+'／'+p(x.baseLow)];
 h+='<h4>★ 21:00 原站标时专属核验（特码属性参考）</h4><p>A站 '+a21.n+'期 / '+a21.snapshots+'份，B站 '+b21.n+'期 / '+b21.snapshots+'份。每期仅计源标时21:00且开奖结果未见、实际当天19:00–21:30前留存的原始数据；没有21点的期不拿其它时段填补。本表不改变下方全时段的历史口径。</p>'+table(['属性','站','有效期（总量／均值）','总量最高／最低实绩','总量同组随机','均值最高／最低实绩','均值同组随机'],labels.flatMap((l,i)=>[['A',a21.attrs[i]],['B',b21.attrs[i]]].map(([src,a])=>[l,src,a.total.hi.n+'／'+a.mean.hi.n,...referenceRow(a.total),...referenceRow(a.mean)])))+'<p>21点是统一观察时点，不代表其预测能力；八项均同时比较最高、最低和随机基准。</p>';
 const comparison=metric=>aa.attrs.flatMap((a,i)=>[['A',a],['B',bb.attrs[i]]].map(([src,x])=>{const m=x[metric];return [x.label,src,m.hi.n+'期 / '+m.hi.samples+'份'+(m.ties?'（并列'+m.ties+'份另列）':''),p(m.hi.value)+' / '+p(m.baseHigh),p(m.low.value)+' / '+p(m.baseLow),p(m.mid.value),f(x.gap)+'个百分点'];}));
 h+='<h4>① 总热度合计：最高、最低及中间组实际命中</h4>'+table(['属性','站','有效样本','最高组／随机','最低组／随机','中间组','平均最高－最低占比差'],comparison('total'))+'<h4>② 单码均值：校正每组号码数不同造成的偏差</h4>'+table(['属性','站','有效样本','最高组／随机','最低组／随机','中间组','原始总额占比差'],comparison('mean'));
 h+='<h4>③ 八项属性逐项解读（实绩相对各自基准）</h4><p>以下“最低”严格指最低组。波色、生肖、五行、尾数还存在中间组；其“非最高”不能称为最低。</p>';
 for(let i=0;i<labels.length;i++){const a=aa.attrs[i],b=bb.attrs[i];const describe=(x,metric)=>{const m=x[metric];return p(m.hi.value)+'／'+p(m.low.value)+'（基准 '+p(m.baseHigh)+'／'+p(m.baseLow)+'，'+m.hi.n+'期）';};h+='<p style="padding:4px 0;border-bottom:1px solid #eee"><b>'+E(labels[i])+'：</b>总量最高／最低 A '+describe(a,'total')+'；B '+describe(b,'total')+'。每码均值最高／最低 A '+describe(a,'mean')+'；B '+describe(b,'mean')+'。均值最低组相对基准 A '+pp(a.mean.low.value,a.mean.baseLow)+'、B '+pp(b.mean.low.value,b.mean.baseLow)+'。'+E(directionBrief(a.mean,b.mean))+'</p>';}
 h+='<p><b>分组数校正：</b>大小24/25码、单双25/24码、合数单双25/24码，家野按当期生肖映射；波色17/16/16码，五行金10/木10/水9/火12/土8码，尾0四码、其余各五码；生肖各4或5码。总额会因组宽自然变化，理论基准按该时点组内号码数 / 49；观察最高或最低组必须同时看均值口径。缺档、并列不硬判，有限样本与多属性比较不支持未来推断。</p></section>';
 return h;
}
function histPanel(source,{includeOverall=true}={}){
 const d=root.MoneyHistory170Data;if(!d||d.scope!=='xa')return '<p>逐期金额资料尚未加载，不以榜名代替。</p>';
 const rows=d.rows.filter(r=>r.source===source&&r.lot==='xa');if(!rows.length)return '<p>该来源暂无符合口径的逐期全金额快照。</p>';
 const s=summary(rows),h1=s.attrs[1];let h=(includeOverall?overallPanel():'')+'<section id="money-history170"><h4>所选站历史总结：热度与实际特码／特肖</h4><p><b>'+E(source)+'站 '+s.n+'期，'+s.snapshots+'份完整快照</b>，每期先合并时刻再等权计算，不把同一期三次当三期开奖。</p>';
 h+='<p>① 特码开在号码榜平均第 <b>'+f(s.numberRank.value)+'</b> 名（均匀随机平均第25名）；特肖在12肖总热度榜平均第 <b>'+f(s.zodiacRank.value)+'</b> 名（名次越大越冷）。</p>';
 h+='<p>② 号码榜首所在生肖与生肖总量榜首相同 '+p(s.same.value)+'。号码榜首直接开特 '+p(s.numberHit.value)+'（随机2.04%）；号码榜首所属生肖开特 '+p(s.numberZodiacHit.value)+'（基准 '+p(s.numberZodiacBase.value)+'）；生肖总量榜首开特 '+p(s.groupZodiacHit.value)+'（基准 '+p(s.groupZodiacBase.value)+'）。</p>';
 h+='<p>③ 单双总量最高组与实际相同 '+p(h1.total.hi.value)+'，最低组 '+p(h1.total.low.value)+'；按单码均值校正后最高 '+p(h1.mean.hi.value)+'、最低 '+p(h1.mean.low.value)+'。两种口径变化就是号码数量偏差的影响；两站数据不能混算。所有样本的热度仍须视为未认证展示数值。</p>';
 h+=table(['实际排名段','观察命中','同范围随机基准','有效期'],s.ranksData.map(x=>[x.label,p(x.actual.value),p(x.base),x.actual.n]));
 h+=table(['属性','热度总量最高组命中','最低组命中','中间组命中','最高／最低随机','平均占比差'],s.attrs.map(a=>[a.label,p(a.total.hi.value),p(a.total.low.value),p(a.total.mid.value),p(a.total.baseHigh)+' / '+p(a.total.baseLow),f(a.gap)+'个百分点']));
 h+=table(['按单码均值校正','最高组命中','最低组命中','中间组命中','最高／最低随机'],s.attrs.map(a=>[a.label,p(a.mean.hi.value),p(a.mean.low.value),p(a.mean.mid.value),p(a.mean.baseHigh)+' / '+p(a.mean.baseLow)]));
 h+=table(['号码首肖与总量首肖','有效期／快照','号码首肖实际中特','总量首肖实际中特'],[['相同',s.sameRows],['不同',s.diffRows]].map(([label,rs])=>[label,w(rs,()=>1).n+'期/'+rs.length+'次',rate(rs,r=>r.topNumberZodiacHit),rate(rs,r=>r.groupTopZodiacHit)]));
 h+=table(['源站时间','期数','实际特码平均名次','实际特肖平均名次','号码首肖与总量首肖相同'],['19','20','21'].map(hour=>{let rs=rows.filter(r=>r.sourceStamp.slice(11,13)===hour);let v=summary(rs);return [hour+':00时段',v.n,f(v.numberRank.value),f(v.zodiacRank.value),p(v.same.value)];}));
 const by=new Map();for(const r of rows){if(!by.has(r.issue))by.set(r.issue,[]);by.get(r.issue).push(r);}
 h+='<details open><summary>展开逐期原始记录（'+by.size+'期，点击每期看原值）</summary>';
 for(const [issue,rr] of [...by].reverse()){let a=rr[0];h+='<details class="card" style="padding:6px;margin:6px 0"><summary>第'+E(issue%1000)+'期 '+E(a.day)+'｜实际特码 '+fmt(a.special)+' · '+E(a.actual.zodiac)+'肖｜'+rr.length+'份快照</summary>';
 const historicalRows=historyTrendRows(rr,source,a.lot,issue,a.day);
 h+=trendHTML(trendModel(historicalRows,{sourceOnly:true,day:a.day}),{title:'第'+(issue%1000)+'期 19–21点属性变化与21点参考',actual:a.actual,historical:true});
 for(const r of rr){h+='<p><b>源时间 '+E(r.sourceStamp.slice(11))+'</b> · 实采 '+E(localAt(r.collectedAt))+'（北京时间）<br>特码 '+fmt(r.special)+' 的当时热度第'+r.specialRank+'名'+(r.specialRankLast!==r.specialRank?'（并列至'+r.specialRankLast+'）':'')+'；特肖 '+E(r.actual.zodiac)+' 第'+r.actualZodiacRank+'名。号码榜首 '+fmt(r.topNumber)+'（'+E(r.topNumberZodiac)+'），生肖总量榜首 '+E(r.groups.zodiac[0].value)+(r.directZodiac?'，原站生肖首位 '+E(r.directZodiac[0].value):'，原站独立生肖数值缺失')+'。</p>';
 h+=table(['属性','原始热度占比（完整组）','实际特属性','总量方向','单码均值方向'],keys.map((k,i)=>[labels[i],(r.groups[k]||[]).map(g=>g.value+' '+p(g.share)).join(' / ')||'缺档',r.actual[k]??'—',directions[r.directions[k]?.total?.direction]||'缺档',directions[r.directions[k]?.mean?.direction]||'缺档']));
 h+='<small>特码原始热度 '+num(r.specialMoney)+' / 49码总计 '+num(r.displayTotal)+'；'+(r.regularSpacing?'金额近等差异常。':'未检出此类等差异常。')+(r.equalZodiacAmounts===true?' 两个生肖金额榜完全一致。':'')+'</small><hr>';
 }h+='</details>';}
 return h+'</details></section>';
}

const localDay=s=>{const at=Date.parse(s);return Number.isFinite(at)?new Date(at+8*3600000).toISOString().slice(0,10):'';};
const validThird=(x,lot)=>x&&x.lot===lot&&x.source==='S3'&&Number.isInteger(x.issue)&&Number.isFinite(Date.parse(x.capturedAt))&&Array.isArray(x.numbers)&&x.numbers.length===49&&new Set(x.numbers.map(v=>v?.n)).size===49&&x.numbers.every(v=>Number.isInteger(v?.n)&&v.n>=1&&v.n<=49&&typeof v.money==='number'&&Number.isFinite(v.money)&&v.money>=0)&&x.numbers.some(v=>v.money>0);
function thirdRouteContext(rec,lot,now=Date.now()){
 const day=localDay(rec?.capturedAt),at=chinaStamp(rec?.capturedAt),slot=at.slice(11,16),targetPeriod=typeof NEXT!=='undefined'?Number(NEXT):null,currentLot=typeof CUR_LOT!=='undefined'?CUR_LOT:null,sourcePeriod=Number.isInteger(targetPeriod)&&targetPeriod>1000?rec.issue:Number(rec.issue)%1000;
 const targetIssue=root.DrawCalendar160?.issue(targetPeriod,day),validUntil=DAY_RE.test(day)?Date.parse(day+'T21:30:00+08:00'):null;
 const sourceSettled=rec.resultSeenAtCollection===true,observer=slot>'21:00';
 let blockedReason='';
 if(lot!==currentLot||!Number.isInteger(targetPeriod)||targetIssue!==rec.issue)blockedReason='非当前彩种或期号，历史留档仅供复盘';
 else if(rec.manualImport||rec.historicalRead||rec.reviewOnly)blockedReason='手工或事后导入，不是可核验开奖前实际采集，仅供复盘';
 else if(rec.resultSeenAtCollection!==false||!['second','minute'].includes(rec.capturePrecision))blockedReason='未能确认真实开奖前采集状态和时间，仅供复盘';
 else if(!validUntil||day!==chinaStamp(now).slice(0,10)||Date.parse(rec.capturedAt)>now)blockedReason='采集日期或时刻与本期不符，仅供复盘';
 else if(now>=validUntil||sourceSettled||observer)blockedReason='21:00之后或开奖观察已结束，仅供复盘';
 return {lot,targetPeriod,sourcePeriod,sourceId:'S3',slot,referenceMode:'current',sourceSettled,observer,validUntil,blockedReason};
}
function thirdPanel(lot){
 let h='<section id="third-heat170" class="card"><h3>第三方 · 中彩网特码热度排行榜</h3><p>独立来源，不混入A、B站。<a href="https://yyaaff018899.49018899gg.app:8450/ok.html" target="_blank" rel="noopener noreferrer">查看原站</a>。</p>';
 const api=root.ThirdHeat172,staticRecords=root.MoneyHistory170Data?.thirdSnapshots||[];
 if(typeof api?.controls==='function')h+=api.controls(lot);
 const raw=typeof api?.list==='function'?api.list(lot,staticRecords):staticRecords;
 const list=(Array.isArray(raw)?raw:[]).filter(x=>validThird(x,lot)).sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));
 if(!list.length)return h+'<p>该彩种暂无已核验的第三方热度原值，不套用新澳榜单。</p></section>';
 let rec=typeof api?.selected==='function'?api.selected(lot,list):list[0];if(!validThird(rec,lot))rec=list[0];
 const third=rec.numbers.slice().sort((a,b)=>b.money-a.money||a.n-b.n).map(x=>[x.n,x.money]),day=localDay(rec.capturedAt),a=root.MoneyAudit169?.groups({numbers:rec.numbers},day),context=thirdRouteContext(rec,lot),routes=(n,rank)=>root.PracticalActions?.routeButtons([n],'number','中彩网 第'+rec.issue+'期 第'+rank+'名 '+fmt(n),context,{compact:true})||'';
 h+='<p><b>'+E({xa:'新澳',la:'老澳',gc:'港彩'}[lot]||lot)+E(rec.issue%1000)+'期 · '+E(localAt(rec.capturedAt))+' 北京时间记录</b>（期号 '+E(rec.issue)+'）；页面时钟 '+E(rec.pageClock||'未显示')+'。'+(rec.sourceUpdatedAt?'源站更新时间 '+E(rec.sourceUpdatedAt)+'。':'原始数据更新时间未证实。')+'这是已保存原始观察值，不能宣称实时刷新。新数据是否取得以操作结果为准。</p>';
 if(a)h+='<div style="background:#edf7f4;padding:8px"><b>本次热度分布结论</b><p>'+root.MoneyAudit169.digest(a).map(E).join('<br>')+'</p></div>'+table(['属性','各组热度占比'],a.result.map((xs,i)=>[labels[i],xs.map(g=>g.key+' '+(100*g.share).toFixed(2)+'%').join(' / ')||'映射待核']));
 h+='<p><b>榜首三名：</b></p><div style="display:flex;flex-wrap:wrap;gap:8px">'+third.slice(0,3).map(([n,m],i)=>'<div>'+(i+1)+'名 '+drawBall(n)+'（'+num(m)+'）'+routes(n,i+1)+'</div>').join('')+'</div>';
 if(context.blockedReason)h+='<p style="color:#805900">'+E(context.blockedReason)+'；此处不作为本期应用或排除。</p>';
 h+='<details><summary>完整49码原始热度（点击展开）</summary><div style="overflow-x:auto"><table style="min-width:570px;width:100%"><thead><tr><th>名次</th><th>号码</th><th>生肖</th><th>波色</th><th>五行</th><th>显示热度</th><th>应用／复盘</th></tr></thead><tbody>';
 h+=third.map(([n,m],i)=>{const wave=root.MoneyAudit169?.wave(n),element=root.MoneyAudit169?.element(n,day);return '<tr><td>'+(i+1)+'</td><td>'+drawBall(n)+'</td><td>'+E(root.DrawCalendar160?.zodiacFor(n,day)||'—')+'</td><td style="font-weight:700;color:'+(WAVE_COLORS[wave]||'#555')+'">'+E(wave||'待核')+'</td><td style="font-weight:700;color:'+(ELEMENT_COLORS[element]||'#555')+'">'+E(element||'待核')+'</td><td>'+num(m)+'</td><td>'+routes(n,i+1)+'</td></tr>';}).join('');
 return h+'</tbody></table></div></details><small>第三方当前已存档 '+list.length+' 份完整快照；只展示已保存的原始值，暂不足以证明真实投注总额或历史预测关系。新快照独立追加，不覆盖已存档。</small></section>';
}
root.MoneyHistory170={summary,overallPanel,histPanel,thirdPanel,drawBall,trendPanel,trendTime,rawTrendRows,historyTrendRows,trendModel,trendTableRows,source21Rows,changePP,thirdRouteContext};
})(typeof window==='undefined'?globalThis:window);
