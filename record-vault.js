(function(root){'use strict';
const primaryFields=['practice_forecasts','practical_actions'];
const archiveFields=['intersectionHistory','sourceIntersectionHistory','sourceForecasts','v1008_forecasts',
 'lucky_forecasts','actual_draw_trials','lx9_history','z3l_history','lx5_history'];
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
function status(message){root.RecordVault.lastMessage=message;const el=document.getElementById('record-vault-status');if(el)el.textContent=message;}
async function persist(lot,up){const storageKey=scope(lot,up);const hydration=hydrations.get(up);if(hydration)await hydration;if(failedReads.has(up))return;compact(up);const data={lot,at:new Date().toISOString()};for(const f of fields)data[f]=(up[f]||[]).slice();let sig=JSON.stringify(fields.map(f=>data[f]));if(last.get(scope(lot,up))===sig)return;const item={up,data,sig};pending.set(storageKey,item);try{const db=await database();if(pending.get(storageKey)!==item)return;item.running=true;await new Promise((resolve,reject)=>{const tx=db.transaction('history','readwrite');const store=tx.objectStore('history'),existing=store.get(storageKey);existing.onsuccess=()=>{for(const f of fields)data[f]=mergeField(f,data[f],existing.result&&existing.result[f]);store.put(data,storageKey);};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});sig=JSON.stringify(fields.map(f=>data[f]));for(const f of fields)up[f]=mergeField(f,up[f],data[f]);last.set(storageKey,sig);if(typeof CUR_LOT!=='undefined'&&CUR_LOT===lot&&UP===up&&JSON.stringify(fields.map(f=>up[f]||[]))===sig){const cfg=LOTTERIES[lot];localStorage.setItem(cfg.up_key,JSON.stringify(localPrefs(up)));try{const safe=JSON.parse(localStorage.getItem(cfg.up_key+'_safe')||'{}');localStorage.setItem(cfg.up_key+'_safe',JSON.stringify(localPrefs(safe)));}catch(e){}status('历史已保存到本机独立记录库，可导出备份。');}if(pending.get(storageKey)===item)pending.delete(storageKey);}catch(e){if(pending.get(storageKey)===item)pending.delete(storageKey);status('独立记录库未保存成功；保留原本机记录，请导出备份。');console.warn('[record vault]',e);}}
function restore(lot,up){if(restored.has(up))return;restored.add(up);try{const backup=JSON.parse(localStorage.getItem(LOTTERIES[lot].up_key+'_safe')||'{}');recoverDrafts(lot,backup,false);mergeHistory(up,backup);}catch(e){}try{recoverDrafts(lot,up,scope(lot,up)===lot);}catch(e){}compact(up);const task=read(scope(lot,up)).then(data=>{let changed=false;for(const f of fields){const before=up[f]||[];up[f]=mergeField(f,up[f],data&&data[f]);changed=changed||JSON.stringify(before)!==JSON.stringify(up[f]);}if(changed&&CUR_LOT===lot&&UP===up&&window._appInited){status('已从独立记录库恢复历史；未补造原推荐。');render();}}).catch(e=>{failedReads.add(up);status('记录库读取失败，已暂停写入保护旧历史；请导出本机现有记录。');});hydrations.set(up,task);task.then(()=>{if(hydrations.get(up)===task)hydrations.delete(up);persist(lot,up);});}
function exportAll(){const payload=window.BackupTransfer?BackupTransfer.payload(CUR_LOT,UP):{lot:CUR_LOT,exportedAt:new Date().toISOString(),practice_forecasts:UP.practice_forecasts||[],practical_actions:UP.practical_actions||[]};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='三彩历史-'+CUR_LOT+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function preferences(lot,up){return last.get(scope(lot,up))===JSON.stringify(fields.map(f=>up[f]||[]))?localPrefs(up):up;}
root.RecordVault={fields,archiveFields,archivePeriod,compact,merge,mergeField,mergeHistory,recoverDrafts,persist,restore,exportAll,preferences,read,ready:up=>hydrations.get(up)||Promise.resolve(),lastMessage:'正在读取本机历史记录库。'};
if(typeof module!=='undefined')module.exports=root.RecordVault;
})(typeof window==='undefined'?globalThis:window);
