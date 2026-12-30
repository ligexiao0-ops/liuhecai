(function(root){'use strict';
const URL='https://yyaaff018899.49018899gg.app:8450/ok.html',KEY='third-heat172-local',archiveURL='third-heat-archive172.json';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>String(n).padStart(2,'0'),date=s=>new Date(s).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
let remote=[],storage=[],message={},selectedKeys={},busy={},pollAt=0,polling=false;
try{storage=JSON.parse(root.localStorage?.getItem(KEY)||'[]');if(!Array.isArray(storage))storage=[];}catch{storage=[];}
function valid(r){return r&&r.lot==='xa'&&r.source==='S3'&&Number.isInteger(r.issue)&&r.issue>=2025001&&r.issue%1000>=1&&r.issue%1000<=366&&Number.isFinite(Date.parse(r.capturedAt))&&Array.isArray(r.numbers)&&r.numbers.length===49&&new Set(r.numbers.map(x=>x.n)).size===49&&r.numbers.every((x,i)=>Number.isInteger(x.n)&&x.n>=1&&x.n<=49&&Number.isSafeInteger(x.money)&&x.money>=0&&(!i||x.money<=r.numbers[i-1].money))&&r.numbers.some(x=>x.money>0);}
function k(r){return r.lot+'|'+r.issue+'|'+r.capturedAt+'|'+r.numbers.map(x=>x.n+':'+x.money).join(',');}
function list(lot,staticRows=[]){const map=new Map();for(const r of [...staticRows,...remote,...storage])if(valid(r)&&r.lot===lot)map.set(k(r),r);return [...map.values()].sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));}
function selected(lot,rows){return rows.find(r=>k(r)===selectedKeys[lot])||rows[0]||null;}
function parseText(raw,{issue,lot='xa',now=Date.now(),manual=false}={}){
 if(lot!=='xa')throw Error('目前仅核验了中彩网新澳榜，其他彩种不可套用。');
 let s=String(raw||'').normalize('NFKC');
 const m=[...s.matchAll(/特码热度排行榜\s*\(\s*(20\d{2}\d{3})\s*期\s*\)/g)];
 if(m.length!==1)throw Error('需要完整的“特码热度排行榜(年期号)”标题；未读取或期号不唯一。');
 if(Number(m[0][1])!==Number(issue))throw Error('原站期号 '+m[0][1]+' 与当前期号 '+issue+' 不符，未保存。');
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
function currentIssue(){try{return DrawCalendar160.issue(NEXT);}catch{return null;}}
function redraw(){try{if(typeof render==='function')render();}catch{}}
function controls(lot){const rows=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]),chosen=selected(lot,rows),disabled=lot==='xa'&&!busy[lot]?'':' disabled';
 return '<div class="card" style="border:1px solid #85aeca;margin:6px 0;background:#f5faff"><b>📁 独立采集档案</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><button class="btn btn-blue" data-third172="refresh" data-lot="'+E(lot)+'"'+disabled+'>↻ 获取最新已存档</button><button class="btn btn-blue" data-third172="live" data-lot="'+E(lot)+'"'+disabled+'>⏱ 尝试直接读取原站</button><button class="btn btn-gray" data-third172="export" data-lot="'+E(lot)+'"'+(rows.length?'':' disabled')+'>⬇ 导出</button></div><div role="status" style="color:#805900">'+E(message[lot]||'真实快照：'+rows.length+'份；页面显示时钟不代表榜单更新时间。')+'</div>'+ (rows.length?'<label>查看留档：<select data-third172-select="'+E(lot)+'" style="max-width:100%"><option value="">自动最新留档</option>'+rows.map(r=>'<option value="'+E(k(r))+'"'+(selectedKeys[lot]===k(r)?' selected':'')+'>'+E(r.issue+'期 · '+date(r.capturedAt)+(r.manualImport?' · 手工导入':''))+'</option>').join('')+'</select></label>':'')+'<p style="font-size:11px">原站若限制跨域或返回验证页，获取会明确失败，不会复制旧值冒充新快照。晚间真实定时快照仍需服务端试采并发布。浏览器手工导入留在本机，导出可备份。</p>'+(lot==='xa'?'<details><summary>原站获取失败？粘贴完整原文留档</summary><p>只复制中彩网新澳【特码热度排行榜(完整期号)】及第1至49名、号码、金额；手工导入不会标为开奖前实读。</p><textarea id="third172-raw" rows="5" style="width:100%" placeholder="粘贴完整标题、名次、号码与金额"></textarea><button class="btn btn-blue" data-third172="import" data-lot="xa">保存手工留档</button></details>':'')+'</div>';
}
async function fetchArchive(lot){const r=await fetch(archiveURL+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('独立档案 HTTP '+r.status);const j=await r.json();if(j.schemaVersion!==1||!Array.isArray(j.records)||j.records.some(r=>!valid(r)))throw Error('独立档案格式异常');const before=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;const m=new Map([...remote,...j.records].map(r=>[k(r),r]));remote=[...m.values()];const after=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;return '真实档案刷新成功；新增 '+(after-before)+' 份，原始采集时间保持不变。';}
// Refresh the independently published archive as the A/B archive refreshes.
// No fresh timestamp is invented and a failed refresh does not remove data.
function poll(lot){if(lot!=='xa'||polling||Date.now()-pollAt<60000)return;pollAt=Date.now();polling=true;const count=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length;fetchArchive(lot).then(()=>{if(list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]).length>count){message[lot]='发现新发布的真实采集档案。';redraw();}}).catch(()=>{}).finally(()=>{polling=false;});}
async function handle(e){const b=e.target.closest?.('[data-third172]');if(!b)return;const lot=b.dataset.lot,op=b.dataset.third172;if(op==='export'){const rows=list(lot,root.MoneyHistory170Data?.thirdSnapshots||[]);if(!rows.length)return;const blob=new Blob([JSON.stringify({schemaVersion:1,records:rows},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URLObject(blob);a.download='中彩网-热度档案-'+lot+'.json';a.click();setTimeout(()=>root.URL.revokeObjectURL(a.href),1000);return;}
 if(busy[lot])return;busy[lot]=true;message[lot]='正在读取或保存，旧档不变。';const raw=op==='import'?document.getElementById('third172-raw')?.value:'';redraw();
 try{if(op==='refresh')message[lot]=await fetchArchive(lot);
 else if(op==='live'){let archiveNote='';try{archiveNote=await fetchArchive(lot);}catch{}const issue=currentIssue();if(!issue)throw Error('当前期号未确认');let response;try{response=await fetch(URL,{mode:'cors',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});}catch{throw Error((archiveNote?archiveNote+'；':'')+'原站跨域、网络或访问验证限制，本次没有获取实时新榜；显示最新已留存资料，时间不会改写。');}if(!response.ok)throw Error('原站 HTTP '+response.status+'，未取得新榜');const html=await response.text();const r=parseDocument(new DOMParser().parseFromString(html,'text/html'),{lot,issue});save(r);selectedKeys[lot]=null;message[lot]='已获取并在本机独立保存49码；实际时间 '+date(r.capturedAt);}
 else if(op==='import'){const r=parseText(raw,{lot,issue:currentIssue(),manual:true});save(r);selectedKeys[lot]=null;message[lot]='已保存手工来源49码，未冒充开奖前自动数据。';}
 }catch(err){message[lot]='未保存新档：'+err.message;}finally{busy[lot]=false;redraw();}}
function URLObject(blob){return root.URL.createObjectURL(blob);}
if(root.document){document.addEventListener('click',handle);document.addEventListener('change',e=>{const x=e.target.closest?.('[data-third172-select]');if(!x)return;selectedKeys[x.dataset.third172Select]=x.value;redraw();});}
root.ThirdHeat172={valid,parseText,parseDocument,list,selected,controls,save,fetchArchive,poll};if(typeof module!=='undefined')module.exports=root.ThirdHeat172;
})(typeof window==='undefined'?globalThis:window);
