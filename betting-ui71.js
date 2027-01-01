(function(){'use strict';
const SOURCE='https://img.www9tk.com/49/index.html',BASE=location.hostname==='127.0.0.1'||location.hostname==='localhost'?'betting-data/':'https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/betting-data/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),pct=v=>v===null||v===undefined?'—':(100*v).toFixed(1)+'%',fmt=n=>String(n).padStart(2,'0'),date=s=>s?new Date(s).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'尚无成功记录';
let manifest=null,error='',busy=false;const summaries=new Map(),details=new Map();let detailBusy=false,detailIssue='',snapshotIndex=-1,lastFetch=0;const observedPrevious=new Map();let detailError='',activeArchiveLot='';
const historyOpen156=new Set();
const archiveDate156=new Map();
function archiveDayPicker156(lot,issue,raw,drawDay){
 if(lot!=='gc'||!raw||!window.BettingTimeline134)return {html:'',value:null};
 const dates=BettingTimeline134.captureDays156(raw),key=lot+'|'+sourceFor(lot)+'|'+issue;
 const saved=archiveDate156.get(key),value=dates.includes(saved)?saved:drawDay&&dates.includes(drawDay)?drawDay:dates[0];
 const html=dates.length?'<p><label>港彩榜单采集日 <select data-bet-archive-day="'+esc(key)+'">'+dates.map(day=>'<option value="'+esc(day)+'"'+(day===value?' selected':'')+'>'+esc(day)+'</option>').join('')+'</select></label> · 目标期号 '+esc(issue)+(drawDay&&value!==drawDay?' · 非开奖日同一期留档，独立查看（不混入开奖当天准点统计）':'')+'</p>':'';
 return {html,value};
}
const issueOf=period=>DrawCalendar160.issue(period), keyOf=issue=>DrawCalendar160.recordKey(issue);
const sourceFor=(lot=CUR_LOT)=>lot==='la'?'B':UP.te_betting_source103||'A',lotName=lot=>LOTTERIES[lot]?.name||lot;
const liveKey155=(lot,source=sourceFor(lot))=>lot+'|'+source;
const liveReader=BettingLive85.create({fetch:window.fetch.bind(window)}),liveResults=new Map(),liveErrors=new Map(),liveBusy=new Set(),liveCooldown101=new Map();
const MANUAL_HEAT_KEY='betting-live-display-187';
let manualHeat=[];try{const rows=JSON.parse(localStorage.getItem(MANUAL_HEAT_KEY)||'[]');if(Array.isArray(rows))manualHeat=rows;}catch{}
function saveManualHeat(result){const next=BettingLive85.manualAppend(manualHeat,result);if(next===manualHeat)return false;localStorage.setItem(MANUAL_HEAT_KEY,JSON.stringify(next));manualHeat=next;return true;}
function manualHeatPanel(lot,source,issue){
 const rows=manualHeat.filter(r=>r.lot===lot&&r.source===source&&Number(r.issue)===Number(issue)).sort((a,b)=>Date.parse(a.capturedAt)-Date.parse(b.capturedAt));if(!rows.length)return '';
 const raw=details.get(lot+'|'+issue),summary=summaries.get(lot),rawSource=raw?.sourceId||'A',official=raw&&rawSource===source&&raw.lot===lot&&Number(raw.issue)===Number(issue)?[...raw.snapshots,...(raw.observations||[]).flatMap(o=>{const s=raw.snapshots.find(s=>s.id===o.snapshotId);return s?[{...s,collectedAt:o.collectedAt}]:[];})]:[];
 if((summary?.sourceId||'A')===source&&summary?.lot===lot&&Number(summary.latest?.issue)===Number(issue)&&summary.latest?.snapshot)official.push(summary.latest.snapshot);
 const groups=new Map();for(const r of rows){const day=BettingSlots82.chinaDay(Date.parse(r.capturedAt)),key=day+' '+(r.group||'非晚间时段');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 return '<section class="card" id="manual-heat187"><b>手动实采留档（本设备） · '+esc(source)+'站 '+esc(issue)+'期</b><p>时段归组仅用于展示；真实时间不变，不冒充固定时点，不参与准点统计。相同榜单的独立读取也保留。</p>'+[...groups].map(([group,records])=>'<details open><summary>'+esc(group)+' · '+records.length+'份手动实采</summary>'+records.map(r=>{const day=BettingSlots82.chinaDay(Date.parse(r.capturedAt)),before=BettingLive85.earlierSnapshot([...official,...rows.map(x=>x.snapshot)].filter(s=>Number.isFinite(Date.parse(s.collectedAt))&&BettingSlots82.chinaDay(Date.parse(s.collectedAt))===day),r.snapshot),d=BettingLive85.comparison(before,r.snapshot);return '<details><summary>实际 '+date(r.capturedAt)+' · '+(d?.number&&d?.zodiac?(!d.number.ranks&&!d.zodiac.ranks&&!d.number.amounts&&!d.zodiac.amounts?'成功留档 · 与前次相同':'成功留档 · 榜单有变化'):'成功留档 · 暂无前次有效快照')+'</summary><p>对比 '+(before?date(before.collectedAt):'无')+' · 原站 '+esc(r.snapshot.websiteUpdatedAt||'未标时')+'</p><p>'+r.snapshot.numbers.map((x,i)=>{const a=before?.numbers.findIndex(v=>v.n===x.n),move=a==null||a<0?null:a-i;return '<span style="display:inline-block;margin:2px 6px">'+(i+1)+' '+fmt(x.n)+' '+(move===null?'—':move===0?'持平':move>0?'↑'+move:'↓'+(-move))+'</span>';}).join('')+'</p></details>';}).join('')+'</details>').join('')+'</section>';
}
async function loadLive(){const lot=CUR_LOT,source=sourceFor(lot),key=liveKey155(lot,source);if(!['xa','gc'].includes(lot)||liveBusy.has(key)||Date.now()<(liveCooldown101.get(key)||0))return;liveBusy.add(key);liveErrors.delete(key);if(activeTab==='betting')render();try{const result=await liveReader.read(lot,source),old=liveResults.get(key);if(old&&result.issue<old.issue)throw Error('原站期号倒退，保留上次即时结果');if(old&&result.issue===old.issue&&result.snapshot.websiteUpdatedAt<old.snapshot.websiteUpdatedAt)throw Error('原站返回较旧榜单，保留上次即时结果');if(lot!==CUR_LOT||source!==sourceFor())return;const archived=summaries.get(lot)?.latest;
const archiveSnapshot=archived?.issue===result.issue&&(summaries.get(lot)?.sourceId||'A')===source?archived.snapshot:null;
const reference=BettingLive85.earlierSnapshot([archiveSnapshot,old?.issue===result.issue?old.snapshot:null,...manualHeat.filter(r=>r.lot===lot&&r.source===source&&r.issue===result.issue).map(r=>r.snapshot)].filter(s=>Number.isFinite(Date.parse(s?.collectedAt))&&BettingSlots82.chinaDay(Date.parse(s.collectedAt))===BettingSlots82.chinaDay(Date.parse(result.collectedAt))),result.snapshot);
let manualSaved=false,manualError='';try{manualSaved=saveManualHeat(result);}catch(e){manualError='本设备存档失败：'+e.message;}liveResults.set(key,{...result,manualSaved,manualError,comparison:BettingLive85.comparison(reference,result.snapshot)});if(CUR_LOT===lot){UP.forum_betting_latest98={lot,issue:result.issue,period:result.period,collectedAt:result.collectedAt,websiteUpdatedAt:result.snapshot.websiteUpdatedAt,resultSeenAtCollection:result.snapshot.resultSeenAtCollection,sourceId:source,lowNumbers:result.snapshot.numbers.slice(-5).map(x=>x.n)};saveData();}}catch(e){if(/429/.test(e.message))liveCooldown101.set(key,Number(e.retryAt)||Date.now()+600000);liveErrors.set(key,e.message||'未取得原站资料');}finally{liveBusy.delete(key);if(source==='B'&&lot===CUR_LOT&&source===sourceFor())load(true);if(activeTab==='betting'&&CUR_LOT===lot)render();}}
function livePanel85(lot){const key=liveKey155(lot),r=liveResults.get(key),err=liveErrors.get(key);let h='<section id="bet-live85" class="card" style="border:1px solid #169b7b;padding:9px;font-size:12px"><h4>即时大数据 · 手动获取</h4><p>点击“立即获取最新”优先经独立服务器读取原站，失败时再尝试浏览器直连。A站手动仅查看；B站手动留作独立参考，不冒充19:00—21:35准点记录；重新获取可核对原站更新时间，榜单未变化也如实显示。</p>';if(err)h+='<p role="alert" style="color:#b33434">即时获取失败：'+esc(err)+(r?'。以下保留上次成功结果，并非本次更新。':'')+'</p>';if(liveBusy.has(key))h+='<p role="status">正在连接原站，请稍候…</p>';if(r){if((r.sourceId||'A')!==sourceFor(lot))return h+'<p>来源已切换，请读取当前来源。</p></section>';const old=summaries.get(lot)?.latest;const previous=old?.issue===r.issue?old.snapshot:null;const settled=r.snapshot.resultSeenAtCollection||!!(old?.issue===r.issue&&old.result);h+='<b>原站第'+r.period+'期 · ' +lotName(lot)+'</b><p>实际读取 '+date(r.collectedAt)+'<br>原站榜单标时 '+esc(r.snapshot.websiteUpdatedAt)+' · '+(r.persisted?'B站已保存为独立参考快照，非准点采集':'本次未保存历史')+'</p><p role="status">'+esc(BettingLive85.readStatus(r))+(r.manualSaved?' · 已独立留档':r.manualError?' · '+esc(r.manualError):'')+'</p>';if(r.snapshot.partial159)h+='<p>源站返回 '+r.snapshot.numbers.length+'/49 个号码、'+r.snapshot.zodiacs.length+'/12 个生肖。</p>';if(BettingSlots82.initialBoard159(r.snapshot))h+='<p>下一期初始化榜 · 号码及生肖金额为零。</p>';if(settled)h+='<p>原站已标记结果，仅供核对。</p>';if(r.issue!==issueOf(NEXT))h+='<p style="color:#a25c00">系统预测第'+periodLabel160(NEXT)+'期，与原站期号不同；只供复制核对。</p>';h+=ranks(r.snapshot,r.issue,settled,previous).replace(/id="(bet[^"]+)"/g,'id="live85-$1"');if(window.MoneyAudit169)h+=MoneyAudit169.panel({snapshot:r.snapshot,source:sourceFor(lot),lot:null,issue:r.issue,day:BettingSlots82.day(r.snapshot.websiteUpdatedAt)||expected139(keyOf(r.issue))});}else if(!liveBusy.has(key))h+='<p>尚未手动获取。下方晚间已采资料继续保留。</p>';return h+'</section>'+manualHeatPanel(lot,sourceFor(lot),r?.issue||issueOf(NEXT));}
const reader=BettingReader78.create({fetch:window.fetch.bind(window),storage:window.localStorage,local:location.hostname==='127.0.0.1'||location.hostname==='localhost',source:()=>sourceFor()});async function read(path){return reader.read(path);}
async function load(force=false){if(busy||!['xa','gc'].includes(CUR_LOT))return;const lot=CUR_LOT,source=sourceFor();busy=true;error='';try{if(lot==='gc')await readHongKongCalendar139();const [manifestResult,summaryResult]=await Promise.allSettled([read('index.json',force),read(lot+'/summary.json',force)]);if(lot!==CUR_LOT||source!==sourceFor())return;const m=manifestResult.status==='fulfilled'?manifestResult.value:null;if(m?.schemaVersion===1&&m.lots)manifest=m;if(summaryResult.status!=='fulfilled')throw summaryResult.reason;const data=summaryResult.value;if(data.schemaVersion!==1||data.lot!==lot||!Array.isArray(data.periods))throw Error('资料彩种或格式不符');if(lot!==CUR_LOT||source!==sourceFor())return;const old=summaries.get(lot)?.latest;if(old&&data.latest&&old.issue===data.latest.issue&&old.snapshot.id!==data.latest.snapshot.id)observedPrevious.set(lot,{issue:old.issue,snapshot:old.snapshot});else if(old?.issue!==data.latest?.issue)observedPrevious.delete(lot);summaries.set(lot,data);if(manifest?.lots?.[lot]){manifest.lots[lot]={...manifest.lots[lot],lastSuccessAt:data.updatedAt,latestWebsiteUpdatedAt:data.latest?.snapshot?.websiteUpdatedAt};}// Refresh preserves the explicitly selected issue and snapshot; only the auto-display control resets them.
if(data.latest&&details.get(lot+'|'+data.latest.issue)?.snapshots?.at(-1)?.id!==data.latest.snapshot.id||data.latest&&details.get(lot+'|'+data.latest.issue)?.observations?.length!==data.latest.observations?.length||data.latest?.researchStamp&&details.get(lot+'|'+data.latest.issue)?.research?.stamp!==data.latest.researchStamp){try{const f=await read(lot+'/'+data.latest.issue+'.json');if(f.lot!==lot||f.issue!==data.latest.issue||!Array.isArray(f.snapshots))throw Error('历次快照彩种或期号不符');details.set(lot+'|'+data.latest.issue,f);detailError='';}catch(e){details.delete(lot+'|'+data.latest.issue);detailError='历次变化未取得：'+e.message;}}lastFetch=Date.now();}catch(e){error=e.message||'无法读取云端资料';}finally{busy=false;lastFetch=Date.now();if(activeTab==='betting'){if(CUR_LOT!==lot)error='';render();window.BettingPaired141?.refresh(document.getElementById('bet-paired141'));}}}
async function loadSelected94(lot,issue){if(detailBusy)return;detailBusy=true;try{const f=await read(lot+'/'+issue+'.json');if(f.lot!==lot||Number(f.issue)!==Number(issue)||!Array.isArray(f.snapshots))throw Error('归档彩种／期号不符');details.set(lot+'|'+issue,f);detailError='';}catch(e){detailError='第'+(Number(issue)%1000)+'期归档未取得：'+e.message;}finally{detailBusy=false;if(activeTab==='betting'&&CUR_LOT===lot)render();}}
function periodPager94(data,selected){const all=data.periods.slice().sort((a,b)=>b.issue-a.issue),i=all.findIndex(x=>x.issue===selected.period?.issue);return '<section class="card" id="bet-period94"><b>按期翻页 · 20:30／21:00留存</b><p><button data-bet-period94="'+(all[i+1]?.issue||'')+'" '+(!all[i+1]?'disabled':'')+'>◀ 上一期</button> <select data-bet-issue94 aria-label="查看归档期号">'+all.map(p=>'<option value="'+p.issue+'" '+(p.issue===selected.period?.issue?'selected':'')+'>第'+p.period+'期'+(p.result?'（已有开奖）':'（待核对）')+'</option>').join('')+'</select> <button data-bet-period94="'+(all[i-1]?.issue||'')+'" '+(!all[i-1]?'disabled':'')+'>查看下一期 ▶</button> <button data-bet-auto94>恢复自动显示</button></p><p>'+(selected.held?'本期开奖后留在当期，次日12:00后有下期归档时再自动切换。':selected.pinned?'当前为手动选定期数，刷新不会跳期。':'自动显示当前归档期数。')+'</p></section>';}
function manualDay139(period){
 const rows=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR;
 const row=rows.find(d=>Number(d.p)===Number(period));
 return row?.date||row?.d;
}
function drawDayStatus139(data,latest){
 const row=data.periods.find(p=>Number(p.issue)===issueOf(NEXT)),official=CUR_LOT==='gc'?BettingSlots82.confirmedHongKongDay(NEXT):null,
  settled=BettingSlots82.day(row?.result?.date||manualDay139(NEXT)),expected=settled||expected139(NEXT);
 const clocks=BettingSlots82.analysisSlots.filter(slot=>{
  const s=row?.timeSlots?.[slot];
  const delay=Date.parse(s?.collectedAt)-Date.parse(s?.scheduledAt);
  return BettingAnalysis71.validRanks(s)&&delay>=0&&delay<=60000&&!s.resultSeenAtCollection&&s.scheduledAt?.slice(11,16)===slot&&BettingSlots82.observedOn(s,expected);
 });
 let display='<p><b>第'+periodLabel160(NEXT)+'期 · '+(settled?'开奖日 ':official?'马会开奖日 ':CUR_LOT==='gc'?(expected?'暂定日期 ':'开奖日待定 '):'预计开奖日 ')+esc(expected||'')+'</b> · '+(clocks.length?'当天有效分析时点 '+clocks.join('、'):'当天暂无19:00—21:00有效榜单')+'。</p>';
 if(latest&&expected){
  const oldDays=[...new Set((row?.observations||[]).map(s=>BettingSlots82.day(s?.scheduledAt)).filter(day=>day&&day!==expected))];
  if(oldDays.length)display+='<p style="color:#805900">同一期还留有 '+oldDays.sort().join('、')+' 的榜单，可在档案区回看。</p>';
 }
 return display;
}
function snapshotContext138(s,issue,resultKnown){
 const period=keyOf(issue),day=expected139(period),cut=day?Date.parse(day+'T21:30:00+08:00'):null;
 const slot=s?.scheduledAt?.slice(11,16)||(s?.collectedAt&&Number.isFinite(Date.parse(s.collectedAt))?new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16):null);
 const valid=BettingSlots82.observedOn(s,day)&&(!s.scheduledAt||BettingSlots82.day(s.scheduledAt)===day);
 return {lot:CUR_LOT,targetPeriod:NEXT,sourcePeriod:period,sourceId:sourceFor(),slot,referenceMode:'current',sourceSettled:!!resultKnown,observer:!!s?.resultSeenAtCollection||!!slot&&slot>'21:00',validUntil:cut,blockedReason:!valid||s?.resultSeenAtCollection!==false||s?.historicalRead||s?.reviewOnly||s?.timestampPrecision==='posthoc'?'未确认本期真实开奖前榜单，仅供核对':''};
}
function buttons(pool,label,issue,resultKnown,snapshot,kind='number',compact=false){
 if(!pool.length)return '';
 const current=Number(issue)===issueOf(NEXT)&&!resultKnown&&(typeof winCurOff!=='function'||winCurOff()===0);
 const copy='<button '+(kind==='number'?'data-bet-copy':'data-bet-copy-z')+'="'+pool.join(',')+'">📋</button>';
 const c=snapshotContext138(snapshot,issue,resultKnown);
 if(!current)c.blockedReason=resultKnown?'源站已有结果，仅核对':'非当前预测期，仅核对';
 const controls=PracticalActions.routeButtons?.(pool,kind,'投注大数据·'+label+'·第'+keyOf(issue)+'期',c,{compact})||'';
 return copy+controls;
}
function changes79(s,previous){const d=BettingChanges79.compare(previous,s);if(!d)return '<p style="font-size:11px">本期尚不足两份晚间时点，不能推断晚间变化；旧资料只作最终对照。</p>';const moved=d.zodiacs.filter(x=>x.move).sort((a,b)=>Math.abs(b.move)-Math.abs(a.move));return '<div id="bet79-changes" style="padding:7px;background:#edf7f4"><b>本期生肖投注变化 · '+esc(d.from)+' → '+esc(d.to)+'</b><p>'+(!moved.length?'12肖名次未变；金额和占比仍可变化。':moved.map(x=>esc(x.value)+' 第'+x.from+'→'+x.to+'名（'+(x.move>0?'升':'降')+Math.abs(x.move)+'位）').join('；'))+'</p><details><summary>逐肖看金额和占比变化</summary>'+d.zodiacs.map(x=>'<p>'+esc(x.value)+'：第'+x.from+'→'+x.to+'名；金额'+(x.money>=0?'+':'')+x.money.toLocaleString('zh-CN')+'元；占比'+(x.share>=0?'+':'')+(x.share*100).toFixed(2)+'个百分点</p>').join('')+'</details><small>号码榜有'+d.numbers.filter(x=>x.move).length+'/49码名次变化；生肖榜有'+moved.length+'/12肖名次变化。只比较本期已采快照，不说明下期必开或必不出。</small></div>';}
function updateTimeline146(raw,archiveDay=null){
 if(!raw||!Array.isArray(raw.snapshots))return '';
 const stamp=s=>Date.parse(s?.collectedAt),local=s=>Number.isFinite(stamp(s))?new Date(stamp(s)+28800000).toISOString():'';
 const observations=Array.isArray(raw.observations)?raw.observations:[];
 const day=archiveDay||BettingSlots82.day(raw.result?.date)||observations.map(o=>BettingSlots82.day(o.scheduledAt)).filter(Boolean).sort().at(-1)||
  raw.snapshots.map(local).filter(Boolean).sort().at(-1)?.slice(0,10);
 // Repeated content can share a snapshotId across different dates. The observation
 // supplies actual collection time and draw-state; no historical board is re-dated.
 const real=raw.snapshots.filter(s=>!s.historicalRead&&s.timestampPrecision!=='posthoc'&&!!local(s));
 const byId=new Map(real.map(s=>[s.id,s])),captures=new Map(real.map(s=>[s.id+'|'+s.collectedAt,s]));
 for(const o of observations){
  const s=byId.get(o.snapshotId),time=local(o);
  if(!s||!time||Date.parse(o.collectedAt)>Date.now()||o.scheduledAt?.slice(0,10)!==time.slice(0,10))continue;
  captures.set(s.id+'|'+o.collectedAt,{...s,collectedAt:o.collectedAt,scheduledAt:o.scheduledAt,phase:o.phase,resultSeenAtCollection:typeof o.resultSeen==='boolean'?o.resultSeen:undefined});
 }
 const allCaptures=[...captures.values()],ordered=allCaptures.filter(s=>local(s).slice(0,10)===day).sort((a,b)=>stamp(a)-stamp(b));
 const fixed=observations.find(o=>o.scheduledAt?.slice(0,16)===day+'T21:00');
 const baseline=ordered.find(s=>s.id===fixed?.snapshotId&&s.collectedAt===fixed?.collectedAt);
 const draw=BettingSlots82.day(raw.result?.date)===day&&raw.result?.n?.length===6?raw.result:null;
 const ranks=(s,field,prop)=>Array.isArray(s?.[field])&&s[field].length?s[field].map(v=>v?.[prop]??v).join(','):null;
 const boards=[['numbers','n','号码'],['zodiacs','z','生肖'],['flatZodiacs','z','独立平特']];
 const compare=(old,s)=>{
  if(!old)return [];
  return boards.flatMap(([field,prop,label])=>{
   const a=ranks(old,field,prop),b=ranks(s,field,prop);
   return a&&b&&a!==b?[label]:[];
  });
 };
 const amounts=(s,field,prop)=>Array.isArray(s?.[field])&&s[field].length&&s[field].every(v=>v?.[prop]!==undefined&&Number.isFinite(v.money))?
  new Map(s[field].map(v=>[v[prop],v.money])):null;
 const changedAmounts=(old,s)=>boards.flatMap(([field,prop,label])=>{
  const a=amounts(old,field,prop),b=amounts(s,field,prop);
  return a&&b&&a.size===b.size&&[...a].some(([key,value])=>b.has(key)&&b.get(key)!==value)?[label]:[];
 });
 let previous=null,firstRanks=null,firstAmounts=null,firstUpdate=null,earlySamples=0;
 const rows=[];
 for(const snap of ordered){
  const time=local(snap).slice(11,19),early=time>='21:01:00'&&time<'21:16:00',observing=time<'21:30:00';
  const main=snap.websiteUpdatedAt,flat=snap.flatWebsiteUpdatedAt;
  const rankChanges=compare(previous,snap),moneyChanges=changedAmounts(previous,snap);
  const clockChanged=!!previous&&[main&&previous.websiteUpdatedAt&&main!==previous.websiteUpdatedAt,
   flat&&previous.flatWebsiteUpdatedAt&&flat!==previous.flatWebsiteUpdatedAt].some(Boolean);
  if(baseline&&observing&&early&&!snap.resultSeenAtCollection&&(rankChanges.length||moneyChanges.length||clockChanged)){
   earlySamples++;
   if(!firstRanks&&rankChanges.length)firstRanks=time;
   if(!firstAmounts&&moneyChanges.length)firstAmounts=time;
   if(!firstUpdate&&clockChanged)firstUpdate=time;
  }
  const fixedRow=observations.find(o=>o.snapshotId===snap.id&&o.collectedAt===snap.collectedAt&&
   BettingSlots82.slots.includes(o.scheduledAt?.slice(11,16)));
  const changes=[rankChanges.length?rankChanges.join('、')+'排名有变':'',moneyChanges.length?moneyChanges.join('、')+'金额有变':'',
   clockChanged?'源站标时有更新':''].filter(Boolean);
  if(!previous||snap===baseline||changes.length||fixedRow||snap.change150?.kind==='change'||snap.resultSeenAtCollection&&!previous.resultSeenAtCollection){
   const note=snap===baseline?'21:00 对照基线':!previous?'本窗首份留档':changes.join('，')||
    (snap.captureKind==='change'?'榜单探测留档':'固定时点留档');
   const top=draw&&snap.numbers?.slice(0,10).map(n=>n?.n??n);
   const hits=top&&draw.n.filter(n=>top.includes(n));
   const match=top?.length===10?'<br>前10码核对 · 正码 '+hits.length+'/6'+
    (hits.length?'（'+CandidateDisplay.pool(hits)+'）':'')+' · 特码 '+(top.includes(draw.t)?'中':'未中'):'';
   rows.push('<p><b>'+esc(time)+'</b> 实采 · '+esc(note)+(snap.resultSeenAtCollection?' · 已见开奖结果':'')+
    '<br>源站主榜 '+esc(main||'未标时')+(flat?' ｜ 平特 '+esc(flat):'')+match+'</p>');
  }
  previous=snap;
 }
 const early=firstRanks?'21:15 前首次观察到排名变化 '+firstRanks:
  !baseline?'缺 21:00 基线，无法判断 21:15 前相对基线的变化':
  !earlySamples?'21:01—21:15 没有已留存的可核对样本':'已有留档里，截至 21:15 未观察到排名变化';
 const otherDays=archiveDay?[]:[...new Set(allCaptures.map(local).filter(Boolean).map(t=>t.slice(0,10)))].filter(d=>d!==day).sort().reverse();
 return '<details '+(archiveDay?'':'id="bet-updates146" class="card" open ')+'><summary>'+esc(day||'')+' · 全天已采榜单变化</summary>'+
  '<p><b>'+esc(early)+'</b>'+(firstAmounts?' ｜ 首次观察到金额变化 '+esc(firstAmounts):'')+
  (firstUpdate?' ｜ 首次观察到源站标时更新 '+esc(firstUpdate):'')+
  '。源站标时和实际采到的时刻分列。21:35 留作开奖核对。</p>'+
  (rows.join('')||'<p>本期还没有该时间段的有效留档。</p>')+
  (otherDays.length?'<p>同一期其他采集日期</p>'+otherDays.map(d=>updateTimeline146(raw,d)).join(''):'')+'</details>';
}

function calibrationPanel149(data){
 const api=window.BettingCalibration149;
 if(!api||!data?.periods?.some(p=>p.changeWindows))return '';
 const draws=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR;
 const cutoff=winCurOff()?NEXT:Math.max(NEXT,keyOf(data.latest?.issue)||0)+1;
 return '<details class="card"><summary>变化时点命中回测 · '+sourceFor()+'站</summary><p>21:00与每个更新窗口按同一期、同一天、同样的前10个排名号码成对核对。正码只计6个号码，特码单独计。21:35用于开奖核对。</p>'+
  api.render(api.analyze(data.periods,'z3',cutoff,draws),'z3','正码')+
  api.render(api.analyze(data.periods,'te',cutoff,draws),'te','特码')+'</details>';
}
function eveningFile80(raw){if(!raw?.observations?.length)return null;const snapshots=raw.observations.slice().sort((a,b)=>a.scheduledAt.localeCompare(b.scheduledAt)).map(o=>{const snap=raw.snapshots.find(s=>s.id===o.snapshotId);return snap?{...snap,collectedAt:o.collectedAt,scheduledAt:o.scheduledAt,phase:o.phase,resultSeenAtCollection:typeof o.resultSeen==='boolean'?o.resultSeen:undefined}:null;}).filter(Boolean);return snapshots.length?{...raw,snapshots}:null;}
function eveningPanel80(latest){const obs=(latest.observations||[]).slice().sort((a,b)=>String(a.scheduledAt).localeCompare(String(b.scheduledAt)));let h='<div class="card" id="evening80"><b>晚间采集 · 固定时点与实际更新留档</b><p>固定时点和榜单变化分别留档。重复榜单不生成新版组合，超出准点窗口的读取得按实采时间核对。</p>';if(manifest?.eveningSchedule)h+='<p>云任务记录 '+esc(manifest.eveningSchedule.date)+'：'+manifest.eveningSchedule.slots.map(x=>esc(x.scheduledAt.slice(11,16))+' '+({success:'已运行（分彩结果见日志）',failed:'失败',missed:'错过，未补造'}[x.state]||esc(x.state))).join('；')+'</p>';if(!obs.length)return h+'<p>本期尚无成功读取的晚间时点；无法判断是网站未更新还是读取失败。旧资料只标作上次参考，不补造缺失时点。</p></div>';return h+obs.map((o,i)=>'<p>计划 '+esc(o.scheduledAt)+' · 实际 '+date(o.collectedAt)+' · '+(o.phase==='change'?'发现内容更新，按实际时间留存':o.phase==='final'?'最终对照':o.scheduledAt.slice(11,16)>='21:30'?'封盘后观察，不计早期判断':o.resultSeen?'采集时已有结果，退出预测统计':'晚间观察')+(i&&o.snapshotId===obs[i-1].snapshotId?' · 已采集，与上次同一榜单（未变化）':'')+'</p>').join('')+'</div>';}
function slotStats82(periods,manual,cached){
 const latest=summaries.get(CUR_LOT)?.latest,raw=latest&&details.get(CUR_LOT+'|'+latest.issue);
 const rows=periods.map(r=>r.issue===latest?.issue&&!r.timeSlots?{...r,timeSlots:BettingSlots82.extract(raw)}:r);
 const reports=cached||BettingSlots82.reports(rows,manual,gz,BettingAnalysis71);
 const allAt=BettingSlots82.commonIssues(reports.map(x=>x.report.items));
 const summary=(x,matched)=>{
  const report=matched?BettingAnalysis71.analyze(x.report.items.filter(r=>allAt.has(Number(r.issue))).map(r=>({
   issue:r.issue,period:r.period,result:r.draw,last:r.snapshot
  })),[],gz):x.report;
  const n=report.summaries.find(s=>s.id==='nh5'),z=report.summaries.find(s=>s.id==='zh1');
  const linked=BettingZodiac74.analyze(report,gz).linked,stat=s=>s.n?s.h+'/'+s.n+' · '+pct(s.rate):'—';
  return '<tr><th scope="row">'+x.slot+'</th><td>'+report.items.length+'</td><td>'+x.report.items.length+'</td><td>'+
   stat(n)+'</td><td>'+(n.meanNormal===null?'—':n.meanNormal.toFixed(2))+'</td><td>'+stat(z)+'</td>'+
   ['hot3','hot5'].map(id=>'<td>'+stat(linked.find(g=>g.id===id))+'</td>').join('')+'</tr>';
 };
 const table=matched=>'<div style="overflow:auto"><table style="width:100%;min-width:680px;font-size:12px"><thead><tr><th>时点</th>'+
  '<th>计入期数</th><th>该时点可核对</th><th>热前5码中特</th><th>热前5码平均中正码</th><th>热第1肖中特</th>'+
  '<th>热前3肖全中</th><th>热前5肖全中</th></tr></thead><tbody>'+reports.map(x=>summary(x,matched)).join('')+'</tbody></table></div>';
 return '<section id="slot-stats82" class="card"><h3>历史榜单 · 同批期数比较</h3><p>当前站五个分析时点共有 '+allAt.size+
  ' 期都在开奖当天准点采集、榜单合格且已开奖。表里的比较使用同一批期。生肖规则另要求当期生肖表有效。21:30和21:35只作最终核对。</p>'+
  table(true)+(allAt.size?'<p>共同期号 '+[...allAt].map(issue=>issue%1000).join('、')+'</p>':'')+
  '<details id="independent-slots144"><summary>查看各时点独立统计和缺档</summary>'+table(false)+
  '<p>'+reports.map(x=>x.slot+' 无有效同刻资料 '+x.missing+' 期，待开奖 '+x.report.pending.length+' 期').join('。')+
  '。热门前5码随机中特基准约10.2%，平均中正码约0.61个。生肖基准取实际对应码宽。</p></details></section>';
}
function focusPanel88(bundle,period){let h='<section id="bet-focus88" class="card" style="font-size:12px"><h3>重点时点 · 20:30、21:00（20:00作参考）</h3><p>按每期开奖当天相同时刻独立核对。21:35仅作最终参考；没有实际采到的早期数据记缺失，不能用末次榜单倒填。</p>';for(const key of ['20:30','21:00','20:00']){const r=bundle.reports.find(x=>x.slot===key),n=r.report.summaries.find(x=>x.id==='nh5'),z=r.report.summaries.find(x=>x.id==='zh1'),lx=BettingZodiac74.analyze(r.report,gz).linked.find(x=>x.id==='hot5'),id={'20:00':'slot2000','20:30':'slot2030','21:00':'slot2100','21:35':'slot2135'}[key];h+='<div style="padding:7px;margin:5px 0;border:1px solid #d7e3e6;border-radius:6px"><b>'+key+(key==='21:35'?' 最终核对':' 开奖前参考')+'</b> <button data-bet-quick88="'+id+'">查看该时点全部统计</button><p>有效同刻资料 '+r.captured+'期 · 已核对 '+r.report.items.length+'期 · 待开奖 '+r.report.pending.length+'期 · 无有效资料 '+r.missing+'期</p><p>热门前5码中特 '+n.h+'/'+n.n+'（'+pct(n.rate)+'）；平均中正码 '+(n.meanNormal===null?'—':n.meanNormal.toFixed(2))+'个<br>热门第1肖中特 '+z.h+'/'+z.n+'（'+pct(z.rate)+'）；热前5肖五连全中 '+lx.h+'/'+lx.n+'（'+pct(lx.rate)+'）</p></div>';}const d=BettingFocus88.comparison(period,'20:30','21:00');h+='<p id="bet-focus88-change">本期20:30→21:00：'+(!d.available?'尚缺某个有效时点，暂不能比较。':d.sameSnapshot?'两次采集引用同一份原站榜单；时点分别保留，不虚构变化。':d.sameRanks?'号码和生肖排名相同，金额或原站更新时间可能变化。':'号码或生肖排名已有变化，两个时点各按当时榜单核对。')+'</p>';if(d.available)h+='<small>原站更新时间：'+esc(d.fromUpdatedAt)+' → '+esc(d.toUpdatedAt)+'。原站可能每小时更新；只要20:30成功读取，即使仍是20:00榜单，也算20:30已采且未变化。没有成功读取记录则只能标未知，不能推定网站没更新。</small>';return h+'</section>';}
function flatRanks108(s,issue,resultKnown,previous){
 if(!s.flatZodiacs?.length)return '<p role="status">本快照未取得独立平特投注：'+esc(s.flatError||'旧记录未采集此接口，不以生肖汇总补齐')+'。</p>';
 const zs=s.flatZodiacs,prev=new Map((previous?.flatZodiacs||[]).map((x,i)=>[x.z,{rank:i+1,money:x.money}]));
 let h='<section id="bet-flat108"><h4>B站 · 独立平特投注排名</h4><p>接口期号 '+issue+' · 原站更新 '+esc(s.flatWebsiteUpdatedAt)+' · 采集 '+date(s.collectedAt)+'</p><p>独立12生肖金额榜；与特码号码的生肖汇总分开。接口没有二连／三连等组合明细，不据此推算组合投注分布。</p>';
 for(const [label,rows] of [['热门前3肖',zs.slice(0,3)],['冷门后3肖',zs.slice(-3)]]){const z=rows.map(x=>x.z);h+='<p><b>'+label+'【'+z.join('、')+'】</b> '+buttons(z,'独立平特·'+label,issue,resultKnown,s,'zodiac')+'</p>';}
 h+='<table style="width:100%;font-size:12px"><tr><th>排名</th><th>生肖</th><th>金额</th><th>较上次排名／金额</th><th>操作</th></tr>'+zs.map((x,i)=>{const old=prev.get(x.z);return '<tr><td>'+(i+1)+'</td><td>'+esc(x.z)+'</td><td>'+x.money.toLocaleString()+'</td><td>'+(old?(old.rank-i-1)+' / '+(x.money-old.money).toLocaleString():'—')+'</td><td>'+buttons([x.z],'独立平特第'+(i+1)+'名',issue,resultKnown,s,'zodiac',true)+'</td></tr>';}).join('')+'</table></section>';return h;
}
function flatSnapshot108(s){return s?.flatZodiacs?.length===12?{...s,zodiacs:s.flatZodiacs.map(x=>typeof x==='string'?x:x.z),websiteUpdatedAt:s.flatWebsiteUpdatedAt}:null;}
function flatStats108(periods,manual,mode){
 if(sourceFor()!=='B')return '';
 const rows=periods.map(p=>({...p,first:flatSnapshot108(p.first),last:flatSnapshot108(p.last),retained:flatSnapshot108(p.retained),eveningLast:flatSnapshot108(p.eveningLast),timeSlots:Object.fromEntries(Object.entries(p.timeSlots||{}).map(([k,v])=>[k,flatSnapshot108(v)]).filter(([,v])=>v))}));
 const r=BettingFocus88.build(rows,manual,gz,BettingSlots82,BettingAnalysis71,{target:NEXT,targetDay:expected139(NEXT)}).select(mode);
 return '<section id="bet-flat-stats108" class="card"><h3>独立平特投注 × 开奖统计</h3><p>'+esc(r.focusLabel)+'；平肖仅计6个正码，特肖仅计特码，7球出现另计。可事后读取原站仍提供的历史榜单，但不能补成开奖前准点记录。现有有效核对 '+r.items.length+'期，待结果 '+r.pending.length+'期。</p>'+statTable(r.summaries.filter(x=>x.kind==='zodiac'),'zodiac')+'<small>单期冷热名次不代表下期概率；样本未形成前不下优劣结论。A站未取得同玩法接口，暂不作跨玩法金额比较。</small></section>';
}
function ranks(s,issue,resultKnown,previous,timeline){
if(!Array.isArray(s?.numbers)||!Array.isArray(s.zodiacs))return '<p>没有完整投注榜。</p>';
const view=UP.te_betting_view73==='flat'&&sourceFor()==='B'?'flat':UP.te_betting_view73==='zodiac'?'zodiac':'number';
const header='<div style="display:flex;align-items:center;gap:8px;margin:10px 0"><b style="white-space:nowrap;flex-shrink:0">玩法</b><select style="flex:1;min-width:0;width:auto" data-bet-view aria-label="投注玩法"><option value="number" '+(view==='number'?'selected':'')+'>特码投注 · 49码</option><option value="zodiac" '+(view==='zodiac'?'selected':'')+'>生肖金额汇总 · 12肖</option>'+(UP.te_betting_source103==='B'?'<option value="flat" '+(view==='flat'?'selected':'')+'>独立平特投注 · 12肖</option>':'')+'</select></div>';
if(timeline&&window.BettingTimeline134){const matrix=BettingTimeline134.render({...timeline,issue,kind:view,zod:gz,attrs:typeof attributeFunctions==='function'?attributeFunctions():null,source:sourceFor(),lot:CUR_LOT,target:NEXT,game:UP.te_betting_game71,historical:!!winCurOff(),expectedDay:timeline.expectedDay||expected139(keyOf(issue))});if(matrix)return header+matrix+(timeline.hideSnapshot?'<p style="color:#a25c00">未取得所选时点，时间表中的空列保持空缺，不显示其它时点金额代替。</p>':'<details><summary>所选快照金额与原有筛选操作</summary>'+ranks(s,issue,resultKnown,previous).slice(header.length)+'</details>');}
if(view==='flat')return header+flatRanks108(s,issue,resultKnown,previous);
if(view==='zodiac'){
 const prev=previous?new Map(previous.zodiacs.map((r,i)=>[r.z,{rank:i+1,money:r.money}])):null;
 let h=header+changes79(s,previous)+'<h4>生肖投注 · 12肖排名</h4><p style="font-size:11px">网站更新 '+esc(s.websiteUpdatedAt)+' · 系统采集 '+date(s.collectedAt)+'。这是原站生肖投注榜，已随号码榜一起采集；不是预测中特的排名。</p>';
 for(const [label,zs] of [['热门前3肖',s.zodiacs.slice(0,3)],['冷门后3肖',s.zodiacs.slice(-3)]]){const z=zs.map(r=>r.z),pool=A49.filter(n=>z.includes(gz(n)));h+='<div style="padding:6px;border:1px solid #d7e3e6;border-radius:6px"><b>'+label+' '+z.map(esc).join('、')+'</b><div>'+buttons(z,label+'·'+z.join(''),issue,resultKnown,s,'zodiac')+'</div></div>';}
 h+='<p style="font-size:11px">✅／🚫 分别应用到正码、特码或连肖。正码和特码按生肖展开号码，连肖保留原生肖。复制生肖保留生肖文字。特肖、正码肖、7球生肖命中统计在下方分开核对。</p><details id="bet71-zodiacs" open><summary>完整12肖投注排名与金额变化</summary><table style="width:100%;font-size:11px"><tr><th>排名</th><th>生肖</th><th>原站金额（元）</th><th>较上次</th><th>操作</th></tr>';
 h+=s.zodiacs.map((r,i)=>{const p=prev?.get(r.z),delta=p?p.rank-i-1:null,amount=p?r.money-p.money:null;return '<tr><td>'+(i+1)+'</td><td style="color:#176c52;font-weight:bold">'+esc(r.z)+'</td><td>'+Number(r.money).toLocaleString('zh-CN')+'</td><td style="font-size:10px">'+(delta===null?'—':delta>0?'↑'+delta:delta<0?'↓'+(-delta):'持平')+(amount===null?'':'<br>金额'+(amount>=0?'+':'')+Number(amount).toLocaleString('zh-CN'))+'</td><td>'+buttons([r.z],'生肖投注·'+r.z+'第'+(i+1)+'名',issue,resultKnown,s,'zodiac',true)+'</td></tr>';}).join('');
 return h+'</table></details>'+currentLinked(s,issue,resultKnown,s);
}
const prev=previous?new Map(previous.numbers.map((x,i)=>[x.n,i+1])):null;let h=header+'<p style="font-size:11px">网站更新 '+esc(s.websiteUpdatedAt)+' · 系统采集 '+date(s.collectedAt)+'</p><div class="bet71-pools">';for(const [label,list] of [['热门前5码',s.numbers.slice(0,5)],['热门前10码',s.numbers.slice(0,10)],['冷门后5码',s.numbers.slice(-5)]]){const pool=list.map(x=>x.n);h+='<div style="padding:6px;border:1px solid #d7e3e6;border-radius:6px"><b>'+label+'</b> '+CandidateDisplay.pool(pool)+'<small style="display:block;color:#405268">'+pool.map(n=>String(n).padStart(2,'0')+' '+(window.BettingTimeline134?.numberDetails?BettingTimeline134.numberDetails(n,{zod:gz,attrs:attributeFunctions()}):gz(n)+'·'+gwx(n)+'·合'+(Math.floor(n/10)+n%10))).map(esc).join('；')+'</small><div>'+buttons(pool,label,issue,resultKnown,s)+'</div></div>';}h+='</div><details id="bet71-all-numbers"><summary>展开49码排名与显示金额</summary><div style="overflow-x:auto"><table style="width:100%;font-size:11px"><tr><th>排名</th><th>号码</th><th>原站金额（元）</th><th>较上次排名</th><th>操作</th></tr>'+s.numbers.map((r,i)=>{const change=prev&&prev.has(r.n)?prev.get(r.n)-i-1:null;return '<tr><td>'+(i+1)+'</td><td>'+CandidateDisplay.pool([r.n])+'<small style="display:block;color:#405268">'+esc((window.BettingTimeline134?.numberDetails?BettingTimeline134.numberDetails(r.n,{zod:gz,attrs:attributeFunctions()}):gz(r.n)+'·'+gwx(r.n)))+'</small></td><td>'+Number(r.money).toLocaleString('zh-CN')+'</td><td style="color:'+(change>0?'#176c52':change<0?'#b33434':'#777')+'">'+(change===null?'—':change>0?'↑'+change:change<0?'↓'+(-change):'持平')+'</td><td>'+buttons([r.n],'号码第'+(i+1)+'名',issue,resultKnown,s,'number',true)+'</td></tr>';}).join('')+'</table></div></details>';
return h;}
function statTable(rows,kind){return '<div style="overflow-x:auto"><table style="width:100%;min-width:'+(kind==='number'?'590':'650')+'px;font-size:11px"><tr><th>观察组</th><th>核对期数</th><th>中特／命中率</th><th>同宽随机中特</th><th>'+(kind==='number'?'排除特码成功／随机':'正码生肖出现／随机')+'</th><th>'+(kind==='number'?'平均中正码个数':'平特肖（7球）出现／随机')+'</th></tr>'+rows.map(s=>'<tr><td>'+s.label+'</td><td>'+s.n+'</td><td style="color:#1a6baa">'+(s.n?s.h+'/'+s.n+' · '+pct(s.rate):'暂无样本')+'</td><td>'+pct(s.baseline)+'</td><td>'+(kind==='number'?pct(s.exclude)+' / '+pct(s.baseline===null?null:1-s.baseline):pct(s.normalAny)+' / '+pct(s.normalBaseline))+'</td><td>'+(kind==='number'?(s.meanNormal===null?'—':s.meanNormal.toFixed(2)):pct(s.flatAny)+' / '+pct(s.flatBaseline))+'</td></tr>').join('')+'</table></div>';}
function zodiacRelations(report){const a=BettingZodiac74.analyze(report,gz);let h='<section id="bet74-relations" class="card" style="font-size:12px"><h3>生肖投注排名 × 特肖／连肖</h3><p>按每期自己的生肖榜核对，共'+a.n+'期。名次1最热、12最冷；'+(report.mode==='final'?'当前是历史末次榜单，可能开奖后更新，只作回顾。':'当前是系统留存口径，仍须核对真实开奖时间。')+'</p><h4>特肖开在第几名 · 正码生肖与7球出现分开</h4><table style="min-width:550px;width:100%;font-size:11px"><tr><th>投注排名</th><th>中特肖／期数</th><th>中特率／随机</th><th>正码生肖出现／随机</th><th>平特肖（7球）／随机</th></tr>'+a.rankRows.map(t=>'<tr><td>第'+t.rank+'名'+(t.rank===1?'（最热）':t.rank===12?'（最冷）':'')+'</td><td>'+t.h+'/'+t.n+'</td><td style="color:#176c52">'+pct(t.rate)+' / '+pct(t.baseline)+'</td><td>'+pct(t.normal)+' / '+pct(t.normalBaseline)+'</td><td>'+pct(t.flat)+' / '+pct(t.flatBaseline)+'</td></tr>').join('')+'</table><h4>热门／冷门整组三连、四连、五连</h4><p>每期固定取前3／4／5肖或后3／4／5肖，全部在6正码＋特码的去重生肖中出现才算准。中2／3个不能算五连肖准；平均中肖另列。随机基准按各生肖实际对应4或5码计算。</p><table style="min-width:650px;width:100%;font-size:11px"><tr><th>固定排名组</th><th>全中／期数</th><th>全中率</th><th>同组随机</th><th>平均中肖</th><th>中0至全中各期数</th></tr>'+a.linked.map(g=>'<tr><td>'+g.label+'</td><td>'+g.h+'/'+g.n+'</td><td style="color:#176c52">'+pct(g.rate)+'</td><td>'+pct(g.baseline)+'</td><td>'+(g.meanHits===null?'—':g.meanHits.toFixed(2)+'/'+g.k)+'</td><td>'+g.distribution.map((n,i)=>i+'中:'+n).join(' · ')+'</td></tr>').join('')+'</table><details id="bet74-split"><summary>连肖前70%／后30%分别核对</summary>'+a.linked.map(g=>'<p>'+g.label+'：前段 '+g.training.h+'/'+g.training.n+'（随机'+pct(g.training.baseline)+'）；后段 '+g.check.h+'/'+g.check.n+'（随机'+pct(g.check.baseline)+'）</p>').join('')+'</details><details id="bet74-periods"><summary>最近10期 · 特肖名次与连肖实际中哪些</summary>';
const first=a.linked[0];for(let i=(first?.tests.length||0)-1;i>=Math.max(0,(first?.tests.length||0)-10);i--){const t=first.tests[i];h+='<div style="padding:7px;border-bottom:1px solid #ddd"><b>第'+t.period+'期 · 特肖 '+esc(t.te)+' · 热度第'+t.teRank+'名</b>'+a.linked.map(g=>{const x=g.tests[i];return '<p style="color:'+(x.full?'#176c52':'#b33434')+'">'+g.label+' ['+x.pool.map(esc).join('')+'] '+(x.full?'✅准':'❌错')+' · 中'+x.hits.length+'/'+g.k+'肖：'+(x.hits.map(esc).join('、')||'无')+'</p>';}).join('')+'</div>';}
return h+'</details><p style="font-size:11px;color:#805900">按新澳、港彩分别计算，沿用上方期数与快照口径；缺失、冲突、生肖日期不支持的期数不进入分母。金额校验标记不影响完整12肖榜的开奖核对。排名相关只是待验证现象，不据此自动排除或改变主评分。</p></section>';}
function currentLinked(s,issue,resultKnown){if(UP.te_betting_view73!=='zodiac')return '';const current=Number(issue)===issueOf(NEXT)&&!resultKnown&&(typeof winCurOff!=='function'||winCurOff()===0);return '<details id="bet74-current"><summary>按本次生肖排名查看三连／四连／五连组</summary><small>排名观察组，按当前所选快照生成；应用时仍核对你的连肖限制。</small>'+BettingZodiac74.groups.map(g=>{const zs=BettingZodiac74.selected(s.zodiacs.map(r=>r.z),g);return '<p><b>'+g.label+'：'+zs.map(esc).join('、')+'</b> <button data-bet-copy-z="'+zs.join(',')+'">📋 复制生肖</button> '+(current?(PracticalActions.routeButtons?.(zs,'zodiac','投注生肖排名·'+g.label+'·第'+periodLabel160(NEXT)+'期',snapshotContext138(s,issue,resultKnown))||''):'<small>仅复制核对，不应用到其他期数。</small>')+'</p>';}).join('')+'</details>';}
function attributeFunctions(){return {wave:gwv,family:gfam,parity:gpar,size:gsz,sumParity:ghe,element:gwx,head:n=>Math.floor(n/10),tail:n=>n%10,sum:n=>Math.floor(n/10)+n%10,zodiac:gz};}
function attributePanel(report){const studies=BettingAttributes72.study(report,attributeFunctions(),BettingAnalysis71.interval);let h='<section id="bet72-attributes" class="card" style="font-size:12px"><h3>榜首号码属性 · 反向观察</h3><p style="font-size:11px">每期读取本页所选快照中排名第1的号码，再核对该期6个正码和特码。'+(report.mode==='final'?'当前用历史末次榜单，可能是开奖后更新，仅作回顾。':'当前用系统留存快照，仍须核对实际开奖时间。')+' 多条属性同时观察，不能只挑高的；此表不自动降权或排号。</p><div style="overflow-x:auto"><table style="width:100%;min-width:630px;font-size:11px"><tr><th>观察假设</th><th>命中／样本</th><th>实际命中率</th><th>同宽随机</th><th>平均中正码</th><th>前段／后段命中</th></tr>'+studies.map(s=>'<tr><td>'+s.label+'</td><td>'+s.h+'/'+s.n+'</td><td style="color:#1a6baa">'+pct(s.rate)+'</td><td>'+pct(s.baseline)+'</td><td>'+(s.meanNormal===null?'—':s.meanNormal.toFixed(2))+'</td><td>'+s.training.h+'/'+s.training.n+'；'+s.check.h+'/'+s.check.n+'</td></tr>').join('')+'</table></div><p style="font-size:11px;color:#805900">避开同尾、同头、同五行的候选本来很宽，高命中率要与各自基准比较；双色与家野的宽度也不完全相同。只统计特码取反，并不意味着这些号码不会开正码。</p><details id="bet72-attribute-detail"><summary>最近逐期核对 · 绿波与家野示例</summary>'+studies.filter(s=>['green','wild-home','home-wild'].includes(s.id)).map(s=>'<h4>'+s.label+'</h4>'+s.tests.slice(-10).reverse().map(t=>'<p>第'+t.period+'期：榜首 '+CandidateDisplay.pool([t.leader])+'（'+esc(t.leaderValue)+'）→ 特码 '+CandidateDisplay.pool([t.te])+'（'+esc(t.actualValue)+'） '+(t.hit?'✅符合':'❌不符合')+' · 对应'+t.pool.length+'码，随机'+pct(t.baseline)+'</p>').join('')).join('')+'</details></section>';return h;}
function settlement99(latest){const r=latest?.result;if(!r?.n||r.n.length!==6)return '';const normalZ=[...new Set(r.n.map(gz))],slots=latest.timeSlots||{},rank=(slot,n)=>{const a=slots[slot]?.numbers;return a?(a.indexOf(n)+1||'未列出'):'缺失';};return '<section id="bet99-settlement" class="card"><h4>第'+latest.period+'期开奖核对 · 正码／平肖／特码分开</h4><p>6个正码：'+CandidateDisplay.pool(r.n)+'<br>平肖（只计6正码去重）：【'+normalZ.join('、')+'】<br>特码：'+CandidateDisplay.pool([r.t])+' · 特肖：【'+gz(r.t)+'】</p><table style="width:100%;font-size:12px"><tr><th>开奖位置</th><th>号码</th><th>20:30投注排名</th><th>21:00投注排名</th></tr>'+r.n.concat(r.t).map((n,i)=>'<tr><td>'+(i===6?'特码':'正码'+(i+1))+'</td><td>'+CandidateDisplay.pool([n])+'</td><td>'+rank('20:30',n)+'</td><td>'+rank('21:00',n)+'</td></tr>').join('')+'</table><p style="font-size:11px">缺失时点不以最终榜单补算；平肖不把特码生肖算入。</p></section>';}
function conclusions103(report){const rows=report.summaries.filter(s=>s.id==='nh5'||s.id==='nc5'||s.id==='zh3'||s.id==='zc3');return '<section id="bet-source-conclusion103" class="card"><h3>'+sourceFor()+'站 · 三项分开总结</h3><p>只总结当前来源与当前统计时点；跨站、事后回读与准点数据不混算。</p>'+rows.map(s=>'<p><b>'+esc(s.label)+'</b>：'+(s.n?'可核对'+s.n+'期；中特 '+s.h+'/'+s.n+'；至少开1个正码 '+Math.round(s.normalAny*s.n)+'/'+s.n+'；'+(s.kind==='number'?'平均开'+s.meanNormal.toFixed(2)+'个正码（同宽随机'+(6*s.count/49).toFixed(2)+'个）':'平肖只按6正码核对，7球任一肖出现 '+Math.round(s.flatAny*s.n)+'/'+s.n):'暂无有效核对样本')+'。'+(s.n<30?'样本不足，不下追热或避热结论。':'以上为描述性对照，不证明下一期会按此开出。')+'</p>').join('')+'<details><summary>赔率收支假设说明</summary><p>以下仅用于已知结果的理论收支核对，不推断或选择开奖结果。按特码45倍含本金、特肖10倍净赢口径，理论净收入＝独立投注收入合计－45×中奖特码投注额－11×中奖特肖投注额－2×中奖平特肖投注额－费用。三中三赔率包含本金；连肖／单肖赔率按净赢另加本金。三中三、连肖还须分别减去各自实际赔付，赔率未填写时不计算完整盈亏。平特肖一赔一按净赢1、返还合计2计算，同一肖多球只算一次中奖。</p><p>目前榜单生肖金额是号码金额汇总，不能再次加进收入，也不能代替独立特肖／平特肖投注。缺少完整三类投注额、返点与成本，不能计算真实庄家盈亏。</p></details></section>';}
const comparisons106=new Map();function compareList106(x){return x===null?'待结果':x.length?x.join('、'):'未开出';}function compareNumbers106(x){return x===null?'待结果':x.length?CandidateDisplay.pool(x):'未开出';}function comparisonPanel106(lot,latest){if(!latest?.issue)return '';const slot=BettingFocus88.modes.find(x=>x.id===BettingFocus88.mode(UP.te_betting_analysis88))?.slot||'latest',key=lot+'|'+latest.issue+'|'+slot,st=comparisons106.get(key);let h='<section id="bet-compare106" class="card"><h3>A/B同一期对照 · 第'+latest.period+'期</h3><p>当前口径：'+(slot==='latest'?'历史末次榜单':esc(slot)+'准点')+'。B站独立平特已单列采集；A站未提供同玩法接口。组合级连肖投注分布尚未取得，不并入号码生肖汇总。</p><button data-compare106="'+key+'">'+(st?.busy?'正在读取对照…':'读取／刷新两站差异')+'</button>';if(st?.error)h+='<p style="color:#b33434">'+esc(st.error)+'</p>';const d=st?.data;if(d){h+='<p>'+esc(d.conclusion)+'</p>';if(d.available){h+='<p>'+esc(d.timingNote)+' 号码排名有'+d.numberRankDifferences+'处不同，生肖排名有'+d.zodiacRankDifferences+'处不同；前5码重合'+d.hot5Overlap+'个。</p><table style="width:100%;font-size:12px"><tr><th>项目</th><th>A站</th><th>B站</th></tr>'+[['原站更新',d.A.websiteUpdatedAt,d.B.websiteUpdatedAt],['实际采集',date(d.A.collectedAt),date(d.B.collectedAt)],['号码金额合计',d.A.total,d.B.total],['热门前5码',CandidateDisplay.pool(d.A.hotNumbers),CandidateDisplay.pool(d.B.hotNumbers)],['前5码是否中特',d.A.teHit===null?'待开奖':d.A.teHit?'是':'否',d.B.teHit===null?'待开奖':d.B.teHit?'是':'否'],['前5码中的正码',compareNumbers106(d.A.normalHits),compareNumbers106(d.B.normalHits)],['热门前3肖',d.A.hotZodiacs.join('、'),d.B.hotZodiacs.join('、')],['前3肖中的平肖',compareList106(d.A.normalZodiacHits),compareList106(d.B.normalZodiacHits)]].map(r=>'<tr>'+r.map((x,i)=>'<td>'+((i>0&&(r[0]==='热门前5码'||r[0]==='前5码中的正码'))?x:esc(x))+'</td>').join('')+'</tr>').join('')+'</table><details><summary>49码排名差异</summary><table><tr><th>号码</th><th>A排名</th><th>B排名</th></tr>'+d.numberRanks.map(x=>'<tr><td>'+CandidateDisplay.pool([x.value])+'</td><td>'+x.A+'</td><td>'+x.B+'</td></tr>').join('')+'</table></details><details><summary>12生肖排名差异</summary>'+d.zodiacRanks.map(x=>'<p>'+esc(x.value)+'：A第'+x.A+'名／B第'+x.B+'名</p>').join('')+'</details>';}else h+='<p>缺少：'+esc(d.missing.join('、'))+'站该时点资料。</p>';}return h+'</section>';}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-compare106]');if(!b)return;const key=b.dataset.compare106,[lot,issue,slot]=key.split('|');if(comparisons106.get(key)?.busy)return;const y=scrollY;comparisons106.set(key,{busy:true});b.disabled=true;try{const r=await fetch('https://688638.top/api/betting/compare?lot='+encodeURIComponent(lot)+'&issue='+issue+'&slot='+encodeURIComponent(slot),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)}),d=await r.json();if(!r.ok)throw Error(d.error||'对照读取失败');comparisons106.set(key,{data:d});}catch(e){comparisons106.set(key,{error:e.message});}if(activeTab==='betting'){render();requestAnimationFrame(()=>scrollTo(0,y));}});
function matchPanel117(report){
 const result=BettingMatch117.analyze(report,gz,zodWx,BettingAnalysis71.any,BettingZodiac74.fullBaseline);
 const ratio=(hit,n)=>n?hit+'/'+n+'（'+pct(hit/n)+'）':'—';
 const table=(heads,rows)=>'<div style="overflow-x:auto"><table style="font-size:12px;min-width:540px"><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const outcome=(v,n)=>n?ratio(v.special,n)+'／'+ratio(v.normal,n)+'；随机 '+pct(v.expectedSpecial/n)+'／'+pct(v.expectedNormal/n):'—';
 return '<section class="card" id="bet-match117"><h3>投注榜与实际开奖对照</h3><p>'+esc(report.focusLabel)+' · 生肖有效 '+result.n+'期，含独立平特榜 '+result.flatN+'期。</p><p>号码榜取第1码所属生肖。原站生肖榜按站方名次读取，其中 '+result.unverified+'期未通过号码金额加总校验。独立平特榜仅在同一份留存中齐备时参与对照。</p>'
 +table(['两项榜首','关系','期数','左项：特肖／平肖','右项：特肖／平肖'],result.paired.map(x=>[x.label,x.equal?'同肖':'不同肖',x.n,outcome(x.left,x.n),outcome(x.right,x.n)]))
 +'<h4>生肖五行出现情况</h4><p>五行按生肖归类；同一五行在6个正码出现多次，只计该期开出一次。回补只核对有相邻两期有效留存的样本。</p>'
 +table(['五行','对应号码数','平肖出现','同宽随机','特肖出现','上期平肖未见→本期出现'],result.elements.map(x=>[x.name,x.size,ratio(x.normal,x.n),pct(x.expectedNormal),ratio(x.special,x.n),ratio(x.reappeared,x.previousAbsent)]))
 +'<h4>三中三范围核对</h4>'+table(['号码榜范围','至少中3个正码','同宽随机'],result.triples.map(x=>[(x.cold?'末':'前')+x.size+'码',ratio(x.hit,x.n),pct(x.baseline)]))
 +'<h4>连肖范围核对</h4>'+table(['榜单范围','6个正码全含','7球全含','7球同宽随机'],result.linked.map(x=>[(x.key==='zodiacs'?'原站生肖榜':'独立平特榜')+'前'+x.size+'肖',ratio(x.normal,x.n),ratio(x.seven,x.n),pct(x.expected)]))
 +'<p>三中三只计6个正码。历史末次榜可能在开奖后更新，提前验证请切换20:30或21:00。</p></section>';
}
function showCore138(keptRankPanel=document.getElementById('rank-study125'),keptPairPanel=document.getElementById('bet-paired141')){if(activeTab!=='betting'){if(['rec','plan'].includes(activeTab)&&['xa','gc'].includes(CUR_LOT)&&!document.getElementById('betting-shortcut71'))document.getElementById('tabContent')?.insertAdjacentHTML('afterbegin','<div id="betting-shortcut71" class="card" style="padding:7px;font-size:12px"><button data-bet-open>📈 投注大数据 · 新澳／港彩</button><small> 看榜单变化与历史开奖对照</small></div>');return;}const box=document.getElementById('tabContent');if(!box)return;if(!['xa','gc'].includes(CUR_LOT)){box.innerHTML='<section class="card"><h3>📈 投注大数据</h3><p>新港彩尚无独立榜单。请在上方选择有留档的彩种。</p></section>';return;}const lot=CUR_LOT,data=summaries.get(lot),source=sourceFor(lot),key=liveKey155(lot,source);
 if(activeArchiveLot!==lot){activeArchiveLot=lot;error='';detailError='';snapshotIndex=-1;}
 const meta=manifest?.lots?.[lot];if(!data&&!busy&&!error){load();}let h='<section id="bet71-top" class="card" data-bet-scope138="'+esc(lot+'|'+source)+'" style="font-size:12px"><h3>📈 投注大数据 · '+lotName(lot)+' · '+source+'站</h3><label>数据来源 <select data-bet-source103>'+(lot==='la'?'':'<option value="A" '+(source==='A'?'selected':'')+'>A站（原来源）</option>')+'<option value="B" '+(source==='B'?'selected':'')+'>B站（独立来源）</option></select></label><p>两站各自留档。生肖榜显示原站排名，金额加总是否一致以校验结果为准。独立平特榜另列，目前没有独立特肖榜。</p><p>'+(lot==='la'?'':'<a href="'+(source==='B'?'https://6ahbjh.4978gx.app:8448/hotbuy-rank':SOURCE)+'" target="_blank" rel="noopener noreferrer">查看资料原站</a> ')+'<button data-bet-live '+(lot==='la'&&!data||liveBusy.has(key)||Date.now()<(liveCooldown101.get(key)||0)?'disabled':'')+'>'+(liveBusy.has(key)?'正在获取原站…':Date.now()<(liveCooldown101.get(key)||0)?'限流冷却至 '+new Date(liveCooldown101.get(key)).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai'}):(source==='B'?'⚡ 获取B站最新（留存参考）':'⚡ 立即获取最新（不记录）'))+'</button> <button data-bet-refresh '+(busy?'disabled':'')+'>'+(busy?'正在读取已采记录…':'🔄 查看已采记录')+'</button></p><p style="font-size:11px">12:00 起观察，下午约每 15 分钟采一次，19:00 后约每 3 分钟。21:00—21:15 每 3 分钟检查，随后继续晚间留档，21:35 核对开奖结果。每个采到的榜单变化都留档。推荐与复盘按 19:00、19:30、20:00、20:30、21:00。间隔探测与收尾数据继续留档。“立即获取最新”随时经服务器请求原站，手机和电脑均可手动查看；“查看已采记录”重读云端已存资料。晚间自动记录不要求手机或电脑一直开机。原站“澳门”按你指定归新澳；香港归港彩。</p>';
const channel=reader.state.sources[lot+'/summary.json'];if(channel)h+='<p style="font-size:11px;color:'+(channel==='raw'||channel==='api'?'#176c52':'#a25c00')+'">读取路径：'+({raw:'GitHub实时资料文件',api:'GitHub公开接口（备用）',B:'B站独立留存（不与A站混合）','B-saved':'B站上次成功档案（联网读档失败）',server:'独立服务器准点留存（历史合并显示）',pages:'本站部署快照（可能滞后）',saved:'上次本机成功资料（本次联网失败，未更新）','legacy-stale':'A站旧备用档（仅历史核对）',local:'本地测试资料'}[channel]||channel)+'。请核对采集日及网站更新时间。</p>';if(sourceFor(lot)==='A'&&data?.latest&&Number(data.latest.issue)<Number(issueOf(NEXT))-1)h+='<p role="alert" style="color:#b33434;font-weight:bold">⚠ A站档案停留在第'+data.latest.period+'期，与当前预测期'+periodLabel160(NEXT)+'不符；最新数据未确认，缺期不能当作未开奖或未变化。</p>';const archiveError=sourceFor(lot)==='A'?reader.state.aErrors?.[lot+'/summary.json']:reader.state.serverError;if(archiveError)h+='<p style="color:#b33434">服务器连接未成功：'+esc(archiveError)+'；以下缓存不代表本次已更新。请点“立即获取最新”重试。</p>';if(error)h+='<p style="color:#b33434">刷新未完成：'+esc(error)+'。保留已读取资料，不显示虚构更新时间。</p>';
const minute80=new Date(Date.now()+8*3600000).getUTCHours()*60+new Date(Date.now()+8*3600000).getUTCMinutes();if(minute80<19*60)h+='<p style="font-size:11px">白天按计划暂停自动采集，19:00起留存今晚变化。</p>';if(minute80>=19*60+10&&minute80<=21*60+45&&meta?.lastSuccessAt&&Date.now()-Date.parse(meta.lastSuccessAt)>90*60*1000)h+='<p style="color:#b33434">⚠️ 云采集已超过90分钟未成功，榜单可能陈旧。“查看已采记录”只重读缓存；可点“立即获取最新”临时查看原站。自动记录的失败原因见下方日志，手动结果不替代缺失时点。</p>';if(manifest){h+='<p style="font-size:11px">归档最近一次成功采集：'+date(meta?.lastSuccessAt)+'<br>上次云任务：'+date(manifest.lastAttemptAt)+' · '+({ok:'成功',partial:'部分成功，见日志',failed:'失败，保留旧资料'}[manifest.status]||'未知')+'；已采 '+(meta?.periodCount||0)+'期。</p>';if(manifest.status!=='ok')h+='<p style="color:#a25c00;font-size:11px">'+(meta?.lastSuccessAt&&Date.parse(meta.lastSuccessAt)>=Date.parse(manifest.lastAttemptAt)?'本彩最新榜单已采，部分历史或其他彩种资料未齐。':'本轮最新榜单未全部取得，保留旧资料。')+' '+esc(manifest.logs?.[0]?.path||'')+' · '+esc(manifest.logs?.[0]?.message||'有部分资料暂未取得')+'</p>';}
h+='<p style="font-size:11px">怎么用：先分清新澳／港彩，再看特码与正码各自的对照。只发现不中特，不能据此排除三中三；生肖也要分别看特肖和平特肖。下方手动选用／排除会记录自己的操作。</p>';
h+='<p style="background:#fff4d4;padding:7px;font-size:11px;color:#805900">原站自称多家网投的投注汇总，尚未验证覆盖范围和原始金额真实性。号码金额常呈近等差排列，宜视为站内热度排名。历史相关不等于下期必然避开；这里不会自动改动主评分或排除号码。</p>';
if(lot==='la'&&!data)h+='<p>老奥只读取 B 站标明本彩的独立档案。目前尚无可验证留存。</p>';
 else h+=livePanel85(lot);
if(window.MoneyHistory170){window.ThirdHeat172?.poll(lot);if(lot==='xa')h+=MoneyHistory170.overallPanel();h+=MoneyHistory170.thirdPanel(lot);}
if(!data){box.innerHTML=h+'<p>'+(busy?'正在加载真实资料…':'尚无可用云端资料。可稍后刷新。')+'</p></section>';return;}const chosen94=BettingPeriod94.selected(data,{pinned:UP.te_betting_issue94,manual:typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR}),period94=chosen94.period,raw94=period94&&details.get(lot+'|'+period94.issue),latest=period94?{...period94,snapshot:raw94?.snapshots?.at(-1)||(data.latest?.issue===period94.issue?data.latest.snapshot:null)}:null;const drawDay156=BettingSlots82.day(latest?.result?.date)||expected139(keyOf(latest?.issue)),priorIssue156=latest&&DrawCalendar160.previousIssue(latest.issue,data.periods);
 const archivePicker156=archiveDayPicker156(lot,latest?.issue,raw94,drawDay156);
 h+=periodPager94(data,chosen94)+drawDayStatus139(data,latest)+archivePicker156.html;
 h+='<p data-bet-exclusions139 role="status" style="min-height:1.4em;line-height:1.4;overflow-x:auto;white-space:nowrap"></p><p data-bet-normal-pool140 role="status" style="min-height:1.4em;line-height:1.4;overflow-x:auto;white-space:nowrap"></p><button data-export-analysis138>导出分析资料（JSON）</button>';
 h+='<p>开奖冷热与遗漏排名见「冷热遗漏」，号码筛选和排除去「正码组合」「特码预测」。</p>';
 if(window.BettingPaired141)h+=BettingPaired141.panel(lot,chosen94.pinned||chosen94.held?keyOf(period94.issue):NEXT);
 h+=settlement99(latest)+(lot==='la'?'':comparisonPanel106(lot,latest))+(window.MaterialGuide152?.auditPanel(lot,latest&&keyOf(latest.issue))||'')+updateTimeline146(raw94)+calibrationPanel149(data);if(latest&&!latest.snapshot){h+='<p>正在读取第'+latest.period+'期独立归档，未用其它期代替。</p>';if(!detailBusy&&!detailError)loadSelected94(lot,latest.issue);}let shownSnapshot=latest?.snapshot,autoIndex88=-1;if(latest?.snapshot){let s=latest.snapshot,previous=null;const file=eveningFile80(details.get(lot+'|'+latest.issue));if(file?.snapshots?.length){const wanted=BettingFocus88.modes.find(x=>x.id===BettingFocus88.mode(UP.te_betting_analysis88))?.slot,clock=wanted&&BettingSlots82.extract(details.get(lot+'|'+latest.issue))[wanted];autoIndex88=clock?file.snapshots.findIndex(x=>x.scheduledAt===clock.scheduledAt&&x.collectedAt===clock.collectedAt):-1;if(autoIndex88<0)autoIndex88=file.snapshots.length-1;const idx=snapshotIndex<0?autoIndex88:Math.min(snapshotIndex,file.snapshots.length-1);s=file.snapshots[idx];previous=idx?file.snapshots[idx-1]:null;}shownSnapshot=s;h+=eveningPanel80(latest);h+='<h4>源站第'+latest.period+'期 · '+(latest.result?'已有结果，仅核对':'采集时未取得结果')+'</h4><p style="font-size:11px">系统预测第'+periodLabel160(NEXT)+'期；本期已保存 '+latest.snapshotCount+'个不同快照。';if(Number(latest.issue)!==issueOf(NEXT))h+='<b style="color:#b33434">期号不同，不能直接应用到当前预测。</b>';h+='</p>';const shownTime88=s.scheduledAt?.slice(11,16),wantedTime88=BettingFocus88.modes.find(x=>x.id===BettingFocus88.mode(UP.te_betting_analysis88))?.slot;h+='<p style="font-size:11px">档案快照 · '+esc(BettingSlots82.day(s.scheduledAt)||date(s.collectedAt))+' · '+(shownTime88?esc(shownTime88)+'时点':'最近已采榜单')+'；统计入口：'+esc(wantedTime88||'所选留存口径')+'。'+(wantedTime88&&shownTime88!==wantedTime88?'未取得该时点有效快照，当前展示不代替该时点统计。':'')+'</p>';h+='<p style="font-size:11px">每组可分别应用或排除正码、特码、连肖；旧期只供复盘。</p><p><button data-bet-detail="'+latest.issue+'" '+(detailBusy?'disabled':'')+'>载入本期历次变化</button>'+(file?'<select data-bet-snapshot>'+file.snapshots.map((x,i)=>'<option value="'+i+'" '+((snapshotIndex<0?autoIndex88:snapshotIndex)===i?'selected':'')+'>'+esc(x.scheduledAt?x.scheduledAt.slice(0,10)+' '+x.scheduledAt.slice(11,16)+' / 实采'+date(x.collectedAt):x.websiteUpdatedAt)+' · 第'+(i+1)+'次</option>').join('')+'</select>':'')+'</p>'+(snapshotIndex<0&&wantedTime88&&shownTime88!==wantedTime88&&!window.BettingTimeline134?'<p style="color:#a25c00">本期未保存'+esc(wantedTime88)+'有效快照，不展示其它时点冒充；可切换时点或期号核对。</p>':ranks(s,latest.issue,!!latest.result||!!s.resultSeenAtCollection,previous,{hideSnapshot:snapshotIndex<0&&wantedTime88&&shownTime88!==wantedTime88,periods:data.periods,raw:details.get(lot+'|'+latest.issue),manual:typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR,expectedDay:drawDay156,viewDay:archivePicker156.value,previousRaw:priorIssue156?rawStudies155.get(lot+'|'+source+'|'+priorIssue156)?.value:null,previousDay:priorIssue156?BettingSlots82.day(manualDay139(keyOf(priorIssue156)),Math.floor(priorIssue156/1000)):null}));if(latest.result)h+='<p>源站核对结果：正码 '+CandidateDisplay.pool(latest.result.n)+' ＋特 '+CandidateDisplay.pool([latest.result.t])+'。只供对照，不覆盖手录开奖记录。</p>';}
if(latest&&shownSnapshot&&Number(latest.issue)===issueOf(NEXT)&&!snapshotContext138(shownSnapshot,latest.issue,!!latest.result).blockedReason&&!snapshotContext138(shownSnapshot,latest.issue,!!latest.result).observer&&!latest.result&&!shownSnapshot.resultSeenAtCollection&&(snapshotIndex>=0||!BettingFocus88.modes.find(x=>x.id===BettingFocus88.mode(UP.te_betting_analysis88))?.slot||shownSnapshot.scheduledAt?.slice(11,16)===BettingFocus88.modes.find(x=>x.id===BettingFocus88.mode(UP.te_betting_analysis88))?.slot)){const snapshot=shownSnapshot,attrs=attributeFunctions();h+='<details id="bet72-current-attributes"><summary>本期榜首 '+CandidateDisplay.pool([snapshot.numbers[0].n])+' 的反向属性候选</summary><small>供手动观察；根据上方所选的本期快照生成，先核对上方历史表现。</small>';const thin={numbers:snapshot.numbers.map(r=>r.n),zodiacs:snapshot.zodiacs.map(r=>r.z)};for(const id of ['wave','family','parity','size','element','head','tail']){const d=BettingAttributes72.definitions.find(d=>d.id===id),c=BettingAttributes72.candidates(thin,d,attrs);if(!c)continue;h+='<p><b>'+d.label+'（榜首属性 '+esc(c.value)+'）</b> '+buttons(c.pool,d.label+'·避同'+c.value,latest.issue,false,snapshot)+'<small> 对应'+c.pool.length+'码；均匀随机基准'+pct(c.pool.length/49)+'</small></p>';}h+='</details>'; }
if(detailError)h+='<p style="color:#a25c00">'+esc(detailError)+'；保留最新榜单。</p>';h+='</section>';const mode=BettingFocus88.mode(UP.te_betting_analysis88),range=UP.te_betting_range71||'all';let periods=data.periods.slice().sort((a,b)=>b.issue-a.issue);if(range!=='all')periods=periods.slice(0,Number(range)||30);periods=BettingFocus88.rows(periods,latest?.issue,latest&&details.get(lot+'|'+latest.issue),BettingSlots82);const manual=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR,sampleOptions={target:NEXT,targetDay:expected139(NEXT)},focusBundle88=BettingFocus88.build(periods,manual,gz,BettingSlots82,BettingAnalysis71,sampleOptions),report=focusBundle88.select(mode);
if(window.MoneyHistory170?.trendPanel)h+=MoneyHistory170.trendPanel({source:sourceFor(lot),lot,issue:latest?.issue,day:drawDay156,raw:details.get(lot+'|'+latest?.issue),now:Date.now()});
if(window.MoneyAudit169)h+=MoneyAudit169.panel({snapshot:shownSnapshot,source:sourceFor(lot),lot,issue:latest?.issue,day:drawDay156,snapshots:eveningFile80(details.get(lot+'|'+latest?.issue))?.snapshots||[]});
if(lot==='xa'&&window.MoneyHistory170)h+=MoneyHistory170.histPanel(sourceFor(lot),{includeOverall:false});
if(window.HistoricalEvidence168)h+=HistoricalEvidence168.panel({periods:data.periods,manual,source:sourceFor(lot),rawByIssue:i=>details.get(lot+'|'+i)});
if(sourceFor()==='B')h+='<section class="card" id="bet-history109"><h3>B站历史开奖核对</h3><p>历史榜单与同彩种、同一期开奖结果分别补查。20:30、21:00仅统计当时实际保存的数据；现在读取的历史榜单只能作事后核对。</p>'+(mode!=='final'?'<button data-bet-history109>查看档案区的末次榜单与开奖</button>':'<b>当前为历史末次榜单口径，不计为提前预测成绩。</b>')+'</section>';if(window.BettingReview123){
 const clock=report.clockSlot;
 const complete=BettingFocus88.rows(data.periods,data.latest?.issue,data.latest&&details.get(lot+'|'+data.latest.issue),BettingSlots82);
 const sameClock=BettingSlots82.reports(complete,manual,gz,BettingAnalysis71,sampleOptions);
 h+=BettingReview123.panel({lot,prefs:UP,periods:complete,manual,reports:sameClock,slot:clock});
}
if(window.NormalEvidence121){
 const target=periods.find(p=>Number(p.issue)===issueOf(NEXT)&&!p.result);
 const snap=target?.timeSlots?.[report.clockSlot],delay=Date.parse(snap?.collectedAt)-Date.parse(snap?.scheduledAt);
 const valid=target&&target.issue===latest?.issue&&['20:00','20:30','21:00'].includes(report.clockSlot)&&!manual.some(d=>Number(d.p)===NEXT)&&snap&&!snap.resultSeenAtCollection&&delay>=0&&delay<=60000&&BettingSlots82.observedOn(snap,expected139(NEXT))&&expected139(NEXT)===snap.scheduledAt?.slice(0,10)&&BettingAnalysis71.validRanks(snap);
 h+=NormalEvidence121.bettingConclusion(report,valid?snap:null);

}
if(window.BettingTimeline134)h+=BettingTimeline134.audit(report,periods,sourceFor());
const historyKey156=lot+'|'+source;
const showHistory156=historyOpen156.has(historyKey156);
h+='<details id="bet-history-details139" class="card" data-bet-history-key="'+esc(historyKey156)+'"'+(showHistory156?' open':'')+'><summary>查看19:00—21:00历史统计与规则验证</summary>';
if(showHistory156){
if(lot!=='la'&&window.BettingGuide135)h+=BettingGuide135.panel();if(lot!=='la'&&window.RankStudy125)h+=RankStudy125.panel();h+=flatStats108(periods,manual,mode);h+=conclusions103(report);h+=focusPanel88(focusBundle88,periods.find(p=>p.issue===latest?.issue));h+=slotStats82(periods,manual,focusBundle88.reports);h+='<section class="card" style="font-size:12px"><h3>历史榜单 × 开奖对照</h3><label>范围 <select data-bet-pref="range">'+[['30','近30期'],['60','近60期'],['all','全部已采期数']].map(([v,l])=>'<option value="'+v+'" '+(range===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label> <label>统计时点 <select data-bet-mode88>'+BettingFocus88.modes.map(x=>'<option value="'+x.id+'" '+(mode===x.id?'selected':'')+'>'+x.label+'</option>').join('')+'</select></label><p id="bet-active-focus88"><b>以下全部项目均按 '+esc(report.focusLabel)+' 核对</b>（特肖排名、连肖、号码、属性、正码、逐期和按月统计使用同一时点）</p><p style="font-size:11px;color:#805900">'+(report.clockSlot?(report.clockSlot==='21:35'?'21:35是最终核对资料，不作为开奖前预测成绩。':'仅用该时点实际取得、当时未见结果的资料；超过60秒或与开奖日期不符的资料退出同刻统计，缺失不补造。'):mode==='evening'?'仅使用按新计划实际采到且未见结果的晚间最后有效时点，错过的时点不补造。':mode==='final'?'旧末次榜单可能开奖后更新，保留全部原有统计作参考；不倒填成20:00、20:30或21:00数据。':'只用当时未取得结果、且记录了精确采集时间的首次留存。')+' 每期只计一次。同宽随机是相同号码数量在均匀独立开奖下的理论基准。</p><p>可核对 '+report.items.length+'期；待结果 '+report.pending.length+'期；冲突 '+report.conflicts.length+'期；无效榜单 '+report.invalid.length+'期。生肖日期／映射不支持另跳过 '+report.zodiacSkipped+'期（仅支持2026农历正月初一后的号码生肖映射，金额校验不再用于删期）。缺失资料不计作中奖或未中奖。</p><h4>号码热度与特码／正码</h4>'+statTable(report.summaries.filter(s=>s.kind==='number'),'number')+'<h4>生肖热度 · 特肖、平肖与7球出现分开</h4><p style="font-size:11px">“生肖出现”指所选生肖中任意一肖出现；正码生肖核对6个正码；平特肖核对6正码＋特码，同一肖每期只计一次。冷/热肖没中特，不等于它没开正码。</p>'+statTable(report.summaries.filter(s=>s.kind==='zodiac'),'zodiac')+'<p style="color:#176c52">'+esc(BettingAnalysis71.interpretation(report))+'</p><details id="bet71-check"><summary>查看前70%／后30%核对</summary><table style="width:100%;font-size:11px"><tr><th>观察组</th><th>前段命中／随机</th><th>后段命中／随机</th><th>整段命中率95%区间</th></tr>'+report.summaries.map(s=>'<tr><td>'+s.label+'</td><td>'+s.training.h+'/'+s.training.n+' · '+pct(s.training.baseline)+'</td><td>'+s.check.h+'/'+s.check.n+' · '+pct(s.check.baseline)+'</td><td>'+(s.interval?s.interval.map(pct).join('—'):'—')+'</td></tr>').join('')+'</table><small>策略固定，未用后段重新挑最佳规律；这仍是探索性、多组对照，不直接进入自动评分。</small></details>';
h+='<section class="card"><h3>特码投注热门号码，实际开在正码吗？</h3><table style="width:100%;font-size:11px"><tr><th>观察组</th><th>至少开1个正码／期数</th><th>平均中正码／6</th><th>同宽随机平均</th></tr>'+report.summaries.filter(x=>x.kind==='number').map(x=>'<tr><td>'+x.label+'</td><td>'+x.tests.filter(t=>t.normalHits.length).length+'/'+x.n+'</td><td>'+(x.meanNormal===null?'—':x.meanNormal.toFixed(2))+'</td><td>'+(6*x.count/49).toFixed(2)+'</td></tr>').join('')+'</table><small>只按6个正码核对，不把开正码算成中特。当前选中的榜单口径同样适用。</small></section>';h+=matchPanel117(report);h+=zodiacRelations(report);h+=attributePanel(report);
const bins=[[1,10],[11,20],[21,30],[31,40],[41,49]],ranked=report.items.map(r=>r.snapshot.numbers.indexOf(r.draw.t)+1);h+='<h4>开出特码落在哪个热度排名</h4><p>平均名次 '+(ranked.length?(ranked.reduce((s,n)=>s+n,0)/ranked.length).toFixed(1):'—')+'。名次越大，站内热度越低。</p><table style="width:100%;font-size:11px"><tr><th>排名段</th><th>实际次数</th><th>同宽随机期望次数</th></tr>'+bins.map(([a,b])=>'<tr><td>'+a+'—'+b+'</td><td>'+ranked.filter(n=>n>=a&&n<=b).length+'</td><td>'+(ranked.length*(b-a+1)/49).toFixed(1)+'</td></tr>').join('')+'</table>';
h+='<details id="bet71-months"><summary>按月总结</summary><table style="width:100%;font-size:11px"><tr><th>月份</th><th>热前5码中特</th><th>热前10码中特</th><th>热第1肖中特</th><th>热第1肖7球出现</th></tr>'+report.months.sort().reverse().map(m=>'<tr><td>'+m+'</td>'+['nh5','nh10','zh1'].map(id=>{const tests=report.summaries.find(s=>s.id===id).tests.filter(t=>t.date.startsWith(m));return '<td>'+tests.filter(t=>t.teHit).length+'/'+tests.length+'</td>';}).join('')+'<td>'+(()=>{const ts=report.summaries.find(s=>s.id==='zh1').tests.filter(t=>t.date.startsWith(m));return ts.filter(t=>t.flatHit).length+'/'+ts.length;})()+'</td></tr>').join('')+'</table></details>';
h+='<details id="bet71-periods"><summary>逐期核对明细（最近30条）</summary>'+report.items.slice(-30).reverse().map(r=>{const rank=r.snapshot.numbers.indexOf(r.draw.t)+1;return '<p style="font-size:11px">第'+r.period+'期 · '+esc(r.date)+' · '+r.resultSource+'<br>特 '+CandidateDisplay.pool([r.draw.t])+' · 热度第'+rank+'名 · 正码 '+CandidateDisplay.pool(r.draw.n)+'<br>该榜单网站更新 '+esc(r.snapshot.websiteUpdatedAt)+'；采集 '+date(r.snapshot.collectedAt)+'</p>';}).join('')+'</details>';
if(report.conflicts.length)h+='<details id="bet71-conflicts"><summary style="color:#b33434">手录与源站冲突 '+report.conflicts.length+'期 · 已退出统计</summary>'+report.conflicts.map(r=>'<p>第'+r.period+'期：本机 '+CandidateDisplay.pool((r.local?.n||[]).concat(r.local?.t||[]))+'；源站 '+CandidateDisplay.pool((r.remote?.n||[]).concat(r.remote?.t||[]))+'</p>').join('')+'</details>';
}
h+='</details><details id="bet71-logs"><summary>采集日志与状态</summary><p><a target="_blank" rel="noopener noreferrer" href="https://github.com/ligexiao0-ops/liuhecai/actions/workflows/betting-update71.yml">查看云任务</a></p>'+(manifest?.logs||[]).slice(0,10).map(l=>'<p style="font-size:11px">'+date(l.at)+' · '+esc(l.path)+' · '+esc(l.message)+'</p>').join('')+'<small>历史逐步补采，失败保留已采资料；遇拒绝或限流停止本轮，不绕过限制。</small></details></section>';box.innerHTML=h;
 const newPairPanel=box.querySelector('#bet-paired141');
 if(newPairPanel&&keptPairPanel?.dataset.pairScope141===newPairPanel.dataset.pairScope141)newPairPanel.replaceWith(keptPairPanel);
 const newRankPanel=box.querySelector('#rank-study125');
 if(newRankPanel&&keptRankPanel?.dataset.rankScope140===newRankPanel.dataset.rankScope140)newRankPanel.replaceWith(keptRankPanel);
 box.querySelectorAll('table').forEach((table,index)=>{if(table.parentElement.style.overflowX==='auto'||table.parentElement.classList?.contains('bet-grid134'))return;const wrap=document.createElement('div');wrap.style.cssText='overflow-x:auto;max-width:100%';wrap.setAttribute('data-scroll-key138',(table.closest('[id]')?.id||'bet-table')+'|'+index);table.before(wrap);wrap.appendChild(table);});window.PracticalActions?.refreshExclusions?.(box);
}
function show(){const state=window.PracticalActions?.captureView?.();try{return showCore138();}finally{window.PracticalActions?.restoreView?.(state);}}
document.addEventListener('click',async e=>{const page94=e.target.closest('[data-bet-period94],[data-bet-auto94]');if(page94){UP.te_betting_issue94=page94.hasAttribute('data-bet-auto94')?null:Number(page94.dataset.betPeriod94);snapshotIndex=-1;detailError='';saveData();render();return;}const quick88=e.target.closest('[data-bet-quick88]');if(quick88){UP.te_betting_analysis88=quick88.dataset.betQuick88;snapshotIndex=-1;saveData();render();return;}if(e.target.closest('[data-bet-live]')){e.preventDefault();loadLive();return;}if(e.target.closest('[data-bet-open]')){switchTab('betting');return;}if(e.target.closest('[data-bet-refresh]')){load(true);return;}const copyZ=e.target.closest('[data-bet-copy-z]'),copy=e.target.closest('[data-bet-copy]');if(copyZ||copy){const value=copyZ?copyZ.dataset.betCopyZ.split(',').join('、'):copy.dataset.betCopy.split(',').map(n=>fmt(+n)).join('，');try{await navigator.clipboard.writeText(value);showClickFeedback(copyZ?'已复制生肖':'已复制，请核对彩种与期号');}catch{const el=document.createElement('textarea');el.readOnly=true;el.value=value;el.style.cssText='width:100%;min-height:42px;';(copyZ||copy).insertAdjacentElement('afterend',el);el.focus();el.select();showClickFeedback('剪贴板不可用，已显示可长按复制的原值');}return;}const detail=e.target.closest('[data-bet-detail]');if(detail&&!detailBusy){const lot=CUR_LOT;detailBusy=true;try{const issue=detail.dataset.betDetail,data=await read(lot+'/'+issue+'.json',true);if(data.lot!==lot||!Array.isArray(data.snapshots))throw Error('快照彩种/格式不符');details.set(lot+'|'+issue,data);snapshotIndex=-1;detailIssue=issue;}catch(err){error=err.message;}finally{detailBusy=false;if(activeTab==='betting'&&lot===CUR_LOT)render();}}});
document.addEventListener('click',e=>{if(!e.target.closest('[data-bet-history109]'))return;const state=window.PracticalActions?.captureView?.();document.getElementById('bet71-top')?.scrollIntoView({block:'start'});});
document.addEventListener('change',e=>{if(e.target.matches('[data-bet-issue94]')){UP.te_betting_issue94=Number(e.target.value);snapshotIndex=-1;detailError='';saveData();render();return;}if(e.target.matches('[data-bet-mode88]')){UP.te_betting_analysis88=e.target.value;snapshotIndex=-1;saveData();render();return;}if(e.target.matches('[data-bet-view]')){UP.te_betting_view73=e.target.value;saveData();render();}if(e.target.matches('[data-bet-pref]')){UP['te_betting_'+e.target.dataset.betPref+'71']=e.target.value;saveData();render();}if(e.target.matches('[data-bet-snapshot]')){snapshotIndex=Number(e.target.value);render();}});
function safeShow(preserve=true,keptRankPanel,keptPairPanel){try{if(preserve)show();else showCore138(keptRankPanel,keptPairPanel);}catch(e){if(activeTab==='betting')document.getElementById('tabContent').innerHTML='<section class="card"><h3>投注大数据读取未完成</h3><p>'+esc(e.message)+'</p><button data-bet-refresh>重新读取云端资料</button></section>';}}
document.addEventListener('toggle',e=>{
 const el=e.target;
 if(el.id!=='bet-history-details139'||!el.isConnected)return;
 const key=el.dataset.betHistoryKey;
 if(!el.open){historyOpen156.delete(key);return;}
 if(!historyOpen156.has(key)){historyOpen156.add(key);render();}
},true);
document.addEventListener('change',e=>{
 const key=e.target.dataset.betArchiveDay;
 if(key){archiveDate156.set(key,e.target.value);render();}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&activeTab==='betting'&&Date.now()-lastFetch>120000)load(true);});
function init(){const base=window.render;window.render=function(){const state=activeTab==='betting'?window.PracticalActions?.captureView?.():null;const rankPanel=document.getElementById('rank-study125'),pairPanel=document.getElementById('bet-paired141');const r=base.apply(this,arguments);safeShow(false,rankPanel,pairPanel);window.PracticalActions?.restoreView?.(state);return r;};safeShow();setInterval(()=>{const time=new Date(Date.now()+28800000).toISOString().slice(11,16),gap=time>='21:00'&&time<'21:36'?60000:300000;if(activeTab==='betting'&&!document.hidden&&Date.now()-lastFetch>gap)load(true);},60*1000);}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
document.addEventListener('change',e=>{if(!e.target.matches('[data-bet-source103]'))return;UP.te_betting_source103=e.target.value;saveData();summaries.clear();details.clear();liveResults.clear();liveErrors.clear();manifest=null;error='';snapshotIndex=-1;detailIssue='';detailError='';render();});let hkCalendarRequest139=null;
function readHongKongCalendar139(){
 if(!hkCalendarRequest139){
  hkCalendarRequest139=fetch('automatic-sync-status.json',{cache:'no-store',signal:AbortSignal.timeout(6000)})
   .then(response=>response.ok?response.json():null)
   .then(status=>{if(status?.lot==='gc'&&status.status==='success')BettingSlots82.setHongKongDates(status.drawDates);})
   .catch(()=>{hkCalendarRequest139=null;});
 }
 return hkCalendarRequest139;
}
function expected139(period){return BettingSlots82.day(manualDay139(period))||BettingSlots82.expectedDay(CUR_LOT,period,+period===+NEXT?recordDay160(period):null);}
async function normalEvidence(lot,source,draws,target){
  const data=summaries.get(lot)||await read(lot+'/summary.json');
  if(data.lot!==lot||lot!==CUR_LOT||!Array.isArray(data.periods)||source!==sourceFor())throw Error('榜单来源已切换');
  const periods=data.periods.filter(p=>DrawCalendar160.validIssue(p.issue));
  const reports=BettingSlots82.reports(periods,draws,gz,BettingAnalysis71,{target,targetDay:expected139(target)}).filter(r=>['20:30','21:00'].includes(r.slot));
  const p=periods.find(p=>Number(p.issue)===issueOf(target));
  const slot=p?.timeSlots?.['21:00']?'21:00':p?.timeSlots?.['20:30']?'20:30':UP.te_betting_analysis88==='slot2030'?'20:30':'21:00';
  const d=expected139(target);
  const currentAt=time=>{
    const s=p?.timeSlots?.[time],delay=Date.parse(s?.collectedAt)-Date.parse(s?.scheduledAt);
    return s&&d===s.scheduledAt?.slice(0,10)&&BettingSlots82.observedOn(s,d)&&delay>=0&&delay<=60000&&!p.result&&!s.resultSeenAtCollection&&BettingAnalysis71.validRanks(s)&&(!winCurOff()&&target===NEXT)?s:null;
  };
  const currentEarly=currentAt('20:30'),currentLate=currentAt('21:00');
  return {reports,slot:currentLate?'21:00':currentEarly?'20:30':slot,current:currentLate||currentEarly,currentEarly,currentLate};
}
const rawStudies155=new Map();
function readDetail155(lot,source,issue,force=false){
 const key=lot+'|'+source+'|'+issue,old=rawStudies155.get(key);
 if(old?.pending||!force&&old&&Date.now()-old.at<120000)return old.pending||Promise.resolve(old.value);
 const reader=BettingReader78.create({fetch:window.fetch.bind(window),storage:null,local:false,source:()=>source});
 const record={at:Date.now(),value:old?.value};
 record.pending=reader.read(lot+'/'+issue+'.json').then(data=>{
  if(data.lot!==lot||Number(data.issue)!==Number(issue)||(data.sourceId||'A')!==source)throw Error('独立期档的彩种、来源或期号不符');
  const {research,...archive}=data;
  record.value={...archive,snapshots:(archive.snapshots||[]).map(({research150,...snapshot})=>snapshot)};return record.value;
 }).catch(()=>record.value||null).finally(()=>{record.pending=null;});
 rawStudies155.set(key,record);
 if(rawStudies155.size>6)rawStudies155.delete(rawStudies155.keys().next().value);
 return record.pending;
}
const studyCache126=new Map();
async function study125(lot,source,draws,target,{force=false}={}){
 const key=lot+'|'+source+'|'+target+'|'+JSON.stringify(draws.map(r=>[r.p,r.date||r.d,r.n,r.t]));const old=studyCache126.get(key);if(!force&&old&&Date.now()-old.at<120000)return old.promise;
 const promise=studyInner126(lot,source,draws,target,force);studyCache126.set(key,{at:Date.now(),promise});if(studyCache126.size>4)studyCache126.delete(studyCache126.keys().next().value);try{return await promise;}catch(e){if(studyCache126.get(key)?.promise===promise)studyCache126.delete(key);throw e;}
}
async function studyInner126(lot,source,draws,target,force){
  const reader=BettingReader78.create({fetch:window.fetch.bind(window),storage:null,local:false,source:()=>source});
  const data=await reader.read(lot+'/summary.json');
  if(data.lot!==lot||(data.sourceId||'A')!==source)throw Error('来源或彩种不符');
  const periods=(data.periods||[]).filter(p=>DrawCalendar160.validIssue(p.issue));
  const targetDay=BettingSlots82.expectedDay(lot,target,lot===CUR_LOT?recordDay160(target):null);
   const reports=BettingSlots82.reports(periods,draws,gz,BettingAnalysis71,{target,targetDay});
  const period=target&&periods.find(p=>Number(p.issue)===issueOf(target));
  const currentAt=time=>{const snap=period?.timeSlots?.[time],delay=Date.parse(snap?.collectedAt)-Date.parse(snap?.scheduledAt);
    return snap&&!period.result&&!snap.resultSeenAtCollection&&delay>=0&&delay<=60000&&snap.scheduledAt?.slice(0,10)===targetDay&&BettingSlots82.observedOn(snap,targetDay)&&BettingAnalysis71.validRanks(snap)?snap:null;};
  let changeEarly=null,changeLate=null;
  const raw=period?await readDetail155(lot,source,period.issue,force):null;
  const prior=periods.find(p=>Number(p.issue)===DrawCalendar160.previousIssue(issueOf(target),periods));
  const previousRaw=prior&&raw?.snapshots?.some(s=>s.captureKind==='change'&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16)>'21:00')?await readDetail155(lot,source,prior.issue):null;
  if(raw&&period&&!period.result)try{
    const observations=(raw.snapshots||[]).filter(s=>!s.resultSeenAtCollection&&s.collectedAt&&Date.parse(s.collectedAt)>0&&BettingSlots82.observedOn(s,targetDay)&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16)>='19:00'&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16)<='21:00').sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
    const clean=[];for(const snap of observations){const signature=JSON.stringify([snap.zodiacs,snap.flatZodiacs]);if(!clean.length||signature!==clean.at(-1).signature)clean.push({signature,snap});}
    if(clean.length>=2){changeEarly=clean.at(-2).snap;changeLate=clean.at(-1).snap;}
  }catch{}
  return {lot,sourceId:source,reports,periods,currentEarly:currentAt('20:30'),currentLate:currentAt('21:00'),changeEarly,changeLate,raw,previousRaw};
}
window.BettingData71={refresh:()=>load(true),fetchLatest:loadLive,show,normalEvidence,study125,readDetail155};
})();
