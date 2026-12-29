(function(root){'use strict';
const balls=Array.from({length:49},(_,i)=>i+1),uniq=a=>[...new Set(a)],validDraw=d=>Array.isArray(d?.n)&&d.n.length===6&&uniq([...d.n,d.t]).length===7&&[...d.n,d.t].every(n=>balls.includes(n));
const date=(s)=>root.DrawCalendar160?.day(s?.date||s?.d),fmt=n=>String(n).padStart(2,'0'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const comb=(n,k)=>{if(n<k||k<0)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-i+1)/i;return r;};
const atLeast=(pool,n,k)=>{let x=0;for(let i=k;i<=Math.min(pool,n);i++)x+=comb(pool,i)*comb(49-pool,n-i);return x/comb(49,n);};
function zod(n,day){return root.DrawCalendar160?.zodiacFor(n,day);}
function attribute(n,k,day){
 if(k==='zodiac')return zod(n,day);
 if(k==='tail')return n%10;
 if(k==='size')return n<=24?'小':'大';
 if(k==='parity')return n%2?'单':'双';
 if(k==='wave')return [1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46].includes(n)?'红':[3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48].includes(n)?'蓝':'绿';
 return n;
}
const kinds=['zodiac','tail','size','parity','wave'],labels={zodiac:'生肖',tail:'尾数',size:'大小',parity:'单双',wave:'波色'};
function exactZBaseline(group,day){const counts=group.map(z=>balls.filter(n=>zod(n,day)===z).length);let ways=0;for(let mask=0;mask<(1<<counts.length);mask++){let omit=0,bits=0;for(let j=0;j<counts.length;j++)if(mask&(1<<j)){omit+=counts[j];bits++;}ways+=(bits%2?-1:1)*comb(49-omit,7);}return ways/comb(49,7);}
function groupScore(group,draw,kind,day=date(draw)){
 if(!validDraw(draw)||!day)return null;
 const g=uniq(group||[]),valid=kind==='zodiac'?g.length===5&&g.every(z=>balls.some(n=>zod(n,day)===z)):g.length===3&&g.every(n=>balls.includes(n));
 if(!valid)return null;
 const actual=kind==='zodiac'?uniq([...draw.n,draw.t].map(n=>zod(n,day))):draw.n;
 const hit=g.filter(x=>actual.includes(x));return {group:g,hits:hit,hitCount:hit.length,full:hit.length===g.length,baseline:kind==='zodiac'?exactZBaseline(g,day):comb(46,3)/comb(49,6),kind};
}
function drawFor(p,manual){
 const rows=(manual||[]).filter(d=>Number(d.p)===Number(p.issue)||Number(d.p)===Number(p.period)&&Number(p.issue)<2027001);
 const own=rows.concat(p.result||[]).filter(validDraw);if(!own.length)return null;const ref=own[0],day=date(ref);
 if(!day||own.some(d=>d.t!==ref.t||d.n.slice().sort((a,b)=>a-b).join()!==ref.n.slice().sort((a,b)=>a-b).join()||date(d)&&date(d)!==day))return null;
 return {...ref,date:day};
}
function snapshots(p,raw,day){
 const all=[...(raw?.snapshots||p.snapshots||[]),p.first,p.retained,p.last,p.eveningLast,p.snapshot,...Object.values(p.timeSlots||{})].filter(Boolean);
 const byStamp=new Map(),seen=new Set();for(const s of all.sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt))){
  if(s.resultSeenAtCollection!==false||s.historicalRead||s.timestampPrecision==='posthoc'||s.reviewOnly||s.initialBoard159||s.zodiac2026Verified!==true)continue;
  const at=Date.parse(s.collectedAt),stamp=String(s.websiteUpdatedAt||'').replace('T',' ');if(!Number.isFinite(at)||!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(stamp)||stamp.slice(0,10)!==day)continue;
  const local=new Date(at+28800000).toISOString().slice(0,19).replace('T',' ');
  if(local.slice(0,10)!==day||local.slice(11)<'19:00:00'||local.slice(11)>='21:30:00'||stamp.slice(11)<'19:00:00'||stamp.slice(11)>'21:30:00'||stamp>local)continue;
  const ranks=(s.numbers||[]).map(x=>typeof x==='number'?x:x?.n);if(ranks.length!==49||uniq(ranks).length!==49||!ranks.every(n=>balls.includes(n)))continue;
  if(s.numbers.every(x=>typeof x==='object')&&s.numbers.every(x=>!Number(x.money)))continue;
  if(byStamp.has(stamp)||seen.has(s.id||stamp+'|'+ranks.join()))continue;
  seen.add(s.id||stamp+'|'+ranks.join());byStamp.set(stamp,{stamp,collectedAt:s.collectedAt,ranks});
 }
 return [...byStamp.values()];
}
function analyze({periods=[],manual=[],rawByIssue=()=>null,source='A'}={}){
 const data=[],issues=new Set();for(const p of periods){
  if(issues.has(Number(p.issue)))continue;issues.add(Number(p.issue));
  const d=drawFor(p,manual);if(!d)continue;
  let raw=rawByIssue(Number(p.issue));if(raw&&(Number(raw.issue)!==Number(p.issue)||raw.lot!==undefined&&p.lot!==undefined&&raw.lot!==p.lot||raw.sourceId&&raw.sourceId!==source))raw=null;
  for(const s of snapshots(p,raw,d.date)){
   const top=s.ranks.slice(0,5),n=d.n,t=d.t;
   const attrs={};for(const k of kinds){const vals=uniq(top.map(v=>attribute(v,k,d.date)));if(vals.some(v=>v==null))continue;const domain=balls.filter(v=>vals.includes(attribute(v,k,d.date)));attrs[k]={values:vals,covered:domain.length,specialHit:domain.includes(t),baseline:domain.length/49,normalHits:n.filter(v=>domain.includes(v)),allHits:[...n,t].filter(v=>domain.includes(v))};const counts=vals.map(v=>({v,count:top.filter(x=>attribute(x,k,d.date)===v).length})).sort((a,b)=>b.count-a.count);if(counts.length===1||counts[0].count>counts[1].count){const dominant=counts[0].v,domSize=balls.filter(v=>attribute(v,k,d.date)===dominant).length;attrs[k].dominant={value:dominant,count:counts[0].count,specialHit:attribute(t,k,d.date)===dominant,baseline:domSize/49};}}
   data.push({issue:Number(p.issue),day:d.date,source,stamp:s.stamp,collectedAt:s.collectedAt,top,attrs,normalHits:n.filter(v=>top.includes(v)),allHits:[...n,t].filter(v=>top.includes(v)),specialHit:top.includes(t),triple:groupScore(top.slice(0,3),d,'number'),fiveZodiac:groupScore(top.map(n=>zod(n,d.date)),d,'zodiac')});
  }
 }
 data.sort((a,b)=>a.issue-b.issue||a.stamp.localeCompare(b.stamp));
 const stats={};for(const k of kinds){
  const a=data.filter(r=>r.attrs[k]);const by=new Map();for(const r of a){if(!by.has(r.issue))by.set(r.issue,[]);by.get(r.issue).push(r.attrs[k]);}
  const n=a.length,avg=(xs,key)=>xs.reduce((s,v)=>s+Number(v[key]),0)/xs.length;
  const dom=a.filter(r=>r.attrs[k].dominant).map(r=>r.attrs[k].dominant); stats[k]={dominant:{n:dom.length,hits:dom.filter(x=>x.specialHit).length,baseline:dom.length?avg(dom,'baseline'):null},observations:n,issues:by.size,specialHit:a.filter(r=>r.attrs[k].specialHit).length,averageBaseline:n?avg(a.map(r=>r.attrs[k]),'baseline'):null,periodWeightedRate:by.size?[...by.values()].reduce((s,x)=>s+avg(x,'specialHit'),0)/by.size:null,periodWeightedBaseline:by.size?[...by.values()].reduce((s,x)=>s+avg(x,'baseline'),0)/by.size:null};
 }
 return {data,stats,issues:uniq(data.map(r=>r.issue)).length,source};
}
const pct=n=>n==null?'—':(100*n).toFixed(1)+'%';
function panel(opts){const a=analyze(opts);let h='<section class="card"><h4>'+esc(a.source)+'站 · 前五名属性实采复盘</h4><p>同一期相同原站更新时间只计一次；19:00—21:30前真实留存且未见开奖结果。最后21:30或以后只供核对，不补填历史。以下以每期同等权重汇总；同一期多次更新不是独立开奖。</p>';
 if(!a.data.length)return h+'<p>尚无符合口径的实采且已结算资料。</p></section>';
 h+='<p>'+a.issues+'期，'+a.data.length+'次独立更新留档</p>';
 for(const k of kinds){const s=a.stats[k];h+='<p>'+labels[k]+'：覆盖实际特属性 '+s.specialHit+'/'+s.observations+'次 · 每期平均 '+pct(s.periodWeightedRate)+' · 同范围基准 '+pct(s.periodWeightedBaseline)+(s.dominant.n?'；多数属性 '+s.dominant.hits+'/'+s.dominant.n+'（基准 '+pct(s.dominant.baseline)+'），反向 '+(s.dominant.n-s.dominant.hits)+'/'+s.dominant.n+'（基准 '+pct(1-s.dominant.baseline)+'）':'')+'</p>';}
 const groups=a.data.filter(r=>r.triple),full=groups.filter(r=>r.triple.full).length;h+='<p>前三号码组三中三（仅六正码）：'+full+'/'+groups.length+'次完整中；单组随机基准 '+pct(comb(46,3)/comb(49,6))+ '。</p>';const zGroups=a.data.filter(r=>r.fiveZodiac),zFull=zGroups.filter(r=>r.fiveZodiac.full).length;h+='<p>前五号码恰好五个不同生肖：'+zFull+'/'+zGroups.length+'次完整中齐（七球去重）；'+(zGroups.length?'同组合平均随机基准 '+pct(zGroups.reduce((sum,r)=>sum+r.fiveZodiac.baseline,0)/zGroups.length):'暂无可计分的五生肖组')+'。</p><details><summary>逐期原始榜首五码、属性、正码／七球及特号核对</summary>';
 for(const r of a.data.slice().reverse()){h+='<p>'+r.issue+' · 原站 '+esc(r.stamp)+' · '+r.top.map(fmt).join('、')+'<br>六正码中 '+r.normalHits.length+'个（'+r.normalHits.map(fmt).join('、')+'）/ 七球 '+r.allHits.length+'个；前三组三正码 '+r.triple.hitCount+'/3；'+(r.fiveZodiac?'五肖 '+r.fiveZodiac.hitCount+'/5；':'不足五个不同生肖；')+'特码 '+(r.specialHit?'中':'未中')+'<br>'+kinds.filter(k=>r.attrs[k]).map(k=>labels[k]+' '+esc(r.attrs[k].values.join('、'))+'：'+(r.attrs[k].specialHit?'中':'未中')+'，覆盖'+r.attrs[k].covered+'码').join('；')+'</p>';}
 return h+'</details><small>仅历史统计，不证明下一期规律；缺失资料不计入分母。</small></section>';
}
const api={analyze,panel,groupScore,atLeast,attribute,exactZBaseline};root.HistoricalEvidence168=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
