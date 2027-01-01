(function(root){'use strict';
const API='https://api365.datakj.app/',SOURCE='https://img.www9tk.com/49/index.html',ANIMALS=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
function normalize(numbers,zodiacs,issue,type){
 const ns=numbers?.rows,zs=zodiacs?.data;
 if(!Array.isArray(ns)||ns.length!==49||!Array.isArray(zs)||zs.length!==12)throw Error('原站未返回完整49码和12肖，保留上次结果');
 const money=v=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0)throw Error('原站金额无效');return v;};
 if(ns.concat(zs).some(x=>Number(x.issue)!==issue||Number(x.type)!==type))throw Error('号码榜与生肖榜的彩种／期号不一致');
 const n=ns.map(x=>({n:Number(x.number),money:money(x.money)})),z=zs.map(x=>({z:x.zodiac,money:money(x.money)}));
 if(n.some(x=>!Number.isInteger(x.n)||x.n<1||x.n>49)||new Set(n.map(x=>x.n)).size!==49||new Set(z.map(x=>x.z)).size!==12||z.some(x=>!ANIMALS.includes(x.z)))throw Error('原站号码／生肖重复或越界');
 const times=new Set(ns.concat(zs).map(x=>x.updateTime));
 if(times.size!==1||typeof [...times][0]!=='string'||!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d$/.test([...times][0]))throw Error('号码榜和生肖榜更新时间不一致，请稍后重试');
 n.sort((a,b)=>b.money-a.money||a.n-b.n);z.sort((a,b)=>b.money-a.money||ANIMALS.indexOf(a.z)-ANIMALS.indexOf(b.z));
 const sums=Object.fromEntries(ANIMALS.map(a=>[a,0]));for(const x of n)sums[ANIMALS[(6-(x.n-1)%12+12)%12]]+=x.money;
 return {numbers:n,zodiacs:z,websiteUpdatedAt:[...times][0],zodiac2026Verified:String(issue).startsWith('2026')&&z.every(x=>Math.abs(sums[x.z]-x.money)<.01),resultSeenAtCollection:ns.some(x=>x.win!==null&&x.win!==undefined&&Number(x.win)>=0)};
}
function comparison(previous,current){
 if(!previous||!current)return null;
 const compare=(key,value)=>{
  const a=previous[key],b=current[key];
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return null;
  const id=row=>typeof row==='object'?row[value]:row,prior=new Map(a.map(row=>[id(row),row.money]));
  return {ranks:b.filter((row,i)=>id(row)!==id(a[i])).length,amounts:b.filter(row=>Number.isFinite(row.money)&&Number.isFinite(prior.get(id(row)))&&prior.get(id(row))!==row.money).length};
 };
 return {number:compare('numbers','n'),zodiac:compare('zodiacs','z'),
  sameClock:previous.websiteUpdatedAt===current.websiteUpdatedAt,previousAt:previous.collectedAt};
}
function readStatus(result){
 if(result.cached)return '本次复用刚完成的读取，请看实际读取时间。';
 const changes=result.comparison;
 if(!changes?.number||!changes.zodiac)return '已读取当时可见的源站榜单，暂无同一期对照。';
 const {number,zodiac}=changes;
 if(number.ranks||zodiac.ranks||number.amounts||zodiac.amounts)
  return (changes.sameClock?'原站标时相同，':'')+'与上次相比：号码变动 '+number.ranks+' 个名次，生肖变动 '+zodiac.ranks+' 个名次；金额变动 '+number.amounts+' 个号码、'+zodiac.amounts+' 个生肖。';
 return changes.sameClock?'已重新读取，榜单与上次相同。原站仍显示上述时间。':'已重新读取，原站标时更新，榜单内容与上次相同。';
}
function create({fetch:request,now=()=>Date.now()}={}){
 async function get(path){let r;try{r=await request(API+path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)});}catch(e){throw Error(e.name==='TimeoutError'?'连接原站超时；晚间已采记录不受影响':'无法连接原站公开接口（网络或跨域限制）；晚间已采记录不受影响');}if(!r.ok)throw Error('原站返回 HTTP '+r.status+'；未绕过访问限制');const d=await r.json();if(!d||typeof d!=='object'||Number(d.code??200)!==200)throw Error('原站接口返回失败状态');return d;}
 async function direct(lot){
  if(!['xa','gc'].includes(lot))throw Error('该原站仅有新澳与港彩');const type=lot==='xa'?1:2;
  const maximum=await get('HotBuyRank/maxIssue');const matches=maximum.data?.filter(x=>Number(x.type)===type);
  if(!Array.isArray(matches)||matches.length!==1)throw Error('原站未返回唯一的本彩最新期号');
  const m=matches[0],issue=Number(m.issue),period=Number(m.period);
  if(!Number.isSafeInteger(issue)||issue<2000001||issue>2100366||!Number.isInteger(period)||period<1||period>366||issue%1000!==period)throw Error('原站最新期号格式不符');
  const [numbers,zodiacs]=await Promise.all([get('HotBuyRank/list?pageNum=1&pageSize=100&type='+type+'&issue='+issue),get('HotBuyRank/zodiacRank?type='+type+'&issue='+issue)]);
  const snapshot=normalize(numbers,zodiacs,issue,type),collectedAt=new Date(now()).toISOString();
  return {lot,issue,period,sourcePage:SOURCE,sourceApi:API,collectedAt,persisted:false,snapshot:{...snapshot,collectedAt,id:'live-'+lot+'-'+issue+'-'+collectedAt}};
 }
 async function read(lot,source='A'){
  if(!['xa','gc','la'].includes(lot)||source==='A'&&lot==='la')throw Error('A站仅有新澳与港彩');
  let error;
  for(const base of ['https://network-check-production-92cd.up.railway.app','https://688638.top']){
   try{
    const endpoint=source==='B'?'b-latest':'latest';
    const r=await request(base+'/api/betting/'+endpoint+'?lot='+lot+'&fresh=1',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(25000)});
    const x=await r.json().catch(()=>({}));
    if(!r.ok){const failure=Error(x.error||'服务端 HTTP '+r.status);failure.status=r.status;failure.retryAt=x.retryAt;throw failure;}
    const usable=x.snapshot&&(x.snapshot.numbers?.length===49&&x.snapshot.zodiacs?.length===12||
      source==='B'&&x.snapshot.partial159&&(x.snapshot.numbers?.length>0||x.snapshot.zodiacs?.length>0));
    if(x.lot!==lot||source==='B'&&x.sourceId!=='B'||!usable||x.issue%1000!==x.period)throw Error('服务端榜单彩种、期号或数据不完整');
    return {...x,sourceId:source,transport:'server'};
   }catch(e){error=e;if([403,429].includes(e.status)||/原站.*(?:HTTP 403|HTTP 429)/.test(e.message))throw e;}
  }
  if(source==='B')throw Error('B站未取得完整新榜单：'+(error?.message||'服务不可用'));
  try{return {...await direct(lot),sourceId:'A',transport:'direct'};}
  catch(e){throw Error('服务器与原站直连均未取得新榜单：'+(error?.message||'服务不可用')+'；'+e.message);}
 }
 return {read};
}
function manualGroup(at){const ms=Date.parse(at);if(!Number.isFinite(ms))return null;const t=new Date(ms+28800000).toISOString().slice(11,16);if(t<'19:00'||t>='22:00')return null;return t.slice(0,2)+':'+(+t.slice(3)<30?'00':'30');}
const realBoard=s=>!s?.historicalRead&&s?.timestampPrecision!=='posthoc'&&Array.isArray(s?.numbers)&&s.numbers.length===49&&new Set(s.numbers.map(x=>x.n)).size===49&&s.numbers.every(x=>Number.isInteger(x.n)&&x.n>=1&&x.n<=49&&Number.isFinite(x.money)&&x.money>=0)&&s.numbers.some(x=>x.money>0)&&Array.isArray(s.zodiacs)&&s.zodiacs.length===12&&new Set(s.zodiacs.map(x=>x.z)).size===12&&s.zodiacs.every(x=>ANIMALS.includes(x.z)&&Number.isFinite(x.money)&&x.money>=0);
function manualObservation(result,now=Date.now()){const s=result?.snapshot,at=result?.collectedAt;if(!['xa','gc'].includes(result?.lot)||!['A','B'].includes(result?.sourceId)||result.cached||!Number.isInteger(result.issue)||result.issue%1000!==result.period||!realBoard(s)||!Number.isFinite(Date.parse(at))||Date.parse(at)>now||Date.parse(s.collectedAt)!==Date.parse(at))return null;return {lot:result.lot,source:result.sourceId,issue:result.issue,period:result.period,capturedAt:at,group:manualGroup(at),snapshot:{...s,manualCapture:true,scheduledAt:null},manualCapture:true};}
const manualKey=r=>[r.lot,r.source,r.issue,r.capturedAt].join('|');
function manualAppend(rows,result,now=Date.now()){const r=manualObservation(result,now);return r&&!rows.some(x=>manualKey(x)===manualKey(r))?[...rows,r]:rows;}
function earlierSnapshot(snapshots,current){const at=Date.parse(current?.collectedAt);return snapshots.filter(s=>realBoard(s)&&Date.parse(s.collectedAt)<at).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt))[0]||null;}
root.BettingLive85={create,normalize,comparison,readStatus,manualGroup,manualObservation,manualAppend,earlierSnapshot};if(typeof module!=='undefined')module.exports=root.BettingLive85;
})(typeof window==='undefined'?globalThis:window);
