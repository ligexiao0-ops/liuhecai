(function(root){'use strict';
const vault=root.RecordVault||(typeof require==='function'?require('./record-vault'):null);
const games=new Set(['te','z3','z2','z3in2','normal','lx','pt','tc']),fields=vault.fields,keys=new Set(['recordId','lot','sourcePeriod','targetPeriod','game','modelVersion','arm','strategy','action','label','source','savedAt','method','maxHits','minHits','sourceFingerprint','pool','broad','core','triples','normalPool','specialPool','values','retrospective','groups','sourceId','slot','exclusionPool','sourceKind','sourceMode','originDrawPeriod','referenceMode','manualReference','prospective137','generatedAt','validUntil','linkedBySize','empty','reason','search','clock','sourceData','historyPools','bettingPools','selectionParameters','activeMode','selected']);
const filterKey=k=>!fields.includes(k)&&/^(te_|zm3_|lx_|l2_|pt_|z2_|tc_|tailStudy|exactTripleMode|exactTailOnly|exclusionNegative|z3GroupDraft59|applied137_(?:modes|clock)$|intersectionDrafts$|practical_[a-z0-9_]+)/.test(k)&&!/(password|secret|token|api.?key)/i.test(k),filters=up=>Object.fromEntries(Object.entries(up).filter(([k])=>filterKey(k)));
const archiveKeys={
 fourSources166:['key','lot','source','url','targetPeriod','fields','capturedAt','preDraw','origin','raw'],
 imageMaterial165:['key','lot','targetPeriod','source','fields','verifiedAt','rawText','preDraw','origin'],
 intersectionHistory:['key','lot','targetPeriod','game','texts','sources','result','createdAt'],
 sourceIntersectionHistory:['key','lot','period','items','pool','savedAt'],
 sourceForecasts:['key','lot','source','url','title','period','game','kind','action','values','pool','capturedAt'],
 v1008_forecasts:['lot','sourcePeriod','targetPeriod','targetDate','generatedAt','algorithmVersion','z3_8','z3_13','lx6','evidence'],
 lucky_forecasts:['lot','sourcePeriod','targetPeriod','date','values','rule','savedAt'],
 actual_draw_trials:['id','lot','period','applyPeriod','mode','actual','at','seed','draws'],
 lx9_history:['lot','p','d','seq1','seq1_period','seq2','seq2_period','seq0','seq0_period','drawZ','newZ','s1Hit','s1HitPos','posMapHitCnt','confirmed'],
 z3l_history:['lot','p','d','poolTop','top3','top6','actualN','actualT','poolCnt','poolNums','top3Cnt','top3Nums','top6Cnt','top6Nums','quality','backfill'],
 lx5_history:['lot','p','d','main','alt1','alt2','actualZods','mainCnt','mainZods','alt1Cnt','alt1Zods','alt2Cnt','alt2Zods','bestCnt','bestSrc','backfill']
};
const plain=r=>r&&typeof r==='object'&&!Array.isArray(r);
const pick=(r,allowed)=>Object.fromEntries([...allowed].filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]]));
const ball=n=>Number.isInteger(n)&&n>=1&&n<=49,animal=z=>typeof z==='string'&&/^[鼠牛虎兔龙蛇马羊猴鸡狗猪]$/.test(z);
const anyBallOrAnimal=v=>ball(v)||animal(v);
const numberPool=(xs,test=ball)=>Array.isArray(xs)&&xs.length<=49&&xs.every(test)&&new Set(xs).size===xs.length;
const draw=r=>plain(r)&&numberPool(r.n)&&r.n.length===6&&ball(r.t)&&!r.n.includes(r.t);
function archived(field,record,lot){
 if(field==='fourSources166')return (root.FourSource166||(typeof require==='function'?require('./four-source166'):null)).validate(record,lot);
 if(field==='imageMaterial165')return (root.ImageMaterialAudit165||(typeof require==='function'?require('./image-material-audit165'):null)).validate(record,lot);
 if(!plain(record)||(record.lot===undefined?!['lx9_history','z3l_history','lx5_history'].includes(field):record.lot!==lot)||
  !Number.isInteger(vault.archivePeriod(record))||vault.archivePeriod(record)<1)throw Error('发现彩种、期号或格式有误的历史资料');
 if(field==='intersectionHistory'&&(!numberPool(record.result?.all,anyBallOrAnimal)||!Array.isArray(record.result?.sets)||
   record.result.sets.length<2||record.result.sets.length>3||!record.result.sets.every(xs=>numberPool(xs,anyBallOrAnimal))))throw Error('粘贴交集资料格式不正确');
 if(field==='sourceIntersectionHistory'&&(!numberPool(record.pool)||!Array.isArray(record.items)||
   !record.items.every(x=>plain(x)&&numberPool(x.pool))))throw Error('外部资料交集格式不正确');
 if(field==='sourceForecasts'&&!numberPool(record.pool,anyBallOrAnimal))throw Error('来源快照格式不正确');
 if(field==='v1008_forecasts'&&(![record.z3_8,record.z3_13].every(pool=>pool===undefined||numberPool(pool))||
   record.lx6!==undefined&&!numberPool(record.lx6,animal)))throw Error('旧版推荐号码或生肖格式不正确');
 if(field==='lucky_forecasts'&&!numberPool(record.values,animal))throw Error('幸运生肖记录格式不正确');
 if(field==='actual_draw_trials'&&(!/^[a-zA-Z0-9_-]+$/.test(record.id||'')||!Array.isArray(record.draws)||
   record.draws.length>7||!record.draws.every(draw)||record.actual!=null&&!draw(record.actual)))throw Error('随机对照记录格式不正确');
 if(field==='lx9_history'&&['seq0','seq1','seq2','drawZ','newZ'].some(k=>record[k]!=null&&!numberPool(record[k],animal)))throw Error('旧九肖记录格式不正确');
 if(field==='z3l_history'&&['poolTop','top3','top6','actualN','poolNums','top3Nums','top6Nums'].some(k=>record[k]!=null&&!numberPool(record[k])))throw Error('旧三中三记录格式不正确');
 if(field==='lx5_history'&&['main','alt1','alt2','actualZods','mainZods','alt1Zods','alt2Zods'].some(k=>record[k]!=null&&!numberPool(record[k],animal)))throw Error('旧连肖记录格式不正确');
 if(record.d!=null&&(!/^\d{1,2}\/\d{1,2}$/.test(record.d)&&!/^\d{4}-\d\d-\d\d$/.test(record.d)))throw Error('旧开奖日期格式不正确');
 return pick(record,archiveKeys[field]);
}
function prepare(data,lot,{allowEmpty=false,skipInvalidArchives=false}={}){
 if(!data||data.lot!==lot)throw Error('备份彩种不符，请先切换到对应彩种。');
 if(data.prefs!==undefined&&!plain(data.prefs))throw Error('筛选备份格式不正确。');
 const out={lot,prefs:filters(data.prefs||{})};
 for(const [k,v] of Object.entries(out.prefs)){
  if(/(_nums|_pool|_tails|_heads|_zods|_wx_multi|_wv_multi|_diffs|_hesums|_grp_limits|_group_limits)$/.test(k)&&!Array.isArray(v))throw Error('筛选集合必须为数组。');
  if(typeof UP!=='undefined'&&UP[k]!==undefined&&(Array.isArray(UP[k])!==Array.isArray(v)||!Array.isArray(v)&&typeof UP[k]!==typeof v))throw Error('筛选类型不匹配：'+k);
 }
 let total=0,skippedArchives=0;
 for(const field of fields){
  if(data[field]!==undefined&&!Array.isArray(data[field]))throw Error('备份记录格式不正确。');
  const records=data[field]||[];
  if(records.length>50000)throw Error('记录数量过大，请按彩种分开导入。');
  out[field]=records.map(r=>{
   if(archiveKeys[field]){
    try{return archived(field,r,lot);}catch(error){
     if(!skipInvalidArchives)throw error;
     skippedArchives++;
     return null;
    }
   }
   if(!plain(r)||r.lot!==lot||!games.has(r.game)||!Number.isInteger(r.targetPeriod)||r.targetPeriod<1)throw Error('发现彩种、期号或玩法不合法的记录');
   const test=['lx','pt'].includes(r.game)?animal:ball;
   if(!numberPool(r.pool,test)||!r.pool.length&&!(r.prospective137===true&&r.empty===true&&r.recordId))throw Error('发现无效号码／生肖；未导入任何内容。');
   if(r.groups!==undefined&&(!Array.isArray(r.groups)||!r.groups.every(g=>numberPool(g,test))))throw Error('原推荐分组格式不正确');
   if(r.linkedBySize!==undefined&&(!plain(r.linkedBySize)||Object.entries(r.linkedBySize).some(([size,groups])=>!['3','4','5'].includes(size)||!Array.isArray(groups)||groups.some(g=>!numberPool(g,animal)||g.length!==+size))))throw Error('连肖分组格式不正确');
   if(r.exclusionPool!==undefined&&!numberPool(r.exclusionPool))throw Error('累计正码排除号码格式不正确');
   return pick(r,keys);
  }).filter(Boolean);
  total+=out[field].length;
 }
 if(!allowEmpty&&!total&&!Object.keys(out.prefs).length)throw Error('文件没有可用的历史记录或筛选条件。');
 out.total=total;out.skippedArchives=skippedArchives;return out;
}
function payload(lot,up){
 return {backupVersion:3,lot,exportedAt:new Date().toISOString(),prefs:filters(up),
  ...Object.fromEntries(fields.map(field=>[field,up[field]||[]]))};
}

