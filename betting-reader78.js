(function(root){'use strict';
const raw='https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/betting-data/',api='https://api.github.com/repos/ligexiao0-ops/liuhecai/contents/betting-data/';
function create({fetch:request,storage,local=false,source=()=>"A",now=()=>Date.now()}){const state={sources:{},failures:[],aErrors:{}};let preferred='raw';async function read(path){if(!/^(index\.json|(?:xa|gc)\/(?:summary|\d{7})\.json)$/.test(path))throw Error('资料路径不符');const key='public-betting78:'+path;let sources=local?[['local','betting-data/'+path]]:[['raw',raw+path],['api',api+path+'?ref=master'],['pages','betting-data/'+path]];if(preferred==='api')sources.sort((a,b)=>(a[0]==='api'?-1:b[0]==='api'?1:0));const errors=[];for(const [id,url]of sources){try{const r=await request(url+(url.includes('?')?'&':'?')+'t='+now(),{credentials:'omit',cache:'no-store',headers:id==='api'?{Accept:'application/vnd.github.raw+json'}:{},signal:AbortSignal.timeout(id==='raw'?5000:8000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(!data||typeof data!=='object'||data.type==='file')throw Error('未返回资料JSON');state.sources[path]=id;if(id==='api'||id==='raw')preferred=id;state.failures=errors;persistPublic(path,key,data);return data;}catch(e){errors.push(id+': '+(e.message||'网络读取失败'));}}try{const data=JSON.parse(storage?.getItem(key)||'null');if(data){state.sources[path]='saved';state.failures=errors;return data;}}catch{}state.failures=errors;throw Error('所有资料地址均读取失败（'+errors.join('；')+'）。未取得新数据，请检查网络后重试。');}const legacy=read;
function persistPublic(path,key,data){
 if(!storage||!(/index\.json$|\/summary\.json$/).test(path))return;
 try{
  const body=JSON.stringify(data);
  if(body.length>900000)return;
  if(storage.getItem(key)!==body)storage.setItem(key,body);
 }catch(e){}
}
async function readBArchive(path){
 if(!/^(index\.json|(?:xa|gc|la)\/(?:summary|\d{7})\.json)$/.test(path))throw Error('B站档案路径不符');
 const key='public-betting78:B:'+path,lot=path.includes('/')?path.split('/')[0]:null;
 const valid=data=>data?.sourceId==='B'&&(!lot||data.lot===lot);
 let error;
 for(const host of ['https://688638.top','https://network-check-production-92cd.up.railway.app']){
  try{
   const r=await request(host+'/api/betting/b-archive?path='+encodeURIComponent(path),
    {credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error('B站档案HTTP '+r.status);
   const data=await r.json();
   if(!valid(data))throw Error('B站彩种或来源标记不符');
   state.sources[path]='B';state.serverError='';
   persistPublic(path,key,data);
   return data;
  }catch(e){error=e;}
 }
 try{
  const data=JSON.parse(storage?.getItem(key)||'null');
  if(valid(data)){state.sources[path]='B-saved';state.serverError=error?.message||'B站连接未完成';return data;}
 }catch{}
 throw error||Error('B站档案未读取');
}
const mem=new Map(), hosts=['https://688638.top','https://network-check-production-92cd.up.railway.app'];
const issueOf=d=>Number(d?.latest?.issue)||Math.max(0,...(d?.periods||[]).map(p=>Number(p.issue)||0));
const validA=(path,d)=>!!d&&typeof d==='object'&&d.sourceId!=='B'&&(path==='index.json'?d.schemaVersion===1&&!!d.lots:path.endsWith('/summary.json')?d.schemaVersion===1&&d.lot===path.split('/')[0]&&Array.isArray(d.periods)&&(!d.latest||d.periods.some(p=>Number(p.issue)===Number(d.latest.issue))):d.lot===path.split('/')[0]&&Number(d.issue)===Number(path.match(/(\d{7})\.json$/)?.[1])&&Array.isArray(d.snapshots));
function order(a,b){return issueOf(a)-issueOf(b)||String(a?.updatedAt||'').localeCompare(String(b?.updatedAt||''));}
function merge(path,a,b){
 if(!a)return b;if(!b)return a;
 if(path==='index.json')return {...a,...b,lots:{...a.lots,...b.lots},logs:[...(b.logs||[]),...(a.logs||[])].slice(0,40)};
 if(!path.endsWith('/summary.json'))return b;
 if(order(a,b)>0)[a,b]=[b,a];
 const by=new Map((a.periods||[]).map(x=>[Number(x.issue),x]));
 for(const x of b.periods||[]){const o=by.get(Number(x.issue));by.set(Number(x.issue),{...o,...x,first:o?.first||x.first,retained:o?.retained||x.retained,result:x.result||o?.result,timeSlots:{...o?.timeSlots,...x.timeSlots}});}
 return {...a,...b,latest:b.latest||a.latest,periods:[...by.values()].sort((x,y)=>y.issue-x.issue)};
}
async function combined(path){
 if(source()==='B')return readBArchive(path);if(local)return legacy(path);
 if(!/^(index\.json|(?:xa|gc)\/(?:summary|\d{7})\.json)$/.test(path))throw Error('资料路径不符');
 const key='public-betting78:'+path,errors=[];let old=mem.get(path);
 if(!old)try{const c=JSON.parse(storage?.getItem(key)||'null');if(validA(path,c))old=c;}catch{}
 const isSummary=path.endsWith('/summary.json');
 const get=async base=>{const r=await request(base+'/api/betting/archive?path='+encodeURIComponent(path),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(isSummary?30000:18000)});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(!validA(path,d))throw Error('A站档案彩种／期号／来源不符');return d;};
 // Concurrent mirrors: return first valid response rather than wait for a broken mirror.
 let fresh;try{fresh=await Promise.any(hosts.map(base=>get(base).catch(e=>{errors.push(base+': '+e.message);throw e;})));}catch{}
 if(fresh){
  if(!old&&(/summary\.json$|index\.json$/.test(path)))try{const x=await legacy(path);if(validA(path,x))old=x;}catch{}
  // Keep older archives but never replace a fresher summary with stale server data.
  const stale=isSummary&&old&&order(old,fresh)>0,d=merge(path,old,fresh);
  state.serverError=stale?'服务器档案比已保存资料旧，本次未确认最新期':'';state.aErrors[path]=state.serverError;
  state.sources[path]=stale?'saved':'server';mem.set(path,d);persistPublic(path,key,d);return d;
 }
 state.serverError=errors.join('；')||'A站服务器未返回有效档案';state.aErrors[path]=state.serverError;let fallback;
 if(path==='xa/summary.json')try{const r=await request('betting-xa-fallback168.json?t='+now(),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});if(r.ok){const d=await r.json();if(validA(path,d))fallback=d;}}catch{}
 if(!fallback&&/^xa\/20263(?:63|64)\.json$/.test(path))try{const r=await request('betting-xa-fallback-detail168.json?t='+now(),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});if(r.ok){const d=(await r.json())[path.slice(3,-5)];if(validA(path,d))fallback=d;}}catch{}
 if(!fallback)try{const x=await legacy(path);if(validA(path,x))fallback=x;}catch(e){errors.push(e.message);}
 if(!old&&!fallback)throw Error('A站档案未读取：'+errors.join('；'));
 const d=merge(path,old,fallback);
 state.sources[path]=old&&(!fallback||order(old,fallback)>=0)?'saved':'legacy-stale';
 mem.set(path,d);persistPublic(path,key,d);return d;
}
return {read:combined,state};}
root.BettingReader78={create};if(typeof module!=='undefined')module.exports=root.BettingReader78;
})(typeof window==='undefined'?globalThis:window);
