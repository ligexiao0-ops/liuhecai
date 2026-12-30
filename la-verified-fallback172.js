/* Only fills missing completed Old Macau draws corroborated by three history pages.
 * Does not replace records, mutate its inputs, update a database, or alter the
 * existing authoritative seed (which is also used by the administrative reset).
 */
(function(root){'use strict';
 const sources=Object.freeze([
  'https://yyaall49041.4901884gg.app:8450/trend?type=3',
  'https://zzyymm49304.4901995gg.app:8450/trend?type=3',
  'https://yyaaff018899.49018899gg.app:8450/trend?type=3'
 ]);
 const reference=Object.freeze([
  Object.freeze({p:362,d:'12/28',n:Object.freeze([47,12,6,2,34,49]),t:32}),
  Object.freeze({p:363,d:'12/29',n:Object.freeze([16,18,48,46,10,21]),t:49})
 ]);
 const dateOf=r=>typeof r?.d==='string'?(r.d.length===5?'2026-'+r.d.replace('/','-'):r.d.replaceAll('/','-')):'';
 const valid=r=>Number.isInteger(r?.p)&&Array.isArray(r.n)&&r.n.length===6&&new Set([...r.n,r.t]).size===7&&[...r.n,r.t].every(x=>Number.isInteger(x)&&x>=1&&x<=49);
 const same=(a,b)=>valid(a)&&a.p===b.p&&dateOf(a)===dateOf(b)&&a.t===b.t&&a.n.join(',')===b.n.join(',');
 const copy=r=>({p:r.p,d:r.d,n:r.n.slice(),t:r.t});
 function audit(lot,rows,blockedPeriods){
   const list=Array.isArray(rows)?rows:[];
   if(lot!=='la')return {rows:list,added:[],conflicts:[],status:'other-lot'};
   const blocked=new Set(blockedPeriods||[]),by=new Map(list.map(r=>[r.p,r]));
   const conflicts=reference.filter(r=>by.has(r.p)&&!same(by.get(r.p),r)).map(r=>r.p);
   if(conflicts.length)return {rows:list,added:[],conflicts,status:'existing-conflict'};
   const anchor=by.get(361);
   // A 361 anchor prevents a device with only the old 286-period seed from
   // skipping over dozens of absent records and pretending to be current.
   if(!valid(anchor)||dateOf(anchor)!=='2026-12-27')return {rows:list,added:[],conflicts:[],status:'missing-anchor'};
   const added=[];
   for(const r of reference){
     if(blocked.has(r.p)||!by.has(r.p-1))break;
     if(!by.has(r.p)){by.set(r.p,copy(r));added.push(r.p);}
   }
   return {rows:added.length?[...by.values()].sort((a,b)=>a.p-b.p):list,added,conflicts:[],status:added.length?'filled-missing':'unchanged'};
 }
 const api=Object.freeze({sources,reference,audit,merge:(lot,rows,blocked)=>audit(lot,rows,blocked).rows});
 root.OldMacauFallback172=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
