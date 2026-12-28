(function(root){'use strict';
const raw='https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/betting-data/',api='https://api.github.com/repos/ligexiao0-ops/liuhecai/contents/betting-data/';
function create({fetch:request,storage,local=false,source=()=>"A",now=()=>Date.now()}){const state={sources:{},failures:[]};let preferred='raw';async function read(path){if(!/^(index\.json|(?:xa|gc)\/(?:summary|\d{7})\.json)$/.test(path))throw Error('资料路径不符');const key='public-betting78:'+path;let sources=local?[['local','betting-data/'+path]]:[['raw',raw+path],['api',api+path+'?ref=master'],['pages','betting-data/'+path]];if(preferred==='api')sources.sort((a,b)=>(a[0]==='api'?-1:b[0]==='api'?1:0));const errors=[];for(const [id,url]of sources){try{const r=await request(url+(url.includes('?')?'&':'?')+'t='+now(),{credentials:'omit',cache:'no-store',headers:id==='api'?{Accept:'application/vnd.github.raw+json'}:{},signal:AbortSignal.timeout(id==='raw'?5000:8000)});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();if(!data||typeof data!=='object'||data.type==='file')throw Error('未返回资料JSON');state.sources[path]=id;if(id==='api'||id==='raw')preferred=id;state.failures=errors;persistPublic(path,key,data);return data;}catch(e){errors.push(id+': '+(e.message||'网络读取失败'));}}try{const data=JSON.parse(storage?.getItem(key)||'null');if(data){state.sources[path]='saved';state.failures=errors;return data;}}catch{}state.failures=errors;throw Error('所有资料地址均读取失败（'+errors.join('；')+'）。未取得新数据，请检查网络后重试。');}const legacy=read;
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
async function combined(path){if(source()==='B')return readBArchive(path);if(local)return legacy(path);let fresh;const serverErrors=[];for(const base of ['https://688638.top','https://network-check-production-92cd.up.railway.app']){try{const r=await request(base+'/api/betting/archive?path='+encodeURIComponent(path),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000)});if(r.ok){fresh=await r.json();break;}serverErrors.push('HTTP '+r.status);}catch(e){serverErrors.push(e.message);}}state.serverError=fresh?'':serverErrors.join('；');if(!fresh)return legacy(path);let old;try{old=JSON.parse(storage?.getItem('public-betting78:'+path)||'null');}catch{}if(!old){try{old=await legacy(path);}catch{}}if(path==='index.json'&&old){fresh={...old,...fresh,lots:{...old.lots,...fresh.lots},logs:[...(fresh.logs||[]),...(old.logs||[])].slice(0,40)};}else if(path.endsWith('/summary.json')&&old){const by=new Map((old.periods||[]).map(x=>[x.issue,x]));for(const x of fresh.periods||[])by.set(x.issue,{...by.get(x.issue),...x,first:by.get(x.issue)?.first||x.first,retained:by.get(x.issue)?.retained||x.retained,result:x.result||by.get(x.issue)?.result,timeSlots:{...by.get(x.issue)?.timeSlots,...x.timeSlots}});fresh={...fresh,periods:[...by.values()].sort((a,b)=>b.issue-a.issue)};if(old.latest?.issue>fresh.latest?.issue)fresh.latest=old.latest;}state.sources[path]='server';persistPublic(path,'public-betting78:'+path,fresh);return fresh;}return {read:combined,state};}
root.BettingReader78={create};if(typeof module!=='undefined')module.exports=root.BettingReader78;
})(typeof window==='undefined'?globalThis:window);
