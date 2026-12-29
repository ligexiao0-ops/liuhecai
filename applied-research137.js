(function(root){
'use strict';
const VERSION='10101155',ARMS=['H','F','R'],LABEL={H:'历史基线',F:'数据参考',R:'反向压力试验'},balls=Array.from({length:49},(_,i)=>i+1),animals=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
const marketCache=new Map(),outputCache=new Map();let sourceRevision=0,pendingSave=false;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),unique=a=>[...new Set(a)];
function hash(value){let h=2166136261;for(const c of JSON.stringify(value)??'null')h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16);}
function backfill(){return typeof BACKFILL_STATE!=='undefined'&&BACKFILL_STATE?.running;}
function currentGame(){return typeof activeTab!=='undefined'&&activeTab==='lx'?'lx':typeof activeTab!=='undefined'&&['zm3','pa'].includes(activeTab)?'z3':'te';}
function mode(game=currentGame()){const m=typeof UP==='undefined'?null:UP.applied137_modes?.[game];return ['H','F','R','legacy'].includes(m)?m:'F';}
function active(game=currentGame()){return !!root.AppliedModel137&&typeof DR!=='undefined'&&DR.length>=31&&!backfill()&&!(typeof winCurOff==='function'&&winCurOff()>0)&&mode(game)!=='legacy';}
function prefsKey(){if(typeof UP==='undefined')return '';return hash(Object.fromEntries(Object.entries(UP).filter(([k])=>/^(te_|zm3_|lx_|l2_|pt_|exact|tailStudy|applied137_)/.test(k)&&!/(snapshot|history|forecast|records|journal|saved)/i.test(k))));}
function signature(){return VERSION+'|'+sourceRevision+'|'+prefsKey();}
function ctxOr(value){if(value)return value;return typeof getPracticeContext==='function'?getPracticeContext():null;}
function fullDay(period){try{const d=pToDate(period);if(root.BettingSlots82&&typeof CUR_LOT!=='undefined'&&Number(period)===Number(NEXT))return root.BettingSlots82.expectedDay(CUR_LOT,period,d);return /^\d{4}-\d\d-\d\d/.test(d)?d.slice(0,10):/^\d\d\/\d\d$/.test(d)?'2026-'+d.replace('/','-'):null;}catch{return null;}}
const fixedClocks=['19:00','19:30','20:00','20:30','21:00'];
function clock(game){
 const selected=typeof UP!=='undefined'?UP.applied137_clock:null;
 return fixedClocks.includes(selected)?selected:game==='te'?'20:30':'latest';
}
function validRanks(s){if(!Array.isArray(s?.numbers)||!Array.isArray(s?.zodiacs))return false;const ns=s.numbers.map(v=>typeof v==='number'?v:v?.n),zs=s.zodiacs.map(v=>typeof v==='string'?v:v?.z);return ns.length===49&&new Set(ns).size===49&&ns.every(n=>balls.includes(n))&&zs.length===12&&new Set(zs).size===12&&zs.every(z=>animals.includes(z));}
function knownDay(d){if(!d)return null;const s=String(d);return /^\d{4}-\d\d-\d\d/.test(s)?s.slice(0,10):/^\d{1,2}\/\d{1,2}$/.test(s)?'2026-'+s.split('/').map(v=>v.padStart(2,'0')).join('-'):null;}
function sample(p,slot,date,previous=false,draw){const s=p?.timeSlots?.[slot],delay=Date.parse(s?.collectedAt)-Date.parse(s?.scheduledAt);if(!date||!p||s&&root.BettingSlots82&&!root.BettingSlots82.observedOn(s,date)||Number(p.issue)!==2026000+Number(p.period)||[p.result?.date,draw?.d,draw?.date].some(d=>knownDay(d)&&knownDay(d)!==date)||!s||typeof s.scheduledAt!=='string'||typeof s.collectedAt!=='string'||!validRanks(s)||s.scheduledAt?.slice(0,10)!==date||s.scheduledAt.slice(11,16)!==slot||!Number.isFinite(delay)||delay<0||delay>60000||Date.parse(s.collectedAt)>Date.now()||s.resultSeenAtCollection||new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(0,10)!==date)return null;if(!previous&&p.result)return null;if(previous&&p.result&&(!Array.isArray(p.result.n)||p.result.n.length!==6||new Set(p.result.n.concat(p.result.t)).size!==7||!p.result.n.concat(p.result.t).every(n=>balls.includes(n))))return null;if(previous&&p.result&&draw&&(p.result.t!==draw.t||p.result.n?.slice().sort((a,b)=>a-b).join()!==draw.n.slice().sort((a,b)=>a-b).join()))return null;return s;}
function sources(ctx,game){const entry=marketCache.get(ctx.lot+'|'+ctx.meta.targetPeriod),target=Number(ctx.meta.targetPeriod),prior=Number(ctx.meta.sourcePeriod),date=fullDay(target),last=ctx.rows.at(-1),oldDate=knownDay(last?.date||last?.d)||fullDay(prior),slot=clock(game||'te'),market={},metadata=[];for(const [i,name] of ['A','B'].entries()){const stored=entry?.data?.[i],data=stored?.lot===ctx.lot&&stored?.sourceId===name?stored:null,periods=Array.isArray(data?.periods)?data.periods:[],p=periods.find(p=>Number(p.period)===target),old=periods.find(p=>Number(p.period)===prior),now=sample(p,slot,date),previous=sample(old,slot,oldDate,true,last),early=sample(p,'19:00',date);market[name]={now,previous,early};metadata.push({source:name,nowId:now?.id||null,previousId:previous?.id||null,earlyId:early?.id||null,collectedAt:now?.collectedAt||null,websiteUpdatedAt:now?.websiteUpdatedAt||null,ready:!!now&&!!previous});}let comparison=null;
 if(['z3','lx'].includes(game)&&root.BettingEvidence155){
  comparison=root.BettingEvidence155.markets(entry?.data||[],{lot:ctx.lot,period:target,expectedDay:date,draws:ctx.rows,zod:ctx.zod,slot});
  comparison.stations.forEach((station,i)=>{
   market[station.source]=station;metadata[i]={source:station.source,nowId:station.latest?.id||null,previousId:station.previous?.id||null,
    mappedId:station.mappedNow?.id||null,earlyId:station.early?.id||null,ready:!!station.previous&&!!station.mappedNow,
    latestSlot:station.latestSlot,mappedSlot:station.mappedSlot,collectedAt:station.latest?.collectedAt||null,websiteUpdatedAt:station.latest?.websiteUpdatedAt||null};
  });
 }
 return {market,metadata,entry,date,slot,comparison,settled:!!entry?.data?.some((d,i)=>d?.lot===ctx.lot&&d?.sourceId===['A','B'][i]&&Array.isArray(d.periods)&&d.periods.some(p=>Number(p.issue)===(Number(target)>1000?Number(target):2026000+Number(target))&&Number(p.period)===target&&p.result)),fingerprint:hash([ctx.lot,target,slot,market])};}
