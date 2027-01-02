(function(root){'use strict';
const URL='https://yyaaff018899.49018899gg.app:8450/ok.html',KEY='third-heat172-local',archiveURL='third-heat-archive172.json',REMOTE_KEY='third-heat172-verified-cache';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>String(n).padStart(2,'0'),date=s=>new Date(s).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
const PRIVATE_READER="https://s3-archive-reader.vercel.app/api/archive";
let privateRecords=[],privateTests=[],privateOwner=null,privateAuthId=null,privateAuthReady=false,privateEpoch=0,privatePollAt=0,privatePollIssue=null,privatePolling=false,privateStatus="登录现有云端账号后可读取独立私有档案。";
let remote=[],storage=[],message={},selectedKeys={},selectedIssues={},busy={},pollAt=0,polling=false;
const manualOperations={};
function operationText(lot){const o=manualOperations[lot];return o?'最后操作：'+date(o.startedAt)+' · '+o.label+' · '+(o.finishedAt?'完成 '+date(o.finishedAt)+' · '+o.result:'正在执行…'):'尚未手动操作；点击后显示这次读取或保存结果。';}
function operationPanel(lot){return '<p data-third172-opstatus="'+E(lot)+'" role="status" aria-live="polite" style="font-size:12px;margin:6px 0;color:#155b75;font-weight:600;overflow-wrap:anywhere">'+E(operationText(lot))+'</p>';}
function updateOperation(lot){for(const e of root.document?.querySelectorAll?.('[data-third172-opstatus]')||[]){if(e.dataset.third172Opstatus===lot)e.textContent=operationText(lot);}}
try{storage=JSON.parse(root.localStorage?.getItem(KEY)||'[]');if(!Array.isArray(storage))storage=[];}catch{storage=[];}
function valid(r){return r&&r.lot==='xa'&&r.source==='S3'&&Number.isInteger(r.issue)&&r.issue>=2025001&&r.issue%1000>=1&&r.issue%1000<=366&&Number.isFinite(Date.parse(r.capturedAt))&&Array.isArray(r.numbers)&&r.numbers.length===49&&new Set(r.numbers.map(x=>x.n)).size===49&&r.numbers.every((x,i)=>Number.isInteger(x.n)&&x.n>=1&&x.n<=49&&Number.isSafeInteger(x.money)&&x.money>=0&&(!i||x.money<=r.numbers[i-1].money))&&r.numbers.some(x=>x.money>0);}
try{const cached=JSON.parse(root.localStorage?.getItem(REMOTE_KEY)||'[]');if(Array.isArray(cached))remote=cached.filter(valid);}catch{}
function k(r){return r.lot+'|'+r.issue+'|'+r.capturedAt+'|'+r.numbers.map(x=>x.n+':'+x.money).join(',');}
function list(lot,staticRows=[]){const map=new Map();for(const r of [...staticRows,...remote,...storage,...(privateOwner&&privateOwner===privateAuthId?privateRecords:[])])if(valid(r)&&r.lot===lot)map.set(k(r),r);return [...map.values()].sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));}
function selected(lot,rows){const issue=selectedIssues[lot]||currentIssue(),filtered=issue?rows.filter(r=>r.issue===issue):[];return filtered.find(r=>k(r)===selectedKeys[lot])||filtered[0]||null;}
function parseText(raw,{issue,lot='xa',now=Date.now(),manual=false}={}){
 if(lot!=='xa')throw Error('目前仅核验了中彩网新澳榜，其他彩种不可套用。');
 let s=String(raw||'').normalize('NFKC');
 const m=[...s.matchAll(/特码热度排行榜\s*\(\s*(20\d{2}\d{3})\s*期\s*\)/g)];
 if(m.length!==1)throw Error('需要完整的“特码热度排行榜(年期号)”标题；未读取或期号不唯一。');
 const sourceIssue=Number(m[0][1]);if(issue!=null&&sourceIssue!==Number(issue))throw Error('原站期号 '+m[0][1]+' 与指定期号 '+issue+' 不符，未保存。');issue=sourceIssue;
 const tail=s.slice(m[0].index+m[0][0].length);
 const clock=tail.match(/^\s*(\d{2}:\d{2}:\d{2})/),rows=[...tail.matchAll(/第\s*(\d{1,2})\s*名\s+(\d{1,2})\s+([\d,]+)(?=\s|$)/g)];
 if(rows.length!==49||rows.some((r,i)=>+r[1]!==i+1))throw Error('缺少49个连续名次，未保存。');
 const rec={lot,source:'S3',sourceName:'中彩网',issue:Number(issue),capturedAt:new Date(now).toISOString(),capturePrecision:'second',pageClock:clock?.[1]||null,sourceUpdatedAt:null,resultSeenAtCollection:null,numbers:rows.map(r=>({n:+r[2],money:+r[3].replaceAll(',','')})),note:manual?'用户手动导入，录入时间不是原始采集证明；不能计入开奖前真实统计。':'直接读取可见原文；实际采集时间不代表源更新时间。',manualImport:manual,sourceURL:URL};
 if(!valid(rec))throw Error('49码重复、越界、金额无效或名次未按热度排列。');
 return rec;
}
function parseDocument(doc,options){
 const widget=doc.querySelector('.hot-buy-rank-random .cc-rank-widget'),active=doc.querySelector('.hot-buy-rank-random .filter-bar .tab.active');
 if(!widget||active?.textContent.trim()!=='特码热度')throw Error('页面没有已显示的特码热度排行榜，可能是跨域或原站访问验证。');
 const h=widget.querySelector('.cc-photo-title')?.textContent,clock=widget.querySelector('.cc-photo-time')?.textContent;
 if(!h||!doc.body.textContent.includes('新澳门六合彩'))throw Error('不能确认新澳彩种或榜单期号。');
 const raw=[h,clock,...[...widget.querySelectorAll('.cc-special-item')].flatMap(row=>['.cc-special-rank','.cc-special-ball','.cc-special-amount'].map(q=>row.querySelector(q)?.textContent.trim()||''))].join('\n');
 return parseText(raw,options);
}
function save(r){if(!valid(r))throw Error('无效留档');const next=storage.slice();if(!next.some(x=>k(x)===k(r)))next.push(r);root.localStorage.setItem(KEY,JSON.stringify(next));storage=next;return r;}
function systemIssue(){try{const v=root.FourSourceUI166?.currentTarget91?.('xa')||DrawCalendar160.issue(NEXT);return DrawCalendar160.validIssue(v)?v:null;}catch{return null;}}
function currentIssue(){const sys=systemIssue(),today=dayKey(new Date().toISOString()),rows=list('xa',root.MoneyHistory170Data?.thirdSnapshots||[]);const latest=rows.find(r=>r.resultSeenAtCollection===false&&!r.manualImport&&!r.manualCapture&&dayKey(r.capturedAt)===today)?.issue||null;const observed=root.ThirdHeatCategories191?.latestObserved?.(),category=observed&&dayKey(observed.observedAt)===today?observed.issue:null;return [sys,latest,category].filter(Boolean).sort((a,b)=>b-a)[0]||null;}
function archiveIssue(lot='xa'){return selectedIssues[lot]||currentIssue();}
function redraw(){try{if(typeof render==='function')render();}catch{}}
const fixedSlots=['19:00','19:30','20:00','20:30','21:00','21:30'];
const dayKey=s=>new Date(Date.parse(s)+8*3600000).toISOString().slice(0,10);
const timeKey=s=>new Date(Date.parse(s)+8*3600000).toISOString().slice(11,19);
const cash=v=>Number(v).toLocaleString('zh-CN');
function manualGroup172(at){const t=timeKey(at).slice(0,5);if(t<'19:00'||t>='22:00')return null;return t.slice(0,2)+':'+(+t.slice(3)<30?'00':'30');}
const sig=r=>r.numbers.map(x=>x.n+':'+x.money).join(',');
function compareRows(lot,rows,chosen){
 if(lot!=='xa'||!chosen)return [];
 const issue=chosen.issue,day=dayKey(chosen.capturedAt);
 const eligible=rows.filter(r=>valid(r)&&r.issue===issue&&dayKey(r.capturedAt)===day&&r.resultSeenAtCollection===false&&!r.manualImport&&!r.manualCapture).sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));
 return fixedSlots.map(slot=>{const exact=eligible.find(r=>r.scheduledSlot===slot);const supplement=eligible.find(r=>!r.scheduledSlot&&manualGroup172(r.capturedAt)===slot);return {slot,rec:exact||supplement||null,supplement:!exact&&!!supplement};});
}
function comparePanel(lot,rows,chosen){
 const slots=compareRows(lot,rows,chosen);if(!slots.length)return '';
 const base=slots.find(x=>x.slot==='21:00')?.rec||null;
 const available=slots.filter(x=>x.rec);let prev=null;
 const card=slots.map(({slot,rec,supplement})=>{
  if(!rec)return '<th data-third176-slot="'+slot+'"><b>'+slot+'</b><br><small>暂无已留档</small></th>';
  const before=prev,same=before&&sig(before)===sig(rec);prev=rec;
  return '<th data-third176-slot="'+slot+'"><b>'+slot+'</b><br><small>实采 '+E(timeKey(rec.capturedAt))+(supplement?' · 本时段补采':' · 准点')+(before?'<br>对比 '+E(timeKey(before.capturedAt)):'')+'</small><br><span style="color:#176c52">49/49</span> · '+(same?'与前档相同':'已留档')+'<br><small>总量 '+cash(rec.numbers.reduce((a,x)=>a+x.money,0))+'</small></th>';
 }).join('');
 let h='<section id="third-heat-compare176" style="background:#edf6fa;padding:9px;border-radius:9px;margin:9px 0"><b>🕘 中彩网 · '+E(chosen.issue)+'期 · 特码排名时间表（北京时间）</b><p style="font-size:12px">共 '+available.length+'/6 个时段；每一列优先准点档，缺档则显示该半小时内最近的真实补采，左右滑动即可对比。原值相同也独立留档。↑升／↓降表示同一号码比左侧相邻时点的名次变化；持平为名次不变，缺档不推算。</p>';
 if(!available.length)return h+'<div class="bet-grid134"><table><thead><tr><th>名次</th>'+card+'</tr></thead></table></div></section>';
 const th='<th style="white-space:nowrap">项目</th>'+slots.map(s=>'<th style="white-space:nowrap">'+s.slot+'</th>').join('');
 const style='style="font-size:11px;min-width:690px;width:100%;background:#fff"';
 const ball=n=>root.MoneyHistory170?.drawBall(n)||fmt(n);
 h+='<div id="third-ranking-horizontal176" class="bet-grid134" tabindex="0" aria-label="第三站各时点排名"><table '+style+'><thead><tr><th>名次</th>'+card+'</tr></thead><tbody>'+Array.from({length:49},(_,i)=>i).map(i=>'<tr><th>'+(i+1)+'</th>'+slots.map(({rec},j)=>{const x=rec?.numbers[i];if(!x)return '<td>—</td>';const day=dayKey(rec.capturedAt),z=root.DrawCalendar160?.zodiacFor(x.n,day)||'—',el=root.MoneyAudit169?.element(x.n,day)||'—';const before=slots.slice(0,j).reverse().find(x=>x.rec)?.rec||null,prevIndex=before?before.numbers.findIndex(y=>y.n===x.n):-1,move=prevIndex<0?null:prevIndex-i,change=move===null?'—':move===0?'持平':move>0?'↑'+move:'↓'+(-move),color=move===null||move===0?'#6b7683':move>0?'#08775c':'#b33d3d';return '<td style="white-space:nowrap;text-align:center">'+ball(x.n)+' <span>'+E(z)+' · '+E(el)+'</span> <small data-third-move="'+(move===null?'unknown':move)+'" style="color:'+color+'">'+change+'</small><br><small>'+cash(x.money)+'</small></td>';}).join('')+'</tr>').join('')+'</tbody></table></div>';
 const data=slots.map(x=>x.rec&&root.MoneyAudit169?.groups(x.rec,dayKey(x.rec.capturedAt)));
 const baseData=base&&root.MoneyAudit169?.groups(base,dayKey(base.capturedAt));
 let v='';
 for(let i=0;i<8;i++){
  const names=[...new Set(data.flatMap(x=>x?x.result[i].map(g=>g.key):[]))];
  if(!names.length)continue;
  for(const label of names){
   const b=baseData?.result[i].find(g=>g.key===label);
   v+='<tr><th style="text-align:left;white-space:nowrap">'+E(root.MoneyAudit169.names[i]+' · '+label)+'</th>'+data.map((x,j)=>{const m=x?.result[i].find(g=>g.key===label);if(!m)return '<td>—</td>';const d=b?(m.share-b.share)*100:null;const delta=d==null?'':Math.abs(d)<0.005?' · →0.00':d>0?' · ↑'+d.toFixed(2):' · ↓'+Math.abs(d).toFixed(2);return '<td style="white-space:nowrap;color:'+(d==null||Math.abs(d)<0.005?'#333':d>0?'#16734b':'#b23b3b')+'">'+(m.share*100).toFixed(2)+'%'+delta+'</td>';}).join('')+'</tr>';
  }
 }
 h+='<p style="font-size:11px">'+(base?'已取得21:00参考；箭头为相对21:00的占比差（百分点）。':'21:00参考暂未留档，先并排显示各时点真实占比。')+'</p><details open><summary>属性金额占比逐时点对照</summary><div style="overflow-x:auto"><table '+style+'><thead><tr>'+th+'</tr></thead><tbody>'+v+'</tbody></table></div></details>';
 return h+'</section>';
}
function manualCompare(lot,rows,chosen){
 if(lot!=='xa'||!chosen)return '';
 const all=rows.filter(r=>r.issue===chosen.issue&&dayKey(r.capturedAt)===dayKey(chosen.capturedAt)).slice().sort((a,b)=>Date.parse(a.capturedAt)-Date.parse(b.capturedAt));
 const extra=all.filter(r=>!r.scheduledSlot||r.manualImport||r.resultSeenAtCollection!==false);
 if(!extra.length)return '';
 const kind=r=>r.manualImport?'手工原文':r.scheduledSlot&&r.resultSeenAtCollection===false?'准点档':r.manualCapture?'手动实读':'非固定实采';
 const headers=all.map((r,j)=>'<th style="white-space:nowrap" data-third178-manual-time="'+E(timeKey(r.capturedAt))+'">'+E(timeKey(r.capturedAt))+'<br><small>'+E(kind(r))+(!r.scheduledSlot?'<br>时段 '+E(manualGroup172(r.capturedAt)||'非晚间时段'):'')+(j?'<br>对比 '+E(timeKey(all[j-1].capturedAt)):'')+'</small><br><small>'+ (j&&sig(r)===sig(all[j-1])?'与前档相同':'49/49')+'</small></th>').join('');
 const ball=n=>root.MoneyHistory170?.drawBall(n)||fmt(n);
 return '<details open id="third178-manual-compare"><summary><b>全部实采时点与手动采集对比 · '+E(chosen.issue)+'期 · '+all.length+'份</b></summary><p style="font-size:12px">按实际保存时间排序，含非固定时点；手动实读和手工原文是本机记录，不替代自动准点档或作为已验证开奖前样本。重复观察也保留。左右滑动可看升降。</p><div class="bet-grid134" style="overflow-x:auto"><table style="font-size:11px;min-width:'+Math.max(500,all.length*110)+'px;background:#fff"><thead><tr><th>名次</th>'+headers+'</tr></thead><tbody>'+Array.from({length:49},(_,i)=>'<tr><th>'+(i+1)+'</th>'+all.map((r,j)=>{const x=r.numbers[i],before=j?all[j-1].numbers.findIndex(y=>y.n===x.n):-1,move=before<0?null:before-i,change=move===null?'—':move===0?'持平':move>0?'↑'+move:'↓'+(-move),color=move===null||move===0?'#6b7683':move>0?'#08775c':'#b33d3d';return '<td style="white-space:nowrap;text-align:center">'+ball(x.n)+' <small data-third178-manual-move="'+(move===null?'unknown':move)+'" style="color:'+color+'">'+change+'</small><br><small>'+cash(x.money)+'</small></td>';}).join('')+'</tr>').join('')+'</tbody></table></div></details>';
}
function clearPrivate(next){if(next!==privateAuthId){privateEpoch++;privateAuthId=next;privateOwner=null;privateRecords=[];privateTests=[];privatePollAt=0;privatePollIssue=null;privateStatus=next?'已登录，等待读取私有档案。':'请在“☁ 账号与跨设备同步”登录现有云端账号。';return true;}return false;}
function authClient(){try{return typeof sb!=='undefined'&&sb&&sb.auth?sb.auth:null;}catch{return null;}}
function watchPrivate(){if(privateAuthReady)return;const auth=authClient();if(!auth)return;privateAuthReady=true;auth.onAuthStateChange?.((event,session)=>{if(clearPrivate(session?.user?.id||null))setTimeout(redraw,0);});}
function privateConvert(r,issue){if(!r||r.schema!==1||r.scope!=='live-snapshot'||r.lottery!=='XA'||Number(r.issue)!==issue||r.source!==URL||r.preDrawUnverified!==false||r.resultSeenAtCollection!==false||typeof r.id!=='string'||!/^[0-9a-f]{64}$/.test(r.id)||!Array.isArray(r.rows)||r.rows.some((x,i)=>!Array.isArray(x)||x.length!==3||x[0]!==i+1))return null;const rec={lot:'xa',source:'S3',sourceName:'中彩网',issue,capturedAt:r.observedAt,capturePrecision:'second',pageClock:r.sourceClock,sourceUpdatedAt:null,resultSeenAtCollection:false,scheduledSlot:r.slot||null,numbers:r.rows.map(x=>({n:x[1],money:x[2]})),sourceURL:URL,privateArchive:true,archiveId:r.id,note:'独立存档 · 实际采集时间，不代表源站更新时间。'};if(!valid(rec)||rec.scheduledSlot&&(!fixedSlots.includes(rec.scheduledSlot)||rec.scheduledSlot!==timeKey(rec.capturedAt).slice(0,5)))return null;return rec;}
async function privateRead(url,headers){
 let last;
 for(let attempt=0;attempt<2;attempt++){
  try{return await fetch(url,{method:'GET',credentials:'omit',headers,cache:'no-store',signal:AbortSignal.timeout(attempt?24000:30000)});}
  catch(e){last=e;if(e?.name!=='TimeoutError'&&e?.name!=='AbortError'&&e?.name!=='TypeError')throw e;}
 }
 throw Error('云端档案暂时无法连接（网络或读取超时）；未确认新数据，已读历史不删除');
}
async function fetchPrivate(issue,scope='archive'){
 watchPrivate();const auth=authClient();if(!auth){privateStatus='云端账号接口不可用，原有档案保留。';return false;}
 const initialEpoch=privateEpoch;const sessionResult=await auth.getSession();if(initialEpoch!==privateEpoch)return false;if(sessionResult.error)throw Error('云端账号读取失败');const session=sessionResult.data?.session;if(!session?.access_token||!session.user?.id){clearPrivate(null);privateStatus='请先在“☁ 账号与跨设备同步”登录。';return false;}
 clearPrivate(session.user.id);const epoch=privateEpoch,owner=session.user.id;issue=Number(issue);if(!Number.isInteger(issue)||issue<2025001||issue%1000<1||issue%1000>366)throw Error('尚未识别完整期号，暂不读取云端资料');
 const rsp=await privateRead(PRIVATE_READER+'?issue='+issue+'&scope='+scope,{Authorization:'Bearer '+session.access_token});
 if(epoch!==privateEpoch||privateAuthId!==owner)return false;
 if(rsp.status===401||rsp.status===403){privateEpoch++;privateRecords=[];privateTests=[];privateOwner=null;privateStatus=rsp.status===401?'账号登录失效，请重新登录。':'仅授权账号可读独立留档，请确认云端账号。';return false;}
 if(!rsp.ok)throw Error('独立后台读取失败 HTTP '+rsp.status);const j=await rsp.json();if(j.schemaVersion!==1||Number(j.issue)!==issue||j.scope!==scope||!Array.isArray(j.records))throw Error('独立后台资料格式异常');if(epoch!==privateEpoch||privateAuthId!==owner)return false;
 privateOwner=owner;if(scope==='test'){privateTests=j.records.filter(r=>r.scope==='isolated-readback-test'&&r.preDrawUnverified===true&&r.issue===String(issue)&&Array.isArray(r.rows)&&r.rows.length===49&&new Set(r.rows.map(x=>x[1])).size===49).map(r=>({at:r.observedAt,id:r.id,count:r.rows.length}));privateStatus='已通过账号读取测试：'+privateTests.length+'份真实49码测试档，仅验证读取，不计入正式统计。';return true;}
 const data=j.records.map(r=>privateConvert(r,issue));if(data.some(r=>!r))throw Error('独立后台记录校验失败，未采用任何新记录');const m=new Map(privateRecords.map(r=>[k(r),r]));for(const r of data)m.set(k(r),r);privateRecords=[...m.values()];privateStatus='独立后台读取成功：'+issue+'期 '+data.length+'份真实档。'+(data.length?'':'该期暂无正式留档，测试档不计入。');return true;
}
function privatePanel(){const rows=privateOwner===privateAuthId&&privateOwner?privateTests:[],disabled=busy.xa?' disabled':'';return '<section style="border:1px solid #91b6d2;border-radius:8px;padding:9px;margin:8px 0;background:#fff"><b>☁ 独立热度云端（只读）</b><p style="font-size:12px;margin:4px 0;color:#195c89" role="status">'+E(privateStatus)+'</p><span style="font-size:12px">自动对应期号：<b data-third172-auto-issue>'+E(archiveIssue()||'待确认')+'</b>期</span> <button class="btn btn-blue" data-third172="cloud" data-lot="xa"' +disabled+'>↻ 获取云端档案</button> <button class="btn btn-gray" data-third172="cloudtest" data-lot="xa"' +disabled+'>验证连接</button>'+operationPanel('xa')+ (rows.length?'<details open><summary>连接验证 · '+rows.length+'份49码测试快照（不计入复盘）</summary>'+rows.map(r=>'<div style="font-size:12px">'+E(date(r.at))+' · '+r.count+'/49 · 已校验</div>').join('')+'</details>':'')+'<p style="font-size:11px;margin:4px 0">仅通过当前云端账号访问，退出账号即清除本页私有档案；不保存登录令牌或私有档案到公共缓存。原有真实档案仍保留。</p></section>';}
function controls(lot){const rows=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]),chosen=selected(lot,rows),issues=[...new Set([currentIssue(),...rows.map(r=>r.issue)].filter(Boolean))].sort((a,b)=>b-a),shown=rows.filter(r=>r.issue===archiveIssue(lot)),disabled=lot==='xa'&&!busy[lot]?'':' disabled';
 return '<div class="card" style="border:1px solid #85aeca;margin:6px 0;background:#f5faff"><b>📁 独立采集档案</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><button class="btn btn-blue" data-third172="refresh" data-lot="'+E(lot)+'"'+disabled+'>↻ 获取最新已存档</button><button class="btn btn-blue" data-third172="live" data-lot="'+E(lot)+'"'+disabled+'>⏱ 手动获取并保存</button><button class="btn btn-gray" data-third172="export" data-lot="'+E(lot)+'"'+(rows.length?'':' disabled')+'>⬇ 导出</button></div>'+operationPanel(lot)+'<div role="status" style="color:#805900">'+E(message[lot]||'真实快照：'+rows.length+'份；页面显示时钟不代表榜单更新时间。')+'</div><p style="font-size:12px">系统当前 '+E(systemIssue()||'待确认')+' · 自动对应 '+E(currentIssue()||'待确认')+' · 本页已读最近真实留档 '+E(rows.find(r=>r.resultSeenAtCollection===false&&!r.manualImport&&!r.manualCapture)?.issue||'暂无')+' · 原站期号从真实榜单标题读取；历史可选，缺档不使用旧榜代替。</p><div>'+'</div>'+ (rows.length?'<label>历史期号：<select data-third172-issue="'+E(lot)+'" style="width:auto;max-width:100%"><option value="">自动跟随当前期</option>'+issues.map(i=>'<option value="'+i+'"'+(selectedIssues[lot]===i?' selected':'')+'>'+i+'期（'+rows.filter(r=>r.issue===i).length+'份）</option>').join('')+'</select></label><br><label>查看留档：<select data-third172-select="'+E(lot)+'" style="max-width:100%"><option value="">自动最新留档</option>'+shown.map(r=>'<option value="'+E(k(r))+'"'+(selectedKeys[lot]===k(r)?' selected':'')+'>'+E(r.issue+'期 · '+date(r.capturedAt)+(r.manualImport?' · 手工导入':''))+'</option>').join('')+'</select></label>':'')+(lot==='xa'?privatePanel()+(root.ThirdHeatCategories191?.panel(archiveIssue(lot))||''):'')+comparePanel(lot,rows,chosen)+manualCompare(lot,rows,chosen)+'<p style="font-size:11px">原站若限制跨域或返回验证页，获取会明确失败，不会复制旧值冒充新快照。固定时点由后台采集并追加到档案，若网页未获得新记录将保留此前真实档。浏览器手工导入留在本机，导出可备份。</p>'+(lot==='xa'?'<details><summary>原站获取失败？粘贴完整原文留档</summary><p>只复制中彩网新澳【特码热度排行榜(完整期号)】及第1至49名、号码、金额；手工导入不会标为开奖前实读。</p><textarea id="third172-raw" rows="5" style="width:100%" placeholder="粘贴完整标题、名次、号码与金额"></textarea><button class="btn btn-blue" data-third172="import" data-lot="xa">保存手工留档</button></details>':'')+'</div>';
}
async function fetchArchive(lot){const before=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;let success=0,lastError=null;const urls=[archiveURL];if(location.hostname==='ligexiao0-ops.github.io')urls.unshift('https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/'+archiveURL);const results=await Promise.allSettled(urls.map(async url=>{const r=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('独立档案 HTTP '+r.status);const j=await r.json();if(j.schemaVersion!==1||!Array.isArray(j.records)||j.records.some(r=>!valid(r)))throw Error('独立档案格式异常');return j.records;}));const m=new Map(remote.map(r=>[k(r),r]));for(const result of results){if(result.status==='rejected'){lastError=result.reason;continue;}success++;for(const r of result.value)m.set(k(r),r);}if(!success)throw lastError||Error('独立档案读取失败');remote=[...m.values()];try{root.localStorage?.setItem(REMOTE_KEY,JSON.stringify(remote));}catch{}const after=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;return '真实档案刷新成功；新增 '+(after-before)+' 份，原始采集时间保持不变。';}
// Refresh the independently published archive as the A/B archive refreshes.
// No fresh timestamp is invented and a failed refresh does not remove data.
function poll(lot){if(lot==='xa'){root.ThirdHeatCategories191?.poll(archiveIssue(lot),!selectedIssues[lot]);watchPrivate();const wanted=archiveIssue();if(wanted&&!privatePolling&&(wanted!==privatePollIssue||Date.now()-privatePollAt>300000)){privatePollAt=Date.now();privatePollIssue=wanted;privatePolling=true;const before=privateRecords.length,status=privateStatus;Promise.resolve().then(()=>fetchPrivate(wanted)).catch(e=>{privateStatus=e.message+'；旧档保留。';}).finally(()=>{privatePolling=false;if(before!==privateRecords.length||status!==privateStatus)redraw();});}}if(lot!=='xa'||polling||Date.now()-pollAt<60000)return;pollAt=Date.now();polling=true;const count=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;fetchArchive(lot).then(()=>{if(list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length>count){message[lot]='发现新发布的真实采集档案。';redraw();}}).catch(()=>{}).finally(()=>{polling=false;});}
async function handle(e){const b=e.target.closest?.('[data-third172]');if(!b)return;const lot=b.dataset.lot,op=b.dataset.third172;if(op==='export'){const rows=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]);if(!rows.length)return;const blob=new Blob([JSON.stringify({schemaVersion:1,records:rows},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URLObject(blob);a.download='中彩网-热度档案-'+lot+'.json';a.click();setTimeout(()=>root.URL.revokeObjectURL(a.href),1000);return;}
 if(op==='choose'){selectedKeys[lot]=b.dataset.thirdKey;redraw();return;}if(busy[lot])return;busy[lot]=true;manualOperations[lot]={startedAt:new Date().toISOString(),label:({cloud:'获取云端档案',cloudtest:'验证连接',refresh:'获取最新已存档',live:'手动获取并保存',import:'保存手工留档'})[op]||'读取'};updateOperation(lot);message[lot]='正在读取或保存，旧档不变。';const raw=op==='import'?document.getElementById('third172-raw')?.value:'';const privateIssue=archiveIssue(lot);redraw();
 try{if(op==='cloud'||op==='cloudtest'){if(op==='cloud')root.ThirdHeatCategories191?.refresh(privateIssue||currentIssue(),false);try{const ok=await fetchPrivate(privateIssue||currentIssue(),op==='cloudtest'?'test':'archive');if(ok&&op==='cloud'){selectedKeys[lot]=null;}message[lot]=privateStatus;}catch(e){privateStatus=e.message+'；旧档保留。';message[lot]=privateStatus;}}else if(op==='refresh'){const wanted=currentIssue();if(!wanted)throw Error('当前期号待确认');selectedIssues[lot]=null;selectedKeys[lot]=null;root.ThirdHeatCategories191?.refresh(wanted,false);let legacy='';try{legacy=await fetchArchive(lot);}catch(e){legacy='已发布档案读取失败：'+e.message;}try{await fetchPrivate(wanted);}catch(e){privateStatus=e.message+'；旧档保留。';}message[lot]=privateStatus+(legacy?'；历史文件：'+legacy:'');}
 else if(op==='live'){let archiveNote='';try{archiveNote=await fetchArchive(lot);}catch{}const issue=currentIssue();let response;try{response=await fetch(URL,{mode:'cors',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});}catch{throw Error((archiveNote?archiveNote+'；':'')+'原站跨域、网络或访问验证限制，本次没有获取实时新榜；显示最新已留存资料，时间不会改写。');}if(!response.ok)throw Error('原站 HTTP '+response.status+'，未取得新榜');const html=await response.text();const r=parseDocument(new DOMParser().parseFromString(html,'text/html'),{lot});r.manualCapture=true;save(r);selectedIssues[lot]=r.issue;selectedKeys[lot]=k(r);message[lot]='已按原站 '+r.issue+'期在本机独立保存49码；实际时间 '+date(r.capturedAt)+(r.issue===issue?'':'；与系统目标 '+(issue||'未确认')+' 不同，独立保留。');}
 else if(op==='import'){const r=parseText(raw,{lot,manual:true});save(r);selectedIssues[lot]=r.issue;selectedKeys[lot]=k(r);message[lot]='已保存手工来源49码，未冒充开奖前自动数据。';}
 }catch(err){message[lot]='本次操作失败：'+err.message+'；旧档保留。';}finally{const o=manualOperations[lot];if(o){o.finishedAt=new Date().toISOString();const currentRows=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).filter(r=>r.issue===(selectedIssues[lot]||currentIssue()));o.result=(message[lot]||'操作结束')+'；本期最新实际快照：'+(currentRows.length?date(currentRows[0].capturedAt):'尚未读取或无档');}busy[lot]=false;updateOperation(lot);redraw();}}
function URLObject(blob){return root.URL.createObjectURL(blob);}
if(root.document){document.addEventListener('click',handle);document.addEventListener('change',e=>{const issue=e.target.closest?.('[data-third172-issue]');if(issue){const lot=issue.dataset.third172Issue;selectedIssues[lot]=Number(issue.value)||null;selectedKeys[lot]=null;privatePollAt=0;privatePollIssue=null;redraw();return;}const x=e.target.closest?.('[data-third172-select]');if(!x)return;selectedKeys[x.dataset.third172Select]=x.value;redraw();});}
root.ThirdHeat172={compareRows,comparePanel,manualCompare,valid,parseText,parseDocument,list,selected,controls,save,fetchArchive,poll,fetchPrivate,privateConvert,currentIssue,systemIssue,archiveIssue};if(typeof module!=='undefined')module.exports=root.ThirdHeat172;
})(typeof window==='undefined'?globalThis:window);
