(function(root){
'use strict';
const origins=['https://network-check-production-92cd.up.railway.app','https://688638.top'];
const rows=new Map();
const key=(lot,period,id)=>[lot,period,id].join('|');
const find=(lot,period)=>[...rows.entries()].filter(([k])=>k.startsWith(lot+'|'+period+'|')).map(([,v])=>v);
async function request(path,options,ask=fetch){
 let failure;
 for(const base of origins){
  let r;
  try{r=await ask(base+path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(options.timeout)});}
  catch(e){failure=e;continue;}
  if(r.status===404||r.status>=500&&options.timeout<15000){failure=Error('HTTP '+r.status);continue;}
  const data=await r.json();
  if(!r.ok)throw Error(data?.error||('HTTP '+r.status));
  return data;
 }
 throw failure||Error('采集服务暂未响应');
}
function memo(row,slot,period){
 if(!row||row.lot!==slot.lot||row.url!==slot.url||Number(row.period)!==Number(period)||!Array.isArray(row.entries)||
  row.entries.some(e=>e.lot!==slot.lot||Number(e.period)!==Number(period)))throw Error('采集资料的彩种或期号不一致');
 if(row.status==='read'||row.status==='stale'){
  rows.set(key(slot.lot,period,slot.id),row);
  if(rows.size>42)rows.delete(rows.keys().next().value);
 }
 return row;
}
async function read(slot,period){
 const q=new URLSearchParams({source:slot.id,lot:slot.lot,period});
 return memo(await request('/api/material/read?'+q,{timeout:48000}),slot,period);
}
async function refresh(lot,period){
 if(!['xa','la','gc'].includes(lot))return [];
 const q=new URLSearchParams({lot,period});
 const data=await request('/api/material/archive?'+q,{timeout:7000});
 if(data?.lot!==lot||+data.period!==+period||!Array.isArray(data.sources))throw Error('资料目录格式异常');
 for(const row of data.sources){
  const slot=root.SourceSlots.forLot(lot).find(s=>s.url===row.url);
  if(slot)memo(row,slot,period);
 }
 return find(lot,period);
}
root.MaterialSource152={read,refresh,find};
})(window);