function historyValid(rows){return rows?.length>=31&&rows.slice(-31).every((r,i,a)=>r.n?.length===6&&new Set(r.n.concat(r.t)).size===7&&r.n.concat(r.t).every(n=>Number.isInteger(n)&&balls.includes(n))&&(!i||Number(r.p)===Number(a[i-1].p)+1));}
function packet(game,value){const ctx=ctxOr(value);if(!ctx||!root.AppliedModel137||!historyValid(ctx.rows))return {available:false,reason:'需要最近31期连续且完整的开奖记录，缺期不补造',ctx};const src=sources(ctx,game),calibration={};
 const evidence=root.BettingCalibration149;
 if(evidence&&game!=='lx')for(const [i,source] of ['A','B'].entries()){
  const archive=src.entry?.data?.[i];
  if(archive?.lot!==ctx.lot||archive?.sourceId!==source)continue;
  const learned=evidence.analyze(archive.periods,game,Number(ctx.meta.targetPeriod),ctx.rows);
  calibration[source]=learned;
  if(src.slot==='21:00')src.market[source].rankWeight=learned.weight;
 }
 const studyKey=game+'|'+(src.slot==='latest'?'21:00':src.slot);
 const entry=src.entry;
 let report=entry?.evidence?.[studyKey];
 if(Array.isArray(entry?.data)&&src.comparison&&report===undefined){
  report=root.BettingEvidence155.learn(entry.data||[],{period:Number(ctx.meta.targetPeriod),game,zod:ctx.zod,slot:studyKey.split('|')[1]});
  (entry.evidence||={})[studyKey]=report;
 }
 src.fingerprint=hash([src.metadata,Object.values(src.market).map(m=>m.rankWeight||1)]);
 const key=hash([game,ctx.lot,ctx.meta,ctx.rows.map(r=>[r.p,r.d,r.n,r.t]),prefsKey(),src.fingerprint,report?.factors.map(r=>[r.key,r.weight]),calibration]);
 if(outputCache.has(key))return outputCache.get(key);
 const signal=src.comparison&&root.BettingEvidence155.signals(src.comparison.stations,src.comparison.prior.draw,game,ctx.zod);
 const marketEvidence=signal?value=>root.BettingEvidence155.score(signal,report,value):null;
 const generated=root.AppliedModel137.generate(ctx.rows,game,src.market,{zod:ctx.zod,marketEvidence});
 const p={available:generated.available!==false,reason:generated.reason,ctx,src,generated,key,calibration,report};
 outputCache.set(key,p);
 if(outputCache.size>12)outputCache.delete(outputCache.keys().next().value);
 return p;
}
function armOf(arm,game){return ARMS.includes(arm)?arm:mode(game)==='legacy'?'H':mode(game);}
function numbers(game,list,value,arm){const p=packet(game,value);if(!p.available)return list.slice();const order=p.generated[armOf(arm,game)];return list.slice().sort((a,b)=>order.indexOf(a)-order.indexOf(b));}
function scoreParts(game,arm,fact){
 if(arm==='H')return [{label:'历史冷热与遗漏',points:100*fact.base,note:'近30期频率及各号码／生肖遗漏按历史基线计分'}];
 if(arm==='F'&&['z3','lx'].includes(game)&&Array.isArray(fact.evidence)){
  const evidence=fact.evidence.map(r=>({label:r.name,points:100*r.points,note:r.sample+'期历史匹配；'+(r.supported?'前后段同方向':'样本或效果不足')})),
   added=evidence.reduce((s,r)=>s+r.points,0),capped=Math.max(-15,Math.min(15,added));
  const rows=[{label:'历史冷热与遗漏',points:84*fact.base,note:'基础分'}, {label:'冷热、遗漏位次映射',points:16*fact.historyMap,note:'按开奖历史生成'}].concat(evidence);
  if(capped!==added)rows.push({label:'榜单总调整封顶',points:capped-added,note:'最多加减15分'});
  return rows;
 }
 return [{label:LABEL[arm]+'综合分',points:100*fact['score'+arm],note:'历史走势与分站位次资料'}];
}
function reorder(game,rows,value){
 if(!active(game))return rows;
 const p=packet(game,value);if(!p.available)return rows;
 const arm=armOf(null,game),order=p.generated[arm],field=game==='lx'?'z':'n';
 const scores=new Map(p.generated.facts.map(f=>[f.value,f]));
 return rows.map(r=>{
  if(r.hardExcluded||r.s<=-500||!scores.has(r[field]))return r;
  const f=scores.get(r[field]),parts=scoreParts(game,arm,f);
  return {...r,legacyScore:r.s,s:100*f['score'+arm],projects:parts,rs:(r.rs||[]).concat(parts.map(x=>x.label)),rk:order.indexOf(r[field])};
 }).sort((a,b)=>b.s-a.s);
}
function normal(value,arm){
 const p=packet('z3',value),a=armOf(arm,'z3');if(!p.available)return {pool:[],triples:[],broad:[],core:[],arm:a,reason:p.reason};
 const ctx=p.ctx,layer=typeof UP!=='undefined'&&typeof TailPracticeStudy!=='undefined'&&(UP.exactTailOnly||UP.tailStudyMode&&UP.tailStudyMode!=='all')?new Set(TailPracticeStudy.range(ctx.rows,TailPracticeStudy.modes[UP.tailStudyMode]?UP.tailStudyMode:'all')):null,allowed=n=>ctx.z3Allowed(n)&&(!layer||layer.has(n)),rank=p.generated[a],search=[];let pool=[];
 for(let n=Math.min(8,rank.filter(allowed).length);n>=3&&!pool.length;n--){pool=root.AppliedModel137.chooseNumberPool(rank,n,allowed,ctx.poolValid);search.push({size:n,limited:pool.searchLimited,nodes:pool.nodesVisited,reason:pool.reason});}
 const tripleValid=ns=>ctx.tripleValid(ns)&&(!UP.exactTripleMode||UP.exactTripleMode==='auto'||typeof ExactCombos!=='undefined'&&ExactCombos.describe(ns,ctx.zod,n=>ctx.attrs(n)['五行'])[UP.exactTripleMode]);
 const triples=root.AppliedModel137.chooseTriples(rank,pool,ctx.poolValid,tripleValid,6),core=pool.length>=6?root.AppliedModel137.chooseNumberPool(rank,6,n=>pool.includes(n),ctx.poolValid):[];
 return {...baseOutput(p,'z3',a),pool,broad:pool.slice(),core:core.slice(),triples,search,reason:!pool.length?(search.some(s=>s.limited)?'在搜索预算内尚未找到合法号码池，请减少冲突条件后重试':'当前限制下没有合法号码池'):!triples.length?'号码池中没有满足全部组限制的三数组合':search.some(s=>s.limited)?'较大范围搜索达到预算，现列出已找到的合法方案':null};
}
function special(value,arm){const p=packet('te',value),a=armOf(arm,'te');if(!p.available)return {pool:[],arm:a,reason:p.reason};const rank=p.generated[a],pool=rank.filter(p.ctx.teAllowed).slice(0,24);return {...baseOutput(p,'te',a),pool,single:pool[0]??null};}
function linked(value,arm){
 const p=packet('lx',value),a=armOf(arm,'lx');
 if(!p.available)return {pool:[],groups:[],linkedBySize:{},arm:a,reason:p.reason};
 const rank=p.generated[a],valid=zs=>!p.ctx.lxValid||p.ctx.lxValid(zs);
 const linkedBySize=Object.fromEntries([3,4,5].map(size=>[size,root.AppliedModel137.chooseLinked(rank,size===5?3:1,valid,size)]));
 const groups=linkedBySize[5];
 return {...baseOutput(p,'lx',a),groups,linkedBySize,pool:groups[0]||[],reason:groups.length?'':'当前必含、排除或组合限制下没有合法五连组合'};
}
function baseOutput(p,game,arm){return {game,arm,modelVersion:VERSION,strategy:'applied137-'+game+'-'+arm,label:LABEL[arm]+'实选',sourceFingerprint:p.key,facts:p.generated.facts,historyPools:p.generated.historyPools,bettingPools:p.generated.bettingPools,rankKinds:p.generated.rankKinds,sourceData:p.src.metadata,clock:p.src.slot,hasMarket:p.src.metadata.some(m=>m.ready),target:p.ctx.meta.targetPeriod,sourcePeriod:p.ctx.meta.sourcePeriod};}
function safeTime(ctx){const s=sources(ctx),cut=Date.parse(s.date+'T21:30:00+08:00'),all=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:typeof DR==='undefined'?ctx.rows:DR;return {ok:['xa','gc'].includes(ctx.lot)&&!backfill()&&!(typeof winCurOff==='function'&&winCurOff()>0)&&ctx.meta.targetPeriod===ctx.meta.sourcePeriod+1&&Math.max(...all.map(r=>+r.p))===+ctx.meta.sourcePeriod&&!all.some(r=>+r.p===+ctx.meta.targetPeriod)&&Number.isFinite(cut)&&Date.now()<cut&&!s.settled,cut,settled:s.settled};}
function recordGenerated(game,output,value){const ctx=ctxOr(value);if(!ctx||!output?.sourceFingerprint||!Array.isArray(output.pool)||!ARMS.includes(output.arm)||!safeTime(ctx).ok||typeof UP==='undefined')return false;if(output.game!==game||output.modelVersion!==VERSION||Number(output.target)!==Number(ctx.meta.targetPeriod)||Number(output.sourcePeriod)!==Number(ctx.meta.sourcePeriod)||output.sourceFingerprint!==packet(game,ctx).key)return false;const target=Number(ctx.meta.targetPeriod),fp=output.sourceFingerprint,id=[VERSION,ctx.lot,target,game,output.arm,fp].join('|');UP.practice_forecasts=UP.practice_forecasts||[];if(UP.practice_forecasts.some(r=>r.recordId===id))return false;const at=new Date().toISOString();UP.practice_forecasts.push({recordId:id,lot:ctx.lot,sourcePeriod:ctx.meta.sourcePeriod,targetPeriod:target,game,arm:output.arm,strategy:output.strategy,modelVersion:VERSION,sourceFingerprint:fp,pool:output.pool.slice(),broad:output.broad?.slice(),core:output.core?.slice(),triples:output.triples?.map(g=>g.slice()),groups:output.groups?.map(g=>g.slice()),linkedBySize:output.linkedBySize,label:output.label,action:'track',savedAt:at,generatedAt:at,validUntil:safeTime(ctx).cut,retrospective:false,prospective137:true,clock:output.clock,sourceData:output.sourceData,historyPools:output.historyPools,bettingPools:output.bettingPools,selectionParameters:{constraints:prefsKey(),mode:output.arm,clock:output.clock,numberCount:output.pool.length,groupCount:output.groups?.length||output.triples?.length||1},activeMode:mode(game),selected:mode(game)===output.arm,empty:!output.pool.length,reason:output.reason||null,search:output.search||null,source:'系统生成批次；实际采用另存操作记录'});if(!pendingSave){pendingSave=true;const savedPrefs=UP;Promise.resolve().then(()=>{pendingSave=false;if(typeof UP!=='undefined'&&UP===savedPrefs&&typeof saveData==='function')saveData();});}return true;}
function stamps155(data){
 return data?.map(d=>d&&[d.periods?.length,d.periods?.[0]?.last?.id,d.periods?.[0]?.result?.date,
  d.raw?.snapshots?.length,d.raw?.snapshots?.at(-1)?.id]);
}
async function ensureData(value,force=false){
 const ctx=ctxOr(value);if(!ctx||!['xa','gc'].includes(ctx.lot)||typeof BettingData71==='undefined')return;
 const key=ctx.lot+'|'+ctx.meta.targetPeriod,old=marketCache.get(key);if(old?.busy||!force&&old?.checkedAt&&Date.now()-old.checkedAt<120000)return;marketCache.set(key,{...old,busy:true});
 try{
  const rs=await Promise.allSettled(['A','B'].map(s=>BettingData71.study125(ctx.lot,s,ctx.rows,ctx.meta.targetPeriod,{force}))),data=rs.map(r=>r.status==='fulfilled'?r.value:null),changed=JSON.stringify(stamps155(old?.data))!==JSON.stringify(stamps155(data));
  marketCache.set(key,{busy:false,data,checkedAt:Date.now(),error:rs.some(r=>r.status==='rejected')?'部分来源未读到；缺失项目保持中性，不使用旧期替代':''});
  if(marketCache.size>3)marketCache.delete(marketCache.keys().next().value);
  if(changed){sourceRevision++;outputCache.clear();if(typeof CUR_LOT!=='undefined'&&ctx.lot===CUR_LOT&&ctx.meta.targetPeriod===NEXT&&typeof activeTab!=='undefined'&&['te','tea','pa','zm3','lx','plan','rev'].includes(activeTab))render();}
 }catch(e){marketCache.set(key,{busy:false,data:null,checkedAt:Date.now(),error:'此次两站读取失败，使用历史特征；可点击刷新重试'});console.error('[applied137 source]',e);}
 finally{const entry=marketCache.get(key);if(entry)entry.busy=false;}
}
const labels={te:'特码',z3:'正码号码／三中三',lx:'连肖'},fmt=n=>typeof n==='number'?String(n).padStart(2,'0'):n;
function outputFor(game,ctx,arm){return game==='te'?special(ctx,arm):game==='lx'?linked(ctx,arm):normal(ctx,arm);}
function latestRecords(records,version=VERSION){
 const byBatch=new Map(),eligible=[];
 for(const r of records){const at=Date.parse(r.savedAt);if(r.modelVersion!==version||!r.prospective137||r.retrospective||!ARMS.includes(r.arm)||!Number.isFinite(at)||!Number.isFinite(r.validUntil)||at>=r.validUntil||at>Date.now()||!['te','z3','lx'].includes(r.game)||Number(r.targetPeriod)!==Number(r.sourcePeriod)+1||!Array.isArray(r.pool)||new Set(r.pool).size!==r.pool.length||!r.sourceFingerprint)continue;
  const key=[r.lot,r.targetPeriod,r.game].join('|'),old=byBatch.get(key);const domain=r.game==='lx'?animals:balls,validGroups=(gs,size)=>gs===undefined||Array.isArray(gs)&&gs.every(g=>Array.isArray(g)&&g.length===size&&new Set(g).size===size&&g.every(v=>domain.includes(v)));if(!r.pool.every(v=>domain.includes(v))||!validGroups(r.triples,3)||!validGroups(r.groups,5)||![3,4].every(size=>validGroups(r.linkedBySize?.[size],size)))continue;if(!old||old.at<=at)byBatch.set(key,{at,fp:r.sourceFingerprint});eligible.push(r);
 }
 const result=new Map();for(const r of eligible){const key=[r.lot,r.targetPeriod,r.game].join('|');if(byBatch.get(key).fp===r.sourceFingerprint)result.set(key+'|'+r.arm,r);}return [...result.values()];
}
function drawMap(rows){const map=new Map(),conflicts=new Set();for(const r of rows||[]){if(!r.n||r.n.length!==6||new Set(r.n.concat(r.t)).size!==7||!r.n.concat(r.t).every(n=>balls.includes(n)))continue;const key=+r.p,old=map.get(key);if(old&&(old.t!==r.t||old.n.slice().sort((a,b)=>a-b).join()!==r.n.slice().sort((a,b)=>a-b).join()))conflicts.add(key);else map.set(key,r);}for(const p of conflicts)map.delete(p);return {map,conflicts};}
function grade(record,draw,zod){if(!draw||!record.pool?.length)return null;if(record.game==='te')return {hits:record.pool.includes(draw.t)?1:0,success:record.pool.includes(draw.t)};if(record.game==='z3'){const hits=draw.n.filter(n=>record.pool.includes(n)).length,groups=record.triples||[];return {hits,success:hits>=3,groupSuccess:groups.some(g=>g.every(n=>draw.n.includes(n))),groupHits:groups.map(g=>g.filter(n=>draw.n.includes(n)).length)};}const actual=new Set(draw.n.concat(draw.t).map(zod)),groups=record.groups?.length?record.groups:[record.pool],hits=record.pool.filter(z=>actual.has(z)).length;
 const shorter=Object.fromEntries([3,4].filter(size=>record.linkedBySize?.[size]?.length).map(size=>[size,record.linkedBySize[size].map(g=>({pool:g,hits:g.filter(z=>actual.has(z)).length}))]));
 return {hits,success:groups.some(g=>g.length===5&&g.every(z=>actual.has(z))),groupHits:groups.map(g=>g.filter(z=>actual.has(z)).length),shorter};}