root.BackupTransfer={prepare,payload,filters};if(typeof module!=='undefined')module.exports=root.BackupTransfer;if(typeof document==='undefined')return;
let staged=null,importing=false;Object.defineProperty(root.BackupTransfer,'busy',{get:()=>importing});
function show(){const box=document.getElementById('record-vault-panel');if(!box||document.getElementById('backup-transfer63'))return;const el=document.createElement('div');el.id='backup-transfer63';el.innerHTML='<button type="button" data-backup-select>导入本彩备份</button><input type="file" accept="application/json,.json" id="backup-file63" hidden><label><input type="checkbox" id="backup-filters63">同时采用备份中的筛选（覆盖当前筛选）</label><p id="backup-preview63" style="font-size:11px">可导出／导入同彩种JSON备份；账号同步请使用上方☁面板。</p><button type="button" data-backup-apply hidden>确认合并历史</button>';box.appendChild(el);el.querySelector('[data-backup-select]').disabled=importing;el.querySelector('#backup-file63').disabled=importing;el.querySelector('#backup-filters63').disabled=importing;}
document.addEventListener('change',async e=>{if(e.target.id!=='backup-file63'||importing)return;staged=null;const file=e.target.files[0],lot=CUR_LOT,status=document.getElementById('backup-preview63'),button=document.querySelector('[data-backup-apply]');button.hidden=true;if(!file)return;try{if(file.size>10*1024*1024)throw Error('备份超过10MB，请按彩种分开导出。');const plan=prepare(JSON.parse(await file.text()),lot);if(CUR_LOT!==lot)throw Error('彩种已切换，请重新选择备份。');staged=plan;status.textContent='将合并'+plan.total+'条原记录，重复记录不重复计入；可采用'+Object.keys(plan.prefs).length+'项筛选。原始期号、版本和保存时间保持不变。';button.hidden=false;}catch(err){status.textContent=err.message;}});
document.addEventListener('click',async e=>{if(e.target.closest('[data-backup-select]'))document.getElementById('backup-file63').click();if(!e.target.closest('[data-backup-apply]'))return;const plan=staged;if(!plan||importing)return;importing=true;staged=null;e.target.disabled=true;document.getElementById('backup-file63').disabled=true;try{if(CUR_LOT!==plan.lot)throw Error('彩种已变化，请重新导入。');const up=UP,lot=CUR_LOT,y=scrollY,useFilters=document.getElementById('backup-filters63').checked;await RecordVault.persist(lot,up);if(CUR_LOT!==lot||UP!==up)throw Error('彩种已切换，未应用备份。');try{localStorage.setItem(LOTTERIES[lot].up_key+'_safe',JSON.stringify(RecordVault.preferences(lot,up)));}catch(err){}RecordVault.mergeHistory(up,plan);if(useFilters)Object.assign(up,plan.prefs);await RecordVault.persist(lot,up);staged=null;saveData();render();requestAnimationFrame(()=>scrollTo(0,y));showClickFeedback('已合并原记录'+(useFilters?'，并采用备份筛选':'，原筛选保持不变'));}catch(err){showClickFeedback(err.message);}finally{importing=false;document.querySelectorAll('#backup-transfer63 button,#backup-transfer63 input').forEach(el=>el.disabled=false);}});
const base=window.render;window.render=function(){const r=base.apply(this,arguments);show();return r;};show();
})(typeof window==='undefined'?globalThis:window);
