(function(root){'use strict';const lotName=lot=>({xa:'新奥',la:'老奥',gc:'港彩',xgc:'新港彩'}[lot]||lot),fmt=n=>typeof n==='number'?String(n).padStart(2,'0'):n;
function format(lot,game,pool,action){return lotName(lot)+'，'+pool.map(fmt).join('，')+(game==='z3in2'?'三中二':game==='normal'?'平码范围':game==='z2'?'二中二':game==='tc'?'特串（角色见记录）':game==='z3'?(pool.length===3?'三中三':'三中三复式'):game==='pt'?'平特肖':game==='lx'?(pool.length===3?'三连肖':pool.length===4?'四连肖':pool.length===5?'五连肖':pool.length+'肖范围'):'特码')+(action==='exclude'?'排除':'');}
function drawMap(rows){
 const map=new Map(),dates=new Map(),conflicts=new Set();
 const day=row=>{
  const raw=String(row.date||row.d||'');
  if(/^\d{4}-\d\d-\d\d/.test(raw))return raw.slice(0,10).slice(5);
  return /^\d{1,2}\/\d{1,2}$/.test(raw)?raw.split('/').map(s=>s.padStart(2,'0')).join('-'):'';
 };
 for(const row of rows||[]){
  const period=Number(row?.p),balls=Array.isArray(row?.n)?row.n.concat(row.t):[];
  if(!Number.isInteger(period)||period<1||balls.length!==7||new Set(balls).size!==7||
   balls.some(n=>!Number.isInteger(n)||n<1||n>49))continue;
  const old=map.get(period),currentDate=day(row);
  if(old&&(old.t!==row.t||old.n.slice().sort((a,b)=>a-b).join()!==row.n.slice().sort((a,b)=>a-b).join()||
   dates.has(period)&&currentDate&&dates.get(period)!==currentDate))conflicts.add(period);
  if(!old)map.set(period,row);
  if(currentDate&&!dates.has(period))dates.set(period,currentDate);
 }
 for(const period of conflicts)map.delete(period);
 return {map,conflicts};
}
const heads=Array.from({length:5},(_,n)=>String(n)),tails=Array.from({length:10},(_,n)=>String(n)),
 zodiac=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
const attributeDomains={
 '头数':heads,'尾数':tails,'波色':[...'红蓝绿'],'五行':[...'金木水火土'],'大小':[...'大小'],'单双':[...'单双'],
 '合数单双':['合单','合双'],'家野':[...'家野'],'生肖':zodiac,'合数':Array.from({length:13},(_,i)=>String(i+1))
};
function specialRule(record){
 if(record.game!=='te'||!['track','exclude'].includes(record.action||'track'))return null;
 const key=String(record.attribute||record.strategy||'').replace(/^attribute-/,'');
 if(Object.hasOwn(attributeDomains,key)&&Array.isArray(record.values)&&record.values.length)return {key,values:record.values.map(String)};
 if(record.strategy==='six-zodiac'){
  const values=String(record.label||'').match(/^六肖范围观察[（(]([鼠牛虎兔龙蛇马羊猴鸡狗猪、]+)[）)]$/)?.[1].split('、');
  if(values?.length)return {key:'生肖',values};
 }
 return null;
}
function specialAttribute(record,draw,zod){
 const rule=specialRule(record);
 if(!rule||!draw)return null;
 const {key,values}=rule,n=draw.t,sum=Math.floor(n/10)+n%10,day=String(draw.date||draw.d||'');
 if(!values.every(v=>attributeDomains[key].includes(v)))return null;
 if(['生肖','家野','五行'].includes(key)&&day){
  const iso=/^\d{4}-\d\d-\d\d/.test(day)?day.slice(0,10):/^\d{1,2}\/\d{1,2}$/.test(day)?'2026-'+day.split('/').map(s=>s.padStart(2,'0')).join('-'):'';
  if(iso&&(iso<'2026-02-17'||iso>'2026-12-31'))return null;
 }
 const calculate={
  '头数':()=>Math.floor(n/10),'尾数':()=>n%10,'波色':()=>typeof gwv==='function'?gwv(n):null,
  '五行':()=>typeof gwx==='function'?gwx(n):null,'大小':()=>n<=24?'小':'大','单双':()=>n%2?'单':'双',
  '合数单双':()=>sum%2?'合单':'合双','家野':()=>{
   const value=zod?.(n);
   return zodiac.includes(value)?('牛马羊鸡狗猪'.includes(value)?'家':'野'):null;
  },'生肖':()=>zod?.(n),'合数':()=>sum
 };
 const actual=String(calculate[key]());
 if(!attributeDomains[key].includes(actual))return null;
 const matched=values.includes(actual);
 return {key,values,actual,number:n,success:record.action==='exclude'?!matched:matched};
}
function score(r,draw,zod){if(!draw)return null;if(r.game==='tc'){const normalHits=draw.n.filter(n=>(r.normalPool||[]).includes(n)),specialHits=(r.specialPool||[]).includes(draw.t)?[draw.t]:[];return {hits:[...normalHits,...specialHits],normalHits,specialHits,success:normalHits.length>=2&&specialHits.length>=1};}const hits=r.game==='te'?(r.pool.includes(draw.t)?[draw.t]:[]):['z3','z2','z3in2','normal'].includes(r.game)?draw.n.filter(n=>r.pool.includes(n)):r.game==='pt'?[...new Set(draw.n.map(zod))].filter(z=>r.pool.includes(z)):[...new Set(draw.n.concat(draw.t).map(zod))].filter(z=>r.pool.includes(z));const success=r.action==='range-combination'?hits.length>=(r.minHits??0)&&hits.length<=(r.maxHits??r.pool.length):r.action==='exclude-combination'?hits.length<=(r.maxHits??(r.game==='lx'?r.pool.length-1:2)):r.action==='exclude'?hits.length===0:r.game==='te'?hits.length===1:['z2','z3in2'].includes(r.game)?hits.length>=2:r.game==='normal'?hits.length>=1:r.game==='z3'?hits.length>=3:r.game==='pt'?hits.length>=1:hits.length>=Math.min(5,r.pool.length);const attribute=specialAttribute(r,draw,zod);if(specialRule(r)&&!attribute)return null;return {hits,success:attribute?.success??success,attribute,numberPoolSuccess:success,normalReference:r.game==='te'?draw.n.filter(n=>r.pool.includes(n)):undefined};}

function unique(records){const seen=new Set();return records.filter(r=>{const k=[r.lot,r.targetPeriod,r.modelVersion||'legacy',r.game,r.arm||'manual',r.strategy||r.label||r.source,r.action||'track',r.pool.slice().sort().join(','),['range-combination','exclude-combination'].includes(r.action)?(r.minHits??0)+'~'+(r.maxHits??(r.game==='lx'?r.pool.length-1:2)):''].join('|');if(seen.has(k))return false;seen.add(k);return true;});}
function expand(records){
 const out=[];
 for(const r of records){
  const linkedGroups=r.game==='lx'&&Array.isArray(r.groups)?r.groups.filter(g=>Array.isArray(g)&&g.length>=2&&g.length<=5&&new Set(g).size===g.length):[];
  if(linkedGroups.length){
   linkedGroups.forEach((pool,i)=>out.push({...r,recordId:(r.recordId||'')+':lx:'+i,groups:undefined,pool:pool.slice(),label:(r.label||'')+' · 连肖原组第'+(i+1)+'组'}));
   continue;
  }
  const isTriple=r.game==='z3'&&(!r.action||r.action==='track')&&!/ · (大范围|复式6码|主三码第)/.test(r.label||'');
  const triples=isTriple&&Array.isArray(r.triples)?r.triples.filter(g=>Array.isArray(g)&&g.length===3&&new Set(g).size===3&&g.every(n=>Number.isInteger(n)&&n>=1&&n<=49)):[];
  out.push(triples.length&&r.pool.length>3?{...r,label:(r.label||'')+' · 号码池覆盖'}:r);
  if(!isTriple)continue;
  for(const [suffix,pool] of [['大范围',r.broad],['复式6码',r.core],...triples.map((ns,i)=>['主三码第'+(i+1)+'组',ns])]){
   if(pool?.length)out.push({...r,recordId:(r.recordId||'')+':'+suffix,strategy:(r.strategy||'')+':'+suffix,label:(r.label||'')+' · '+suffix,pool:pool.slice(),broad:undefined,core:undefined,triples:undefined});
  }
 }
 return out;
}
root.PredictionReview={format,drawMap,specialRule,specialAttribute,score,unique,expand};if(typeof module!=='undefined')module.exports=root.PredictionReview;})(typeof self!=='undefined'?self:globalThis);
