(function(root){'use strict';
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configs=new Map(),historyCache=new Map();let records=[],stamp=0;
function get(lot,issue){const k=lot+'|'+issue;if(!configs.has(k))configs.set(k,{rankings:[],supp:[],suppAt:0,suppError:'',loaded:false,busy:false,at:0,done:0,notice:'',noticeRef:'',status:'等待真实来源'});return configs.get(k);}
function historical(lot){if(lot==='la')return [];return (root.MoneyHistory170Data?.rows||[]).filter(r=>r.lot===lot&&r.directZodiac?.length===12).map(r=>({lot,source:r.source,issue:r.issue,preDraw:true,capturedAt:r.collectedAt,zodiacs:r.directZodiac.map(x=>x.value)}));}
function allSources(lot){return root.FourSourceUI166?.selectedFor172?.(lot)||[];}
function rerender(lot,issue){try{if(CUR_LOT===lot&&DrawCalendar160.issue(NEXT)===issue&&['lx','zm3'].includes(activeTab))render();}catch{}}
function time189(t){return t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'—';}
const validZ189=(v,n)=>Array.isArray(v)&&v.length===n&&new Set(v).size===n&&v.every(z=>'鼠牛虎兔龙蛇马羊猴鸡狗猪'.includes(z)&&z.length===1);
function validGroups189(g,n){return Array.isArray(g)&&g.length===n&&g.every(a=>validZ189(a,3))&&new Set(g.map(a=>a.slice().sort().join(''))).size===n;}
function supplemental189(d,lot,issue){
 const list=[];for(const o of d.observations||[]){if(o.lot!==lot||o.issue!==issue||!['S6','S7'].includes(o.source)||!Array.isArray(o.fields))continue;
 for(const f of o.fields){
  if(!Array.isArray(f)||f[2]!=='track'||typeof f[3]!=='string'||typeof f[4]!=='string')continue;
  const isS6=o.source==='S6'&&f[0]==='平特连肖'&&f[1]==='lxCoverage',isS7=o.source==='S7'&&f[1]==='lxGroups';if(!isS6&&!isS7)continue;
  const values=isS6?[...f[3]]:f[3].split('/').map(a=>[...a]);
  if(isS6?!validZ189(values,6):!validGroups189(values,6))continue;
  list.push({o,f,key:f[1],values,source:isS6?'大赢家':'金光佛'});
 }}
 const unique=new Map();for(const r of list){const id=JSON.stringify([r.o.source,r.values]),old=unique.get(id);if(!old||Date.parse(r.o.at)>Date.parse(old.o.at))unique.set(id,r);}
 return [...unique.values()].map(r=>({...r,conflict:[...unique.values()].filter(v=>v.o.source===r.o.source).length>1}));
}
async function load(lot,issue,day,force=false){
 const c=get(lot,issue);if(c.busy||!force&&c.loaded)return;c.busy=true;c.at=Date.now();c.status='正在读取本期已存档资料…';c.notice='';c.noticeRef='';
 const fetchJSON=async url=>{const r=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 const sources=lot==='xa'||lot==='gc'?['A','B']:[];
 try{
 const jobs=[(async()=>{if(!root.FourSourceUI166?.loadFor172)throw Error('资料接口未就绪');return root.FourSourceUI166.loadFor172(force);})(),(async()=>{const d=await fetchJSON('extra-source-archive181.json');if(d.schemaVersion!==1||!Array.isArray(d.observations))throw Error('档案格式异常');return supplemental189(d,lot,issue);})(),...sources.map(async source=>{
  if(!root.BettingData71?.readDetail155)throw Error('热度接口未就绪');
  const data=await root.BettingData71.readDetail155(lot,source,issue,force);if(!data||data.result)return null;
  const snaps=(data.snapshots||[]).filter(s=>s.resultSeenAtCollection===false&&!s.historicalRead&&!s.reviewOnly&&s.zodiacs?.length===12&&new Set(s.zodiacs.map(x=>x.z)).size===12&&Number.isFinite(Date.parse(s.collectedAt))&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(0,10)===day&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16)>='19:00'&&Date.parse(s.collectedAt)<Date.parse(day+'T21:30:00+08:00')).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt));
  const s=snaps[0];return s?{lot,source,issue,preDraw:true,capturedAt:s.collectedAt,zodiacs:s.zodiacs.map(x=>x.z)}:null;
 })];
 const [obs,extra,...rank]=await Promise.allSettled(jobs);stamp++;
 if(extra.status==='fulfilled'){c.supp=extra.value;c.suppAt=Date.now();c.suppError='';}else c.suppError=String(extra.reason?.message||extra.reason||'读取失败');
 const sr=obs.status==='fulfilled'?obs.value:null;
 const obsText=obs.status==='rejected'?'原站资料档读取失败：'+String(obs.reason?.message||obs.reason):sr?'原站档：'+sr.observedStatus+'；'+sr.autoStatus:'原站资料档未返回核验状态';
 let nr=(c.rankings||[]).filter(r=>sources.includes(r.source));
 const rankText=rank.map((x,i)=>{const source=sources[i];if(x.status==='fulfilled'){nr=nr.filter(r=>r.source!==source);if(x.value)nr.push(x.value);return source+'站 '+(x.value?'已读取完整榜':'本期暂无符合固定时点要求的榜单');}
 return source+'站读取失败：'+String(x.reason?.message||x.reason)+(nr.some(r=>r.source===source)?'（保留上次同一期已核档）':'');});
 c.rankings=nr;c.loaded=true;
 const count=allSources(lot).filter(e=>e.r?.targetPeriod===issue).length;
 c.status=obsText+'；补充档：'+(extra.status==='fulfilled'?'本期成功读取 '+c.supp.length+' 个原栏':'读取失败：'+c.suppError+(c.suppAt?'，保留同一期上次档（'+time189(c.suppAt)+'）':''))+'；本期独立原站资料 '+count+' 栏；'+(sources.length?rankText.join('；'):'老澳无已确认热度来源，不读取A/B站')+'；幸运肖无经核验原档不计。';
 }catch(err){c.loaded=true;c.status='刷新异常，保留同一期已经读取的档：'+(err?.message||err);}
 finally{c.done=Date.now();c.busy=false;historyCache.clear();rerender(lot,issue);}
}
function settings(){return {blockSources:['S2','S4'].filter(s=>UP['lx_source172_'+s]!==false)};}
function context(game){const lot=CUR_LOT,issue=DrawCalendar160.issue(NEXT),day=recordDay160(NEXT),c=get(lot,issue),rankings=[...historical(lot),...c.rankings],sourceRows=allSources(lot);if(!c.loaded&&!c.busy)load(lot,issue,day).catch(()=>{c.busy=false;c.loaded=true;c.status='来源读取失败，未以假数据补齐';rerender(lot,issue);});return {ctx:root.Combination172.context({game,previous:LAST,targetIssue:issue,targetDate:day,lot,rankings,sourceRows,settings:settings()}),lot,issue,day,c,rankings,sourceRows};}
function sourceRefID189(r){return JSON.stringify([r.r?.source||r.o?.source,r.r?.targetPeriod||r.o?.issue,r.r?.lot||r.o?.lot,r.f?.label||r.f?.[0],r.f?.groups||r.values]);}
function referenceRows189(x){const s2=x.sourceRows.filter(e=>['S2','S4'].includes(e.r?.source)&&e.r.targetPeriod===x.issue&&e.f?.key==='lx3'&&[4,6].includes(e.f?.groups?.length)&&validGroups189(e.f.groups,e.f.groups.length));return [...s2,...(x.c.supp||[])];}
function referenceOK189(x,r){if(!root.FourSourceUI166?.currentGuard189?.(x.issue,x.lot))return false;if(r.r)return !!root.FourSourceUI166?.lxReferenceEligible189?.(r)&&referenceRows189(x).filter(e=>e.r?.source===r.r.source).every(e=>JSON.stringify(e.f.groups)===JSON.stringify(r.f.groups));if(x.c.suppError||r.conflict||r.o.drawDate!==x.day||!Number.isFinite(Date.parse(r.o.at))||Date.parse(r.o.at)>=Date.parse(x.day+'T21:30:00+08:00'))return false;return r.o.lot===x.lot&&r.o.issue===x.issue;}
function referenceText189(r){const a=r.f?.groups||r.values;if(!a?.length)return '';return Array.isArray(a[0])?a.map(g=>'【'+g.join('')+'】').join(' '):a.join('、');}
function referencesPanel189(x){const rows=referenceRows189(x),names={S2:'慈善网',S4:'第四站',S6:'大赢家',S7:'金光佛'},html=[];
 for(const r of rows){const src=r.r?.source||r.o?.source,is6=src==='S6',g=r.f?.groups||r.values,guard=referenceOK189(x,r),disabled=guard?'':' disabled',ref=sourceRefID189(r),id=E(ref),at=r.r?.capturedAt||r.o?.at,raw=r.f?.raw||(!r.r?r.f[4]:''),localRef=r.r?JSON.stringify([src,r.f.key,r.f.label,g]):JSON.stringify([src,r.f[0],x.issue,g]),applied=(UP.fourApplied167||[]).find(v=>v.scope==='lx172'&&v.source===src&&v.issue===x.issue&&v.ref===localRef&&v.key==='lx_grp_limits'),rule=applied?.requested?.[0],mn=rule?.min??(rule?0:2),mx=rule?.max??4;
 html.push('<div data-combo189-row="'+id+'" style="border-top:1px solid #ccc;padding:8px 0"><b>'+E(names[src])+' · '+(is6?'六肖原组':'实见'+g.length+'组三连肖')+'</b><small> · '+E(x.issue)+'期 · '+E(time189(at))+'</small><p style="margin:4px 0;overflow-wrap:anywhere">'+E(referenceText189(r))+'</p>'+(raw?'<small style="display:block;overflow-wrap:anywhere">'+E(raw)+'</small>':'')+(is6?'<label>最少 <input data-combo189-min type="number" min="0" max="5" aria-label="最少覆盖" value="'+E(mn)+'" style="width:54px"'+disabled+'></label> <label>最多 <input data-combo189-max type="number" min="0" max="6" aria-label="最多覆盖" value="'+E(mx)+'" style="width:54px"'+disabled+'></label> ':'')+'<button type="button" data-combo189-act="copy">复制原组</button> <button type="button" data-combo189-act="apply"'+disabled+'>'+(is6?'手动应用覆盖范围':'手动应用：每组最多2肖')+'</button> <button type="button" data-combo189-act="undo"'+disabled+'>撤销此来源</button><p style="font-size:12px;margin:4px 0">'+(guard?'只引用原组；不替换其他手工条件':r.conflict?'同一期来源内容冲突，仅复盘':'非当前未开奖的已核资料、读取失败或有冲突，仅复制/复盘')+(applied?' · 本期已引用':'')+'</p>'+(x.c.noticeRef===ref?'<small role="status" aria-live="polite" style="display:block;color:#176c52">'+E(x.c.notice)+'</small>':'')+'</div>');
 }
 return '<section style="margin:8px 0"><b>本期原始生肖组合（分站独立，可人工引用）</b><p style="font-size:12px">只保留原文生肖，不自行换算号码。组数和覆盖范围是人工条件，不等于客观概率。</p><p role="status" aria-live="polite" style="font-size:12px;color:#176c52">'+E(x.c.notice||'')+'</p>'+(html.join('')||'<p>本期暂无已取得原组，不补造。</p>')+'</section>';
}
function panel(x,group){if(!x)return '';const {ctx,lot,issue,c,rankings,sourceRows}=x,size=ctx.game==='lx'?5:3,keys=[lot,issue,ctx.game,DR.length,DR.at(-1)?.p,DR.at(-1)?.n?.join(),stamp,c.at,JSON.stringify(sourceRows.map(e=>[e.r.key,e.conflict]))].join('|');let h=historyCache.get(keys);if(!h){h=root.Combination172.study({rows:DR,lot,game:ctx.game,size,rankings,sourceRows,limit:60});historyCache.set(keys,h);if(historyCache.size>8)historyCache.delete(historyCache.keys().next().value);}
 let html='<section class="card" id="combo-evidence172" style="border:1px solid #31917e"><b>整组评分依据及回测</b><p role="status" aria-live="polite">'+E(c.status)+'（'+h.issues+'期历史枚举）。历史结构比例不等于下一期中奖概率。</p><p style="font-size:12px">最近操作：'+E(time189(c.at))+' · 完成：'+E(time189(c.done))+'</p><button type="button" data-combo172-refresh'+(c.busy?' disabled':'')+'>'+(c.busy?'正在刷新…':'↻ 刷新组合资料')+'</button>';
 if(ctx.game==='lx'){html+=referencesPanel189(x);html+='<p><b>已有整组规则（回测依据独立于上方原组手动引用；不当作客观概率）</b></p>'+['S2','S4'].map(src=>'<label style="margin-right:8px"><input type="checkbox" data-combo172-source="'+src+'" '+(settings().blockSources.includes(src)?'checked':'')+'> '+(src==='S2'?'慈善网':'第四站')+'（实见 '+(ctx.groups[src]?.length||0)+'/6组）完整三连肖冲突</label>').join('')+'<p><label><input type="checkbox" data-combo172-prev '+(UP.lx_prior172!==false?'checked':'')+'> 与上期七球至少一个相同生肖（个人规则）</label></p>';}
 html+=group?.length===size?root.Combination172.panel(ctx,group,h):'<p>严格限制内无完整当前组合；仍保留独立单项评分，不放宽你的条件。</p>';return html+'</section>';}