function reviewHtml(version=VERSION){
 if(typeof UP==='undefined'||typeof DR==='undefined')return '';const all=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR,draws=drawMap(all),raw=(UP.practice_forecasts||[]).filter(r=>r.modelVersion===version&&r.lot===CUR_LOT),records=latestRecords(raw,version),periods=unique(records.map(r=>r.targetPeriod)).sort((a,b)=>b-a),shape=r=>r.pool.length+'项／'+(r.game==='z3'?(r.triples||[]).length:r.game==='lx'?(r.groups||[]).length:1)+'组';
 let h='<section class="card applied137"><h3>实选三路复盘 · v'+esc(version)+' 原保存号码</h3><p>每期只核对截止前最后一个共同生成批次，不把同一期多次更新算成多期开奖。各路无解状态也保留；范围或组数不同分开统计。系统生成批次与实际点击采用记录分开，不补造历史提前成绩。</p>'+(draws.conflicts.size?'<p>开奖结果冲突 '+[...draws.conflicts].join('、')+' 期已退出统计，请先核对原始记录。</p>':'');
 for(const game of ['te','z3','lx']){const batches=new Map();for(const r of records.filter(r=>r.game===game)){if(!batches.has(r.targetPeriod))batches.set(r.targetPeriod,[]);batches.get(r.targetPeriod).push(r);}const paired=[...batches.values()].filter(rs=>ARMS.every(a=>rs.some(r=>r.arm===a&&r.pool.length))&&unique(rs.map(shape)).length===1&&draws.map.has(+rs[0].targetPeriod));h+='<h4>'+labels[game]+'</h4><p>同一期、同条件、同范围／组数且三路均有解的共同可比样本：'+paired.length+'期。</p>';
 for(const arm of ARMS){const shared=paired.map(rs=>rs.find(r=>r.arm===arm)),sharedHits=shared.map(r=>grade(r,draws.map.get(+r.targetPeriod),gz));h+='<p><b>'+LABEL[arm]+' · 共同样本</b>：'+sharedHits.filter(s=>game==='z3'?s.groupSuccess:s.success).length+'/'+paired.length+'期实际方案全中'+(game==='z3'?'；范围含≥3正码 '+sharedHits.filter(s=>s.success).length+'/'+paired.length+'期':'')+'。</p>';const rs=records.filter(r=>r.game===game&&r.arm===arm),widths=unique(rs.filter(r=>r.pool.length).map(shape));h+='<p><b>'+LABEL[arm]+' · 非配对独立汇总</b> · 无合法输出 '+rs.filter(r=>!r.pool.length).length+'期</p>';for(const width of widths){const part=rs.filter(r=>shape(r)===width),done=part.map(r=>({r,s:grade(r,draws.map.get(+r.targetPeriod),gz)})).filter(x=>x.s),hit=done.filter(x=>x.s.success).length,trip=done.filter(x=>x.s.groupSuccess).length;h+='<p>'+width+'：'+(game==='z3'?'范围含≥3正码 '+hit+'/'+done.length+'期；实际所列组至少一组全中 '+trip+'/'+done.length+'期':game==='lx'?'所列五连组至少一组全中 '+hit+'/'+done.length+'期':'范围含特码 '+hit+'/'+done.length+'期')+'；待结果／冲突隔离 '+(part.length-done.length)+'期。</p>';}}
 }
 h+='<details><summary>最近20期原组明细／该版本 '+raw.length+'份</summary>'+periods.slice(0,20).map(p=>'<article><b>第'+p+'期</b>'+records.filter(r=>r.targetPeriod===p).map(r=>{const s=grade(r,draws.map.get(+p),gz);return '<p>'+labels[r.game]+' '+LABEL[r.arm]+' · '+esc(r.pool.map(fmt).join('、')||'本批次无合法输出')+(r.groups?'；五连组 '+r.groups.map(g=>'【'+g.join('、')+'】').join(' '):'')+(s?.shorter?Object.entries(s.shorter).map(([size,groups])=>'；'+size+'连 '+groups.map(g=>'【'+g.pool.join('、')+'】'+(g.hits===+size?'准':'错')+' '+g.hits+'/'+size+'肖').join(' ')).join(''):'')+(r.triples?'；三数组 '+r.triples.map(g=>'【'+g.map(fmt).join('-')+'】').join(' '):'')+' · '+(s?(r.game==='z3'?(s.groupSuccess?'实际组准':'实际组错')+'，范围中'+s.hits+'正码':(s.success?'准':'错')+'，主范围中'+s.hits+'项'):r.empty?'未生成，不计成绩':draws.conflicts.has(+p)?'结果冲突，暂停核对':'待开奖')+' · 保存 '+esc(r.savedAt)+'</p>';}).join('')+'</article>').join('')+'</details></section>';return h;
}
function controls(game){return '<div class="applied137-controls">'+ARMS.map(a=>'<button data-applied137-mode="'+a+'" data-game="'+game+'" aria-pressed="'+(mode(game)===a)+'">'+LABEL[a]+'</button>').join(' ')+' <button data-applied137-mode="legacy" data-game="'+game+'" aria-pressed="'+(mode(game)==='legacy')+'">使用以前的评分</button></div>';}
function legacyScores(game){
 if(!['z3','lx'].includes(game))return '';
 const linked=game==='lx',rows=linked?scoreZod(true):scoreZheng(currentZ3Prefs());
 const available=rows.filter(row=>Number.isFinite(row.s)&&row.s>-500&&!row.hardExcluded);
 return '<section class="applied137-selected" data-legacy-score145><h4>'+(linked?'以前的连肖评分':'以前的正码评分')+
  ' · 当前主用</h4><p>按原有权重和当前筛选打分。下面是单项分数，最终成组仍要通过必含、排除和组合限制。</p>'+
  '<div class="applied137-pool">'+esc(available.slice(0,12).map(row=>(linked?row.z:fmt(row.n))+' '+row.s.toFixed(1)+'分').join('　')||'当前条件下没有可评分的候选')+'</div>'+
  '<p>主推荐和复制在下方对应栏。旧期原组可在「复盘」核对。</p></section>';
}
function currentHtml(game,ctx){const historical=backfill()||typeof winCurOff==='function'&&winCurOff()>0,selected=mode(game),outs=ARMS.map(a=>outputFor(game,ctx,a));for(const o of outs)recordGenerated(game,o,ctx);const p=packet(game,ctx),timing=safeTime(ctx);let h='<section class="card applied137"><h3>'+labels[game]+' · '+(historical?'历史重算对照':'已接入实际选号')+'</h3><p>依据第'+ctx.meta.sourcePeriod+'期 → 本期第'+ctx.meta.targetPeriod+'期。切换下列模式会改变主推荐、结构组合和实际复制内容；不改写你的候选、排除与必含设置。'+(historical?' 当前为事后重算，不是当时留存结果。':selected==='legacy'?' 当前主用以前的评分，三路研究方案保留作对照。':'')+'</p>'+controls(game)+(selected==='legacy'?legacyScores(game):'')+'<p><label>投注数据时点 <select data-applied137-clock>'+(game==='te'?fixedClocks:['latest',...fixedClocks]).map(s=>'<option value="'+s+'"'+(clock(game)===s?' selected':'')+'>'+(s==='latest'?'两站各自最新（截至21:15）':s)+'</option>').join('')+'</select></label> <button data-applied137-refresh>刷新本期两站</button></p>';
 if(!p.available)return h+'<p>'+esc(p.reason)+'</p></section>';
 h+='<p>'+p.src.metadata.map(m=>m.source+'站：'+(m.latestSlot?'榜单 '+m.latestSlot+'，映射 '+(m.mappedSlot||'缺同刻档案'):m.ready?'本期／上期同刻已齐':'缺少本期或上期同刻资料，该项中性')).join('；')+'。冷热遗漏与历史名次迁移现在已参与排序。</p>'+(p.src.entry?.error?'<p>'+esc(p.src.entry.error)+'</p>':'')+'<p>反向压力试验把热度、迁移重复及冷降位置反向排序，是可核对的研究假设，未证明是庄家真实心理，也不自动硬杀。</p>';
 if(p.src.comparison){
  const s=p.src.comparison,signal=root.BettingEvidence155.signals(s.stations,s.prior.draw,game,ctx.zod);
  const shared=signal.pools.mappedBoth;
  h+='<p><b>A/B '+(game==='lx'?'生肖':'号码')+'映射交集</b> '+(!shared?'待两站档案':shared.length?'【'+esc(shared.map(fmt).join('、'))+'】':'空集')+'。各站映射时点可不同。</p>';
  h+='<details><summary>前五与映射交集的实测依据</summary>'+root.BettingEvidence155.historyHtml(p.report,game)+'</details>';
 }
 if(Object.keys(p.calibration).length)h+='<details><summary>查看晚间更新命中及评分校正</summary><p>按彩种和来源分别回测。每个窗口用同一期前10码对比，21:00之后的榜单作为开奖复盘资料。热度分校正仅应用于选用21:00的「数据参考」与「反向压力试验」。</p>'+
  Object.entries(p.calibration).map(([source,report])=>root.BettingCalibration149.render(report,game,source+'站')).join('')+'</details>';
 for(const o of outs){const chosen=o.arm===selected;let body='<article'+(chosen?' class="applied137-selected"':'')+'><h4>'+LABEL[o.arm]+(chosen?' · 当前主用':' · 同条件对照')+'</h4><div class="applied137-pool">'+esc((o.pool||[]).map(fmt).join('、')||'当前条件无解')+'</div>';
 if(game==='z3'){
  body+='<p>实际'+o.pool.length+'码；'+o.triples.length+'组三中三：'+o.triples.map(g=>'【'+g.map(fmt).join('-')+'】').join(' ')+'</p>';
 }
 if(game==='lx')body+=Object.entries(o.linkedBySize||{}).reverse().map(([size,groups])=>
  '<p><b>'+size+'连肖</b> '+(groups.length?groups.map(g=>'【'+g.join('、')+'】').join(' '):'当前条件无解')+'</p>').join('');
 if(chosen&&['z3','lx'].includes(game)&&activeTab!=='plan'){
  const order=p.generated[o.arm],facts=new Map(o.facts?.map(f=>[f.value,f]));
  const allowed=game==='z3'?new Set(order.filter(n=>ctx.z3Allowed(n))):new Set(order.filter(z=>!ctx.blockedLx?.includes(z)));
  body+='<details open><summary>实际评分表 · '+(game==='lx'?'生肖':'正码号码')+'</summary>'+
   root.BettingEvidence155.table([game==='lx'?'生肖':'号码','总分','近30期／遗漏','A/B 名次','计分明细'],order.filter(v=>allowed.has(v)).map(v=>{
    const f=facts.get(v);return [fmt(v), (100*f['score'+o.arm]).toFixed(2),f.frequency+'次／'+f.omission+'期',
     f.marketRanks.map(r=>r??'缺').join('／'),scoreParts(game,o.arm,f).map(x=>x.label+' '+x.points.toFixed(2)).join(' · ')];
   }), '实际计分表')+'</details>';
 }
 if(o.reason)body+='<p>'+esc(o.reason)+'</p>';
 if(timing.ok&&o.pool.length&&typeof PracticalActions!=='undefined'){const actionContext={lot:ctx.lot,targetPeriod:ctx.meta.targetPeriod,sourcePeriod:ctx.meta.targetPeriod,originDrawPeriod:ctx.meta.sourcePeriod,sourceId:o.sourceFingerprint,slot:o.clock,kind:'model137',validUntil:timing.cut,sourceSettled:timing.settled};body+=PracticalActions.buttons(o.pool,game,LABEL[o.arm]+'实选', 'track',actionContext);if(game==='z3')body+=o.triples.map((g,i)=>'<div>第'+(i+1)+'组 '+PracticalActions.buttons(g,'z3',LABEL[o.arm]+'实选三数组'+(i+1),'track',actionContext)+'</div>').join('');if(game==='lx')body+=o.groups.slice(1).map((g,i)=>'<div>备选第'+(i+2)+'组 '+PracticalActions.buttons(g,'lx',LABEL[o.arm]+'实选五连组'+(i+2),'track',actionContext)+'</div>').join('');}
 body+='<details><summary>本路真实计分依据／冷热遗漏位次映射</summary><p>冷热位次映射：【'+(o.historyPools?.[0]||[]).map(fmt).join('、')+'】；遗漏位次映射：【'+(o.historyPools?.[1]||[]).map(fmt).join('、')+'】。映射只改变排序，不自动排除。</p><p>'+o.pool.map(n=>{const f=o.facts?.find(f=>f.value===n);return f?fmt(n)+'：近30期'+f.frequency+'次、遗漏'+f.omission+'期':fmt(n);}).join('；')+'</p><p>历史基线采用冷热与遗漏百分位；数据与反向以历史基线、位次迁移和榜单热度计分。参考分不是中奖概率。</p></details></article>';
 h+=chosen?body:'<details><summary>查看'+LABEL[o.arm]+'实际组</summary>'+body+'</details>';
 }
 h+='<p>'+(timing.ok?'当前打开选号页会保存三路原组。录入目标期开奖后，自动按这些原组核对，旧记录不修改。':'本期观察时间已结束、已见结果、处于历史回看，或彩种截止规则未验证；当前仅查看，不新存提前成绩。')+'</p></section>';return h;}
