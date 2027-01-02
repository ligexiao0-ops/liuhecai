(function(){'use strict';
let cache=null,error='',loading=false,chosen=new Set(),viewPeriod={},copyItems=[];

function canonicalRow189(s){
 const C=window.DrawCalendar160;if(!C||!s||!Array.isArray(s.entries)||!['xa','la','gc'].includes(s.lot))return null;
 const n=Number(s.period),at=Date.parse(s.capturedAt);if(!Number.isFinite(at))return null;
 const day=new Date(at+28800000).toISOString().slice(0,10),y=+day.slice(0,4);let full=C.validIssue(n)?n:null;
 if(!full){if(!Number.isInteger(n)||n<1||n>366)return null;if(s.lot==='xa'||s.lot==='la'){if(C.stepDay(y+'-01-01',n-1)!==day)return null;}else{if(s.lot!==CUR_LOT)return null;const drawDay=recordDay160(C.recordKey(y*1000+n));if(!drawDay||drawDay.slice(0,4)!==String(y)||day>drawDay)return null;}full=y*1000+n;}
 if(!C.validIssue(full))return null;
 const short=full%1000,entries=s.entries.filter(e=>e.lot===s.lot&&Number(e.period)%1000===short&&(!C.validIssue(e.period)||Number(e.period)===full)&&new RegExp('(?:^|[^0-9])(?:'+full+'|0*'+short+')\\s*期').test(e.rawText||''));
 return {...s,originalPeriod:s.period,period:C.recordKey(full),fullIssue:full,entries};
}
function sourceRows189(lot){const slots=window.SourceSlots?.sources||[];const raw=[...(cache?.sources||[]),...(cache?.previous||[]),...(window.MaterialSource152?.find(lot,NEXT)||[])],by=new Map();for(const s0 of raw){if(s0.lot!==lot||!slots.some(x=>x.url===s0.url&&x.lot===lot))continue;const s=canonicalRow189(s0);if(!s)continue;const id=s.url+'|'+s.fullIssue,old=by.get(id),valid=r=>r?.entries?.some(e=>e.status!=='pending'&&!e.struck);if(!old||valid(s)&&!valid(old)||valid(s)===valid(old)&&String(s.capturedAt)>=String(old.capturedAt))by.set(id,s);}return [...by.values()];}
function sourceContext189(s){
 const C=window.DrawCalendar160,full=s.fullIssue,target=window.FourSourceUI166?.currentTarget91?.(s.lot)??C.issue(NEXT),day=window.FourSourceUI166?.actionDay90?window.FourSourceUI166.actionDay90(full,s.lot):recordDay160(C.recordKey(full)),at=Date.parse(s.capturedAt),cut=day?Date.parse(day+'T21:30:00+08:00'):NaN,reason=full!==target?'历史期资料仅核对':s.status!=='read'?'本次来源读取未确认':!Number.isFinite(cut)||!Number.isFinite(at)||at>=cut?'未确认开奖前读取':window.FourSourceUI166?.guardReason189?.(full,s.lot)??'当前期资料条件未核验';
 return {lot:s.lot,sourcePeriod:full,targetPeriod:target,referenceMode:'current',currentReference91:true,validUntil:Number.isFinite(cut)?cut:null,blockedReason:reason||''};
}
function rawPanel189(lot,full){const found=sourceRows189(lot).filter(s=>s.fullIssue===full&&s.entries.length&&!s.url.includes('19333hi.app'));if(!found.length)return '<p style="font-size:12px">本期其他网站已读原文：未取得或正在读取。</p>';const count=found.reduce((n,s)=>n+s.entries.filter(e=>e.status!=='pending'&&!e.struck).length,0),pending=found.reduce((n,s)=>n+s.entries.filter(e=>e.status==='pending').length,0);return '<section id="raw-cache189" style="border:1px solid #c6d9d3;border-radius:8px;padding:8px;margin:6px 0"><h4>已读取的其他网站原文 · '+full+'期</h4><p>实际可读 '+count+' 条；待更新 '+pending+' 条。分别显示真实来源，未归类原文不充当缺失的三站数据。</p><button type="button" data-source-jump189>查看本期全部已读资料及有效操作</button>'+found.map(s=>'<details><summary>'+esc(s.name)+' · '+s.entries.length+'条</summary>'+s.entries.map(e=>'<p style="white-space:pre-wrap;overflow-wrap:anywhere"><b>'+esc(e.title)+'</b> '+(e.status==='pending'?'（待更新）':'')+'<br>'+esc(e.rawText)+'</p>').join('')+'</details>').join('')+'</section>';}

function context(){return CUR_LOT+'|'+(viewPeriod[CUR_LOT]||NEXT);}
function remember(){UP.sourceSelections=UP.sourceSelections||{};UP.sourceSelections[context()]=[...chosen];saveData();}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function groupedFourth166(e){return String(e?.url||'').startsWith('https://kbqrgzhbxp.19333hi.app:2768/')&&/三中二|三连尾|三连肖|五不中/.test(String(e.title)+' '+String(e.predictionText));}
function candidates(e){if(groupedFourth166(e))return null;const claim=SourceQuality.extract(e);if(!claim)return null;const pool=WebTextRules.pool(claim,n=>({生肖:gz(n),单双:gpar(n),大小:gsz(n),家野:gfam(n),波色:gwv(n),五行:gwx(n),合数单双:ghe(n)}));return pool.length?{...claim,pool}:null;}
function show(){
 if(!['img','external'].includes(activeTab))return;
 const period=+(viewPeriod[CUR_LOT]||NEXT);
 chosen=new Set(UP.sourceSelections?.[context()]||[]);copyItems=[];
 const openSources=new Set(Array.from(document.querySelectorAll('#prediction-sources details[data-source-open][open]')).map(x=>x.dataset.sourceOpen));
 document.getElementById('prediction-sources')?.remove();
 document.getElementById('material-guide152')?.remove();
 const forLot=s=>s.lot===CUR_LOT&&SourceSlots.sources.some(x=>x.url===s.url&&x.lot===s.lot);
 const sets=[],latest=(cache?.sources||[]).filter(forLot),current=window.MaterialSource152?.find(CUR_LOT,NEXT)||[],sources=sourceRows189(CUR_LOT);
 const previous=(UP.sourceForecasts||[]).length;UP.sourceForecasts=SourceJournal.collect(UP.sourceForecasts,sources,CUR_LOT,NEXT,candidates);if(UP.sourceForecasts.length!==previous)saveData();
 const periods=[...new Set([+NEXT,...sources.filter(s=>s.entries.length).map(s=>+s.period)])].sort((a,b)=>b-a);
 let h='<section id="prediction-sources" class="card"><h3>🌐 外部资料 · 当前预测第'+NEXT+'期</h3><button id="refresh-prediction-sources" '+(loading?'disabled':'')+'>'+(loading?'正在读取…':'↻ 刷新已采集资料')+'</button><small> 读取已发布快照，期号一致才可应用。</small>';
 if(error)h+='<p role="status">'+esc(error)+'</p>';
 h+='<p>资料期号 <select id="source-period">'+periods.map(p=>'<option value="'+p+'" '+(p===period?'selected':'')+'>'+p+'期'+(p===+NEXT?'（系统预测期）':'')+'</option>').join('')+'</select> · 自选任意数量的栏目求交集，不限三个网址。📋复制 · ✓选用 · 🚫排除</p>';
 if(period!==+NEXT)h+='<p style="color:#a35a00">系统预测第'+NEXT+'期，已采集资料第'+period+'期。已显示可读快照，可复制和求交集；先核对开奖记录再选用。</p>';
 if(period===+NEXT&&!sources.some(s=>+s.period===period&&s.entries.length))h+='<p>尚未取得第'+period+'期正文。旧资料可在期号下拉中查看。</p>';
 const diagnostics=latest.map(s=>current.find(x=>x.url===s.url)||s).concat(current.filter(x=>!latest.some(s=>s.url===x.url)));
 if(diagnostics.length)h+='<details><summary>各来源最后采集状态</summary>'+diagnostics.map(s=>'<p>'+esc(s.name)+' · '+esc(s.status==='failed'?'读取失败':s.status==='stale'?'本次未读到，保留旧快照':'已采集')+(s.entries.length?' · 第'+s.period+'期':'')+' · '+esc(s.lastAttemptAt||s.capturedAt)+(s.errors?.length?' · '+esc(s.errors[0].error):'')+'</p>').join('')+'</details>';
 if(cache?.verification)h+='<details><summary>早期来源核验记录</summary>'+cache.verification.map(v=>'<p><b>'+esc(v.name)+' · '+esc(v.lotLabel)+'</b><br>'+esc(v.note)+'<br><small>'+esc(v.capturedAt)+'</small> <a href="'+esc(v.bodyUrl||v.url)+'" target="_blank" rel="noopener">查看来源</a></p>').join('')+'</details>';
 sources.forEach(s=>{
  if(+s.period!==period)return;
  const matches=+s.period===+NEXT,cx=sourceContext189(s),entries=s.entries.map(e=>({...e,claim:candidates(e)})),groups=new Map();
  entries.forEach(e=>{const label=e.claim?SourceGroups.group(e.claim):'待更新／待核对';if(!groups.has(label))groups.set(label,[]);groups.get(label).push(e);});
  h+='<details data-source-open="'+esc(s.url)+'" '+(openSources.has(s.url)?'open':'')+'><summary><b>'+esc(SourceSlots.sources.find(x=>x.url===s.url)?.id)+' · '+esc(s.name)+'</b> · 第'+s.period+'期 · '+entries.length+'条</summary><small>'+esc(s.capturedAt)+' · '+esc(s.status==='read'?'已读取':s.status==='stale'?'本次失败，保留旧快照':'读取失败')+'</small>';
  if(cx.blockedReason)h+='<p style="color:#a35a00">'+esc(cx.blockedReason)+'；仅供查看及复制。</p>';
  if(s.errors?.length)h+='<details><summary>⚠ '+s.errors.length+'项未读到</summary>'+s.errors.map(e=>'<p>'+esc(e.url)+'：'+esc(e.error)+'</p>').join('')+'</details>';
  groups.forEach((rows,label)=>{
   h+='<details open><summary style="color:#17639c"><b>'+esc(label)+'</b> · '+rows.length+'</summary>';
   rows.forEach((e,i)=>{
    const c=e.claim,id=s.url+'|'+s.period+'|'+e.url+'|'+e.title+'|'+i;
    h+='<article style="border-top:1px solid #ddd;padding:5px;font-size:13px"><b>'+esc(e.title)+'</b> ';
    if(c){
     const stat=SourceJournal.summarize(UP.sourceForecasts,{...e,game:c.game},s.url,DR,gz);h+='<small> 快照核对 '+stat.h+'/'+stat.n+' '+(stat.n?(100*stat.h/stat.n).toFixed(1)+'%':'待开奖')+'（非前瞻成绩）</small>';
     const value=c.kind==='生肖'?esc(c.values.join('、')):c.kind==='号码'?CandidateDisplay.summary(c.pool):esc(c.values.join('、')+(c.kind==='头数'?'头':c.kind==='尾数'?'尾':''));
     h+='<span style="color:'+(c.action==='exclude'?'#b42318':'#087f5b')+'">'+(c.action==='exclude'?'🚫 ':'')+value+'</span>';
     copyItems.push({lot:CUR_LOT,period:+s.period,url:e.url,source:s.url,title:e.title,values:c.values.slice(),kind:c.kind,game:c.game,text:[s.name,'第'+s.period+'期',e.title,c.values.map(v=>typeof v==='number'&&c.kind==='号码'?String(v).padStart(2,'0'):v).join('，')].join('，')});h+='<button data-source-copy="'+(copyItems.length-1)+'" title="复制原资料">📋</button>';
     if(c.kind==='生肖'&&c.values.length===9&&c.game==='te')h+='<button data-nine-import="'+(copyItems.length-1)+'">🗂 跟进此九肖</button>';
     h+=PracticalActions.buttons(c.pool,c.game,'网址 '+s.name+' 第'+s.fullIssue+'期 '+e.title,c.action,cx);
      if(c.game==='te'){
       const pool=c.action==='exclude'?Array.from({length:49},(_,n)=>n+1).filter(n=>!c.pool.includes(n)):c.pool;
       const zs=c.kind==='生肖'?(c.action==='exclude'?'鼠牛虎兔龙蛇马羊猴鸡狗猪'.split('').filter(z=>!c.values.includes(z)):c.values):null;
       sets.push({id,pool,zs,label:s.name+' '+e.title,cx});
       h+='<label><input type="checkbox" data-source-intersection="'+esc(id)+'" '+(chosen.has(id)?'checked':'')+'>交集'+(c.action==='exclude'?'（取剩余）':'')+'</label>';
      }
    }else h+='<span style="color:#a35a00">'+esc(groupedFourth166(e)?'原始组合请到“四站资料分栏／逐期留档”查看，禁止合并使用':e.status==='pending'?'待更新':'数量／内容待核对，未应用')+'</span>';
    h+='<details><summary>原文 ↗</summary><p>'+esc(e.rawText)+'</p><a href="'+esc(e.url)+'" target="_blank" rel="noopener">来源正文</a></details></article>';
   });h+='</details>';
  });h+='</details>';
 });
 const selected=sets.filter(s=>chosen.has(s.id));
 h+='<div style="border-top:2px solid #17639c;padding:8px"><b>∩ 特码资料交集</b><small> 勾选上方属性；正码、连肖、平特不会混入。杀项按剩余集合求交。</small>';
 const zodiacSets=selected.filter(s=>s.zs);if(zodiacSets.length){const counts='鼠牛虎兔龙蛇马羊猴鸡狗猪'.split('').map(z=>({z,n:zodiacSets.filter(s=>s.zs.includes(z)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);h+='<p style="color:#17639c">已选生肖组覆盖次数：'+counts.map(x=>esc(x.z)+' '+x.n+'/'+zodiacSets.length).join(' · ')+'<small>（不是命中率）</small></p>';}
 if(selected.length>=2){const pool=selected.reduce((a,s)=>a.filter(n=>s.pool.includes(n)),selected[0].pool);h+='<p>'+selected.length+'项 → '+CandidateDisplay.summary(pool)+(period===+NEXT?PracticalActions.buttons(pool,'te','外部资料交集 第'+period+'期','track',{...selected[0].cx,blockedReason:selected.find(x=>x.cx.blockedReason)?.cx.blockedReason||''}):'（与系统预测期不同，不能直接选号）')+'</p>';
  copyItems.push({text:pool.map(n=>String(n).padStart(2,'0')).join('，')});h+='<button data-source-copy="'+(copyItems.length-1)+'">📋 复制交集号码</button><button id="save-source-intersection">🗂 保存交集记录</button>';window.sourceIntersectionDraft={lot:CUR_LOT,period,items:selected.map(x=>({label:x.label,pool:x.pool})),pool};
  if(selected.every(s=>s.zs)){const zs=selected.reduce((a,s)=>a.filter(z=>s.zs.includes(z)),selected[0].zs);h+='<p style="color:#087f5b">生肖交集：'+esc(zs.join('、')||'空集')+'</p>';}
 }else h+='<p>已选择'+selected.length+'项，请至少选2项。</p>';
 h+='<details><summary>已保存的资料交集</summary>'+(UP.sourceIntersectionHistory||[]).filter(x=>x.lot===CUR_LOT).slice().reverse().map(x=>'<p>第'+x.period+'期 · '+x.items.length+'项：'+CandidateDisplay.summary(x.pool)+'<br><small>'+esc(x.items.map(i=>i.label).join(' ∩ '))+'</small></p>').join('')+'</details>';
 const position=SourceJournal.position((UP.sourceForecasts||[]).filter(r=>r.lot===CUR_LOT),DR,gz);h+='<details><summary>九肖同位置排除检验</summary><p>同来源连续两期才纳入；上期特肖位置映射到本期九肖。'+(position.length?'未开出 '+position.filter(r=>r.success).length+'/'+position.length:'暂无成对已保存样本，不能证明有效。')+'</p></details>';h+='</div></section>';
 h+=window.MaterialGuide152?.panel({lot:CUR_LOT,target:+NEXT,activePeriod:period,draws:typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR})||'';
 document.getElementById('tabContent')?.insertAdjacentHTML('afterbegin',h);
}
async function load(){
 if(loading)return;
 loading=true;show();
 try{
  const live=window.MaterialSource152?.refresh(CUR_LOT,NEXT).catch(()=>[]);
  for(const path of ['prediction-source-cache.json','https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/prediction-source-cache.json']){
   try{
    const r=await fetch(path+'?ts='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    const data=await r.json();
    if(!Array.isArray(data.sources)||(data.previous!==undefined&&!Array.isArray(data.previous))||data.sources.concat(data.previous||[]).some(s=>!Array.isArray(s.entries)))throw Error('格式异常');
    cache=data;error='';if(['img','external'].includes(activeTab))render();else show();break;
   }catch(e){error='资料读取失败 · '+e.message+(cache?'，以下保留上次快照。':'');}
  }
  await live;
 }finally{loading=false;show();}
}
document.addEventListener('click',e=>{if(e.target.dataset.nineImport!==undefined){const x=copyItems[+e.target.dataset.nineImport];UP.nine_sources=UP.nine_sources||[];if(!UP.nine_sources.some(r=>r.lot===x.lot&&r.url===x.url))UP.nine_sources.push({lot:x.lot,url:x.url});UP.external_materials=UP.external_materials||[];if(!UP.external_materials.some(r=>r.lot===x.lot&&r.source===x.url&&r.period===x.period&&r.title==='九肖固定跟进'))UP.external_materials.push({lot:x.lot,period:x.period,source:x.url,title:'九肖固定跟进',slot:'九肖',kind:'生肖',game:'te',action:'track',values:x.values.slice(),evaluationPool:Array.from({length:49},(_,i)=>i+1).filter(n=>x.values.includes(gz(n))),importedAt:new Date().toISOString(),raw:x.text});saveData();showClickFeedback('已保存第'+x.period+'期九肖及来源，后续沿用同一网址核对');render();}if(e.target.id==='refresh-prediction-sources')load();if(e.target.dataset.sourceCopy!==undefined)navigator.clipboard.writeText(copyItems[+e.target.dataset.sourceCopy].text).then(()=>showClickFeedback('已复制')).catch(()=>showClickFeedback('复制失败，请手动选择'));if(e.target.id==='save-source-intersection'){UP.sourceIntersectionHistory=UP.sourceIntersectionHistory||[];UP.sourceIntersectionHistory.push({...window.sourceIntersectionDraft,savedAt:new Date().toISOString()});saveData();showClickFeedback('已保存资料来源及交集记录');show();}});
document.addEventListener('change',e=>{if(e.target.id==='source-period'){viewPeriod[CUR_LOT]=+e.target.value;show();return;}if(e.target.matches('[data-source-intersection]')){const y=window.scrollY,id=e.target.dataset.sourceIntersection;e.target.checked?chosen.add(id):chosen.delete(id);remember();show();requestAnimationFrame(()=>window.scrollTo(0,y));}});
const base=window.render;window.render=function(){const r=base.apply(this,arguments);show();return r;};window.PredictionSources={candidates,redraw:show,rawPanel189,issues189:lot=>sourceRows189(lot).filter(s=>s.entries.length).map(s=>s.fullIssue),setPeriod189(issue){viewPeriod[CUR_LOT]=DrawCalendar160.recordKey(issue);show();},refresh189:load,canonicalRow189};document.addEventListener('click',e=>{if(!e.target.closest('[data-source-jump189]'))return;const panel=document.getElementById('prediction-sources');if(panel){for(const x of panel.querySelectorAll('details[data-source-open]'))x.open=true;panel.scrollIntoView({block:'start'});}});load();
})();
