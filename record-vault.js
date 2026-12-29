(function(root){'use strict';
const primaryFields=['practice_forecasts','practical_actions'];
const archiveFields=['intersectionHistory','sourceIntersectionHistory','sourceForecasts','v1008_forecasts',
 'lucky_forecasts','actual_draw_trials','lx9_history','z3l_history','lx5_history','imageMaterial165','fourSources166'];
const fields=primaryFields.concat(archiveFields);
const drawHistoryFields=new Set(['lx9_history','z3l_history','lx5_history']);
const drop=new Set(['structure','reasons','support','score','pairSupport','joint','sample','tie','run','savedSnapshot']),restored=new WeakSet(),hydrations=new WeakMap(),failedReads=new WeakSet(),pending=new Map(),last=new Map();let dbPromise;
function compactRecord(r){const out={};for(const [k,v]of Object.entries(r||{}))if(!drop.has(k))out[k]=v;return out;}
function merge(a,b){
 const map=new Map();
 for(const r of (a||[]).concat(b||[])){
  if(!r||!Array.isArray(r.pool))continue;
  const c=compactRecord(r),key=r.recordId||JSON.stringify([r.lot,r.sourcePeriod,r.targetPeriod,r.game,r.modelVersion,r.arm,r.strategy,r.action,r.pool,r.savedAt,r.method]);
  const old=map.get(key);
  if(!old)map.set(key,c);
  else{
   const original=Date.parse(c.savedAt)<Date.parse(old.savedAt)?c:old;
   const extra=original===c?old:c;
   map.set(key,{...original,...Object.fromEntries(Object.entries(extra).filter(([name])=>original[name]===undefined))});
  }
 }
 return [...map.values()];
}
function archivePeriod(row){return Number(row?.targetPeriod??row?.period??row?.p);}
function mergeField(field,a,b){
 if(primaryFields.includes(field))return merge(a,b);
 const map=new Map();
 for(const row of (a||[]).concat(b||[])){
  if(!row||!Number.isInteger(archivePeriod(row))||archivePeriod(row)<1)continue;
  const key=drawHistoryFields.has(field)?String(row.p):field==='sourceIntersectionHistory'?JSON.stringify([row.lot,row.period,row.items,row.pool]):row.key||row.id||JSON.stringify([
   row.lot,archivePeriod(row),row.rule,row.algorithmVersion,row.generatedAt||row.savedAt||row.createdAt||row.at,
   row.game,row.pool,row.source,row.items,row.z3_8,row.lx6
  ]);
  const old=map.get(key);
  if(!old||field==='lx9_history'&&row.drawZ&&!old.drawZ||drawHistoryFields.has(field)&&old.backfill&&!row.backfill)map.set(key,row);
 }
 return [...map.values()].sort((a,b)=>archivePeriod(a)-archivePeriod(b));
}
function compact(up){
 for(const field of fields)if(Array.isArray(up[field]))up[field]=mergeField(field,up[field],[]);
 return up;
}
function mergeHistory(up,data){
 for(const field of fields)up[field]=mergeField(field,up[field],data?.[field]);
 return up;
}
function recoverDrafts(lot,up,legacy){
 const prefix='sancai-intersection:'+lot+'|',drafts=new Map(Object.entries(up.intersectionDrafts||{}));
 if(legacy)for(let i=0;i<localStorage.length;i++){
  const name=localStorage.key(i);
  if(!name?.startsWith(prefix))continue;
  try{
   const key=name.slice('sancai-intersection:'.length),value=JSON.parse(localStorage.getItem(name));
   if(!drafts.has(key)||value?.at>drafts.get(key)?.at)drafts.set(key,value);
  }catch{}
 }
 const recovered=[];
 for(const [key,draft] of drafts){
  const [draftLot,period]=key.split('|'),p=Number(period),result=draft?.result;
  if(draftLot!==lot||!Number.isInteger(p)||p<1||!Array.isArray(result?.all)||!Array.isArray(result?.sets)||result.sets.length<2||
   !Array.isArray(draft.drafts)||!Array.isArray(draft.sources)||!Number.isFinite(draft.at)||!Number.isFinite(new Date(draft.at).getTime()))continue;
  const id=JSON.stringify([lot,p,draft.game,result.sets,draft.sources]);
  recovered.push({key:id,lot,targetPeriod:p,game:draft.game,texts:draft.drafts,sources:draft.sources,result,createdAt:new Date(draft.at).toISOString()});
 }
 up.intersectionHistory=mergeField('intersectionHistory',up.intersectionHistory,recovered);
}
const scopes=new WeakMap();
function scope(lot,up){if(!scopes.has(up))scopes.set(up,root.PrivateSync&&root.PrivateSync.owner?root.PrivateSync.owner+':'+lot:lot);return scopes.get(up);}
function database(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const q=indexedDB.open('liuhecai-records-v61',1);q.onupgradeneeded=()=>q.result.createObjectStore('history');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});return dbPromise;}
async function read(lot){const db=await database();return new Promise((resolve,reject)=>{const q=db.transaction('history').objectStore('history').get(lot);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
function localPrefs(up){const x={...up,_recordVault61:true};for(const f of fields)delete x[f];return x;}
const queuedHistory=new WeakSet(),filterJobs=new Map();
function filterKey156(lot){return LOTTERIES[lot].up_key+'_filters_v156';}
function trimPublicCache156(){
 const keys=[];
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(key?.startsWith('public-betting78:'))keys.push(key);
 }
 keys.forEach(key=>localStorage.removeItem(key));
}
function writeFilters156(key,text){
 try{if(localStorage.getItem(key)!==text)localStorage.setItem(key,text);}
 catch(error){
  if(error?.name!=='QuotaExceededError')throw error;
  trimPublicCache156();
  localStorage.setItem(key,text);
 }
}
function applyPreferences(lot,up,key=LOTTERIES[lot].up_key){
 try{
  const saved=JSON.parse(localStorage.getItem(key+'_filters_v156')||'null');
  if(saved?.prefs&&Number(saved.at)>=Number(up._syncedAt||0))Object.assign(up,saved.prefs);
 }catch(e){}
}
function savePreferences(lot,up){
 const key=filterKey156(lot),storageKey='filters:'+scope(lot,up);
 const prefs=localPrefs(up),at=Number(up._syncedAt)||Date.now(),item={at,prefs};
 try{writeFilters156(key,JSON.stringify(item));}
 catch(e){
  status('筛选正在尝试保存到独立记录库。');
  if(typeof showClickFeedback==='function')showClickFeedback('本机缓存空间不足，正在保存到独立记录库');
 }
 filterJobs.set(storageKey,item);
 if(filterJobs.get(storageKey)===item)database().then(db=>{
  if(filterJobs.get(storageKey)!==item)return;
  const tx=db.transaction('history','readwrite');
  const store=tx.objectStore('history'),request=store.get(storageKey);
  request.onsuccess=()=>{if(Number(request.result?.at||0)<=at)store.put(item,storageKey);};
  tx.oncomplete=()=>{if(filterJobs.get(storageKey)===item)filterJobs.delete(storageKey);};
  tx.onerror=()=>{if(filterJobs.get(storageKey)===item)filterJobs.delete(storageKey);};
 }).catch(e=>{if(filterJobs.get(storageKey)===item)filterJobs.delete(storageKey);});
}
function scheduleHistory(lot,up){
 if(queuedHistory.has(up))return;
 queuedHistory.add(up);
 queueMicrotask(()=>{if(queuedHistory.delete(up))persist(lot,up);});
}
function status(message){root.RecordVault.lastMessage=message;const el=document.getElementById('record-vault-status');if(el)el.textContent=message;}
async function persist(lot,up){
 queuedHistory.delete(up);
 const storageKey=scope(lot,up),hydration=hydrations.get(up);
 if(hydration)await hydration;
 if(failedReads.has(up))return;
 const data={lot,at:new Date().toISOString()};
 for(const f of fields)data[f]=mergeField(f,up[f],[]);
 const signature=JSON.stringify(fields.map(f=>data[f]));
 if(last.get(storageKey)===signature)return;
 const item={data};pending.set(storageKey,item);
 try{
  const db=await database();
  if(pending.get(storageKey)!==item)return;
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('history','readwrite'),store=tx.objectStore('history'),existing=store.get(storageKey);
   existing.onsuccess=()=>{
    for(const f of fields)data[f]=mergeField(f,data[f],existing.result?.[f]);
    store.put(data,storageKey);
   };
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  for(const f of fields)up[f]=mergeField(f,up[f],data[f]);
  last.set(storageKey,JSON.stringify(fields.map(f=>data[f])));
  if(typeof CUR_LOT!=='undefined'&&CUR_LOT===lot&&UP===up){
   const cfg=LOTTERIES[lot];
   try{
    // Legacy inline histories are trimmed only after the IndexedDB transaction commits.
    const legacy=JSON.parse(localStorage.getItem(cfg.up_key)||'{}');
    if(fields.some(f=>Array.isArray(legacy[f])))localStorage.setItem(cfg.up_key,JSON.stringify(localPrefs(legacy)));
    const safe=JSON.parse(localStorage.getItem(cfg.up_key+'_safe')||'{}');
    if(fields.some(f=>Array.isArray(safe[f])))localStorage.setItem(cfg.up_key+'_safe',JSON.stringify(localPrefs(safe)));
   }catch(e){}
   status('历史已保存到本机独立记录库，可导出备份。');
  }
 }catch(e){status('独立记录库未保存成功；本次内存中的历史可导出。');console.warn('[record vault]',e);}
 finally{if(pending.get(storageKey)===item)pending.delete(storageKey);}
}
function restore(lot,up){if(restored.has(up))return;restored.add(up);try{const backup=JSON.parse(localStorage.getItem(LOTTERIES[lot].up_key+'_safe')||'{}');recoverDrafts(lot,backup,false);mergeHistory(up,backup);}catch(e){}try{recoverDrafts(lot,up,scope(lot,up)===lot);}catch(e){}compact(up);const storageKey=scope(lot,up);
 const task=Promise.all([read(storageKey),read('filters:'+storageKey).catch(()=>null)]).then(([data,saved])=>{
 let changed=false;
 if(saved?.prefs&&Number(saved.at)>Number(up._syncedAt||0)){Object.assign(up,saved.prefs);changed=true;}for(const f of fields){const before=up[f]||[];up[f]=mergeField(f,up[f],data&&data[f]);changed=changed||JSON.stringify(before)!==JSON.stringify(up[f]);}if(changed&&CUR_LOT===lot&&UP===up&&window._appInited){status('已从独立记录库恢复历史；未补造原推荐。');render();}}).catch(e=>{failedReads.add(up);status('记录库读取失败，已暂停写入保护旧历史；请导出本机现有记录。');});hydrations.set(up,task);task.then(()=>{if(hydrations.get(up)===task)hydrations.delete(up);persist(lot,up);});}
function exportAll(){const payload=window.BackupTransfer?BackupTransfer.payload(CUR_LOT,UP):{lot:CUR_LOT,exportedAt:new Date().toISOString(),practice_forecasts:UP.practice_forecasts||[],practical_actions:UP.practical_actions||[]};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='三彩历史-'+CUR_LOT+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function preferences(lot,up){return last.get(scope(lot,up))===JSON.stringify(fields.map(f=>up[f]||[]))?localPrefs(up):up;}
root.RecordVault={fields,archiveFields,archivePeriod,compact,localPrefs,applyPreferences,savePreferences,scheduleHistory,merge,mergeField,mergeHistory,recoverDrafts,persist,restore,exportAll,preferences,read,ready:up=>hydrations.get(up)||Promise.resolve(),lastMessage:'正在读取本机历史记录库。'};
if(typeof module!=='undefined')module.exports=root.RecordVault;
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&typeof UP!=='undefined'&&typeof CUR_LOT!=='undefined'&&queuedHistory.has(UP))persist(CUR_LOT,UP);
});
})(typeof window==='undefined'?globalThis:window);