function renderPanel(){if(typeof activeTab==='undefined'||typeof UP==='undefined')return;const box=document.getElementById('tabContent');if(!box)return;document.getElementById('applied137-panel')?.remove();if(activeTab==='rev'){box.insertAdjacentHTML('afterbegin','<div id="applied137-panel">'+reviewHtml()+['10101149','10101139','10101137'].filter(v=>(UP.practice_forecasts||[]).some(r=>r.lot===CUR_LOT&&r.modelVersion===v)).map(v=>'<details><summary>查看旧版 '+v+' 实选三路复盘</summary>'+reviewHtml(v)+'</details>').join('')+'</div>');return;}if(!['te','tea','pa','zm3','lx','plan'].includes(activeTab))return;const ctx=ctxOr();if(!ctx)return;ensureData(ctx);const games=activeTab==='plan'?['z3','lx','te']:[currentGame()],html=games.map(g=>currentHtml(g,ctx)).join('');box.insertAdjacentHTML('afterbegin','<div id="applied137-panel">'+html+'</div>');const old=document.getElementById('practice-panel');if(old&&!old.parentElement.hasAttribute('data-old137')){const fold=document.createElement('details');fold.setAttribute('data-old137','');fold.innerHTML='<summary>旧版独立方案与历史记录（保留）</summary>';old.before(fold);fold.appendChild(old);}if(activeTab==='plan')return;for(const game of ['te','z3','lx'])for(const arm of ARMS)recordGenerated(game,outputFor(game,ctx,arm),ctx);}
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-applied137-mode]');if(b){if(backfill()||typeof winCurOff==='function'&&winCurOff()>0){showClickFeedback('历史回看不能改变当前选号模式');return;}const view=root.PracticalActions?.captureView?.(b);UP.applied137_modes={...(UP.applied137_modes||{}),[b.dataset.game]:b.dataset.applied137Mode};outputCache.clear();saveData({preferencesOnly:true});render();root.PracticalActions?.restoreView?.(view);return;}if(e.target.closest('[data-applied137-refresh]'))ensureData(null,true);});
 document.addEventListener('change',e=>{if(!e.target.matches('[data-applied137-clock]'))return;UP.applied137_clock=e.target.value;sourceRevision++;outputCache.clear();saveData();render();});
 const install=()=>{const style=document.createElement('style');style.textContent='.applied137{color:#17324b!important;background:#fff!important;font-size:14px;line-height:1.65}.applied137 h3,.applied137 h4{color:#133c60;margin:8px 0}.applied137 p{margin:7px 0}.applied137 button{padding:7px 10px;margin:3px;border:1px solid #53708d;color:#17324b;background:#edf4fa;font-size:13px;border-radius:5px}.applied137 button[aria-pressed=true]{background:#174d73;color:#fff}.applied137-pool{font-size:20px;color:#162f45;font-weight:600;overflow-wrap:anywhere}.applied137 article{padding:8px 0;border-top:1px solid #d7e2ed}.applied137-selected{border-left:4px solid #1f678d;padding-left:10px!important}.applied137 summary{color:#174465;font-size:14px;padding:6px 0}.applied137-controls{display:flex;gap:3px;flex-wrap:wrap}';document.head.appendChild(style);const base=root.render;root.render=function(){const r=base.apply(this,arguments);try{renderPanel();}catch(e){console.error('[applied137]',e);}return r;};root.render();setInterval(()=>{if(!document.hidden&&['te','tea','pa','zm3','lx','plan'].includes(activeTab))ensureData();},120000);};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
}
root.AppliedResearch137={active,mode,signature,reorder,rankNumbers:numbers,normal,linked,special,recordGenerated,ensureData,packet,sources,latestRecords,drawMap,grade,safeTime,reviewHtml};if(typeof module!=='undefined')module.exports=root.AppliedResearch137;
})(typeof window==='undefined'?globalThis:window);