function allowed(x,group){if(!x)return true;const z=group.map(g=>typeof g==='string'?g:g.z);const prior=x.ctx.features.find(f=>f.key==='prevZ');if(UP.lx_prior172!==false&&prior&&!prior.set.some(v=>z.includes(v)))return false;return root.Combination172.evaluate(x.ctx,z).allowed;}
if(root.document){document.addEventListener('click',async e=>{
 const rb=e.target.closest('[data-combo189-act]');if(rb){
  const lot=CUR_LOT,issue=DrawCalendar160.issue(NEXT),x=context('lx'),box=rb.closest('[data-combo189-row]'),ref=box?.dataset.combo189Row,act=rb.dataset.combo189Act,row=referenceRows189(x).find(r=>sourceRefID189(r)===ref);
  x.c.noticeRef=ref||'';try{if(!row)throw Error('资料已刷新或已切期，请重新打开原栏');
   if(act==='copy'){try{await navigator.clipboard.writeText(referenceText189(row));x.c.notice='✓ 原组复制成功';}catch{x.c.notice='剪贴板不可用，请长按上方原组文字复制';}}
   else{if(!referenceOK189(x,row))throw Error('仅同彩种、当前未开奖、已核资料可应用或撤销');
   if(row.o?.source==='S6'){const mn=box.querySelector('[data-combo189-min]')?.value,mx=box.querySelector('[data-combo189-max]')?.value;if(act!=='undo'&&(mn===''||mx===''))throw Error('请填写完整覆盖范围');x.c.notice=root.FourSourceUI166.coverageRef183(row,Number(mn),Number(mx),act==='undo');}
   else x.c.notice=root.FourSourceUI166.comboTriRef189(row,act==='undo');
   }
  }catch(err){x.c.notice=String(err?.message||err);}rerender(lot,issue);return;
 }
 if(!e.target.closest('[data-combo172-refresh]'))return;const lot=CUR_LOT,issue=DrawCalendar160.issue(NEXT);load(lot,issue,recordDay160(NEXT),true);render();
 });document.addEventListener('change',e=>{const s=e.target.closest('[data-combo172-source]'),p=e.target.closest('[data-combo172-prev]');if(!s&&!p)return;if(s)UP['lx_source172_'+s.dataset.combo172Source]=s.checked;else UP.lx_prior172=p.checked;saveData({preferencesOnly:true});render();});}
root.CombinationUI172={context,panel,allowed};
})(window);
