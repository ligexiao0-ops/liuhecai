(function(){
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function payload(pool,game,label,action,context){return esc(JSON.stringify({pool:pool.slice(),game,label,action,...(context?{context}: {})}));}
function fullIssue160(p){return window.DrawCalendar160?.issue(p)??null;}
function contextError(c){
 if(!c)return '';
 if(c.blockedReason)return c.blockedReason;
 if(c.observer)return '该时点仅供开奖核对';
 const target=fullIssue160(c.targetPeriod),source=fullIssue160(c.sourcePeriod),sourceSwitch=c.currentReference91===true,current=sourceSwitch?window.FourSourceUI166?.currentTarget91?.(c.lot):fullIssue160(NEXT);
 if(!current||!target||c.lot!==CUR_LOT||target!==current)return '彩种或目标期已变化，请重新读取后操作';
 if(sourceSwitch){if(source!==target||c.referenceMode==='retrospective')return '旧期资料只供复盘';const reason=window.FourSourceUI166?.guardReason189?.(source,c.lot);if(reason!== '')return reason||'当前资料尚未核验';}
 else if(typeof winCurOff==='function'&&winCurOff()>0)return '当前是历史回看，请回到当前预测期操作';
 if(!source||source>current)return '来源期不正确，请重新读取';
 if(source<current&&c.referenceMode!=='retrospective')return '旧期资料须标为本期人工参考后才能应用';
 if(source===current){
  const all=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:typeof DR!=='undefined'?DR:[];
  const recorded=all.some(r=>window.DrawCalendar160?.issue(r.p,r.d||r.date)===current&&window.DrawCalendar160?.validNumbers(r.n,r.t));
  if(c.sourceSettled||recorded)return '本期开奖已更新，请先录入开奖并切到下一期';
  if(c.referenceMode==='retrospective')return '当前期不能冒充历史参考，请重新读取';
  if(c.observer)return '当前期该时点仅供核对，不能当作开奖前排除';
  if(c.validUntil&&new Date(Date.now()+28800000).toISOString().slice(0,10)>new Date(c.validUntil+28800000).toISOString().slice(0,10))return '当前期日期已过，请先更新开奖记录';
 }
 return '';
}
function buttons(pool,game,label,action='track',context=null){
 if(!pool.length)return '<p>当前集合为空，不自动补入号码或生肖。</p>';
 const disabled=contextError(context),attr=disabled?' disabled aria-disabled="true"':'';
 return '<span class="practical-actions" data-action-payload="'+payload(pool,game,label,action,context)+'">'+
  '<button data-practical="save" title="保存待开奖核对" aria-label="保存待开奖核对"'+attr+'>🗂</button> '+
  '<button data-practical="copy" title="仅复制文字" aria-label="仅复制文字"'+''+'>📋</button> '+
  '<button data-practical="pick" title="选用到筛选池并记录" aria-label="选用到筛选池并记录"'+attr+'>✅</button> '+
  '<button type="button" data-practical="exclude" title="排除此集合（连肖为排除整组）" aria-label="排除此集合"'+attr+'>'+(['z3','z3in2','normal'].includes(game)?'逐个排除':'🚫')+'</button>'+
  (game==='z3'?'<button data-practical="exclude-combination" title="排除复式：该范围最多中2个正码"'+attr+'>整组最多中2码</button>':'')+'</span>';
}
// Timeline controls share the existing handler and bind source plus target metadata.
function excludeButtons(pool,label,context,{allowNormalPool=false}={}){
 const reason=contextError(context)||(!pool?.length?'缺少完整同刻映射，暂不可排除':'');
 const disabled=reason?' disabled aria-disabled="true"':'',c=reason?{...context,blockedReason:reason}:context;
 const title=context.referenceMode==='retrospective'?'作为第'+context.targetPeriod+'期人工参考':'应用到第'+context.targetPeriod+'期';
 const controls=[['z3','逐个排除正码（三中三）','exclude'],['te','排除特码','exclude']];
 if(allowNormalPool)controls.unshift(['z3','加入三中三号码池','pick']);
 return '<div class="practical-exclude135"><div class="practical-target135">'+esc(title)+'</div>'+controls.map(([game,text,operation])=>'<span class="practical-actions" data-action-payload="'+payload(pool||[],game,label,operation==='pick'?'track':operation,c)+'"><button type="button" class="'+(operation==='exclude'?'practical-exclude-button135':'')+'" data-practical="'+operation+'"'+disabled+'>'+text+'</button></span>').join(' ')+'<small data-practical-result139 role="status" style="display:block;min-height:1.4em;line-height:1.4;white-space:nowrap;overflow-x:auto">'+esc(reason)+'</small></div>';
}
// Explicit per-play routes; never silently reuse a different play's current selection.
function routeButtons(pool,kind,label,context,{compact=false}={}){
 const values=Array.isArray(pool)?pool:[], isNum=kind==='number';
 const ns=isNum?validNumbers(values):Array.from({length:49},(_,i)=>i+1).filter(n=>values.includes(gz(n)));
 const zs=[...new Set(isNum?ns.map(n=>gz(n)):values)].filter(z=>typeof ZODS!=='undefined'&&ZODS.includes(z));
 if(!ns.length||!zs.length)return '';
 const base=contextError(context)||(!context?'缺少期号来源':fullIssue160(context.sourcePeriod)!==fullIssue160(context.targetPeriod)?'历史资料只供复盘':'');
 const groupReason=zs.length>5?'连肖最多五肖，需先缩小所选范围':'';
 const routes=[['z3',ns,'正码'],['te',ns,'特码'],['lx',zs,'连肖']];
 const controls=routes.map(([game,items,name])=>{
  const reason=base||(game==='lx'?groupReason:'');
  const c=reason?{...context,blockedReason:reason}:context,d=reason?' disabled aria-disabled="true"':'';
  const title=game==='lx'&&items.length>1?'排除连肖整组（最多包含其中'+(items.length-1)+'肖）':game==='z3'?'逐个排除正码':'排除到'+name;
  return '<span class="practical-actions heat-route-group173" data-action-payload="'+payload(items,game,label+' · '+name,'track',c)+'">'+
   '<button type="button" title="应用到'+name+'筛选" aria-label="应用到'+name+'筛选" data-practical="pick"'+d+'>✅'+name+'</button>'+
   '<button type="button" title="'+esc(title)+'" aria-label="'+esc(title)+'" data-practical="exclude"'+d+'>🚫'+name+'</button>'+(game==='z3'&&items.length>=3?'<button type="button" title="正码整组限制：最多中2码，不逐个排除" data-practical="exclude-combination"'+d+'>组≤2码</button>':'')+'</span>';
 }).join(' ');
 const hint=base||groupReason||(zs.length>1?'连肖排除整组，不逐一肖排除':'');
 const content='<div class="practical-exclude135 heat-routes173">'+controls+'<small data-practical-result139 role="status" style="display:block;color:#75550d">'+esc(hint)+'</small></div>';
 return compact?'<details class="heat-route173"><summary>⚙️ 应用／排除</summary>'+content+'</details>':content;
}
const validNumbers=pool=>[...new Set((Array.isArray(pool)?pool:[]).map(n=>typeof n==='string'&&/^\d{1,2}$/.test(n.trim())?Number(n):n))]
 .filter(n=>Number.isInteger(n)&&n>=1&&n<=49);
function mergeNormalExclusions(pool,previous,selected){
 const requested=validNumbers(pool),old=validNumbers(previous),picked=validNumbers(selected);
 const next=validNumbers(old.concat(requested)).sort((a,b)=>a-b),excluded=new Set(next);
 const candidate=picked.length?picked:Array.from({length:49},(_,i)=>i+1);
 return {requested,next,added:requested.filter(n=>!old.includes(n)),remaining:candidate.filter(n=>!excluded.has(n))};
}
function mergeNormalPool(pool){
 const previous=validNumbers(UP.zm3_pick_pool),requested=validNumbers(pool);
 const allowed=typeof getPracticeContext==='function'?getPracticeContext()?.z3PoolAllowed:null;
 if(!allowed)return {error:'请先载入开奖记录和正码筛选条件'};
 const selected=requested.filter(allowed),added=selected.filter(n=>!previous.includes(n)),rejected=requested.length-selected.length;
 const next=previous.concat(added);
 let note=added.length?'新增 '+added.length+' 码，三中三池共 '+next.length+' 码':selected.length?'已在三中三号码池，共 '+next.length+' 码':'本组暂无可加入号码';
 if(rejected)note+=' · '+rejected+' 码受当前筛选条件限制';
 return {previous,added,next,note};
}
function refreshExclusions(root=document){
 for(const el of root.querySelectorAll('[data-bet-exclusions139]')){
  const normal=validNumbers(UP.zm3_excl_nums).sort((a,b)=>a-b),special=(UP.te_excl_nums||[]).slice().sort((a,b)=>a-b);
  const show=list=>list.map(n=>String(n).padStart(2,'0')).join('、')||'未设置';
  el.textContent='已排正码 '+normal.length+' 个 · '+show(normal)+' ｜ 已排特码 '+special.length+' 个 · '+show(special);
 }
 for(const el of root.querySelectorAll('[data-bet-normal-pool140]')){
  const pool=validNumbers(UP.zm3_pick_pool),{remaining}=mergeNormalExclusions([],UP.zm3_excl_nums,pool);
  const nums=remaining.slice().sort((a,b)=>a-b).map(n=>String(n).padStart(2,'0')).join('、');
  el.textContent=(pool.length?'原候选 '+pool.length+' 码':'全49码范围')+' → 扣除并集后 '+remaining.length+' 码 · '+(nums||'空集')+
   (remaining.length<3?' · 不足3码，无法组成三中三':' · 其它筛选与组限制仍适用');
 }
}
// A redraw can replace the whole betting page. Preserve open panels and nested grids too.
function viewKey(el,index){
 if(el.id)return 'id:'+el.id;if(el.getAttribute?.('data-scroll-key138'))return 'scroll:'+el.getAttribute('data-scroll-key138');if(el.getAttribute?.('data-bet-map-key138'))return 'map:'+el.getAttribute('data-bet-map-key138');
 const summary=el.querySelector?.('summary')?.textContent?.trim();if(!summary)return 'index:'+index;
 const owner=el.parentElement?.closest?.('[data-bet-map-key138],[data-scroll-key138],[id]'),scope=owner?.getAttribute?.('data-bet-map-key138')||owner?.getAttribute?.('data-scroll-key138')||owner?.id||'page',same=owner?.querySelectorAll?[...owner.querySelectorAll('details')].filter(d=>d.querySelector?.('summary')?.textContent?.trim()===summary):null,part=same?same.indexOf(el):index;
 return 'summary:'+scope+'|'+summary+'|'+part;
}
function captureView(target){
 const box=typeof document.getElementById==='function'?document.getElementById('tabContent'):null,query=selector=>box&&typeof box.querySelectorAll==='function'?[...box.querySelectorAll(selector)]:[];
 const details=query('details').map((el,i)=>({key:viewKey(el,i),open:!!el.open})),grids=query('[data-scroll-key138],.bet-grid134').map((el,i)=>({key:viewKey(el,i),x:el.scrollLeft||0,y:el.scrollTop||0}));
 let anchor=target?.closest?.('[data-bet-map-key138],[data-scroll-key138],[id]');
 if(!anchor||anchor===box){const eligible=query('[data-bet-map-key138],[id]').filter(el=>typeof el.getBoundingClientRect==='function').map(el=>({el,r:el.getBoundingClientRect()})).filter(x=>x.r.bottom>0);anchor=eligible.find(x=>x.r.top<=0)?.el||eligible[0]?.el;}
 const rect=anchor?.getBoundingClientRect?.();return {scope:box?.querySelector?.('[data-bet-scope138]')?.getAttribute?.('data-bet-scope138')||null,x:window.scrollX||0,y:window.scrollY||0,details,grids,anchor:anchor&&rect?{key:viewKey(anchor,0),top:rect.top}:null};
}
function restoreView(state){
 if(!state)return;const apply=()=>{const box=typeof document.getElementById==='function'?document.getElementById('tabContent'):null,query=selector=>box&&typeof box.querySelectorAll==='function'?[...box.querySelectorAll(selector)]:[];
  const scope=box?.querySelector?.('[data-bet-scope138]')?.getAttribute?.('data-bet-scope138')||null;if(state.scope&&state.scope!==scope)return;
  const details=new Map(state.details.map(x=>[x.key,x.open]));query('details').forEach((el,i)=>{const k=viewKey(el,i);if(details.has(k))el.open=details.get(k);});const grids=new Map(state.grids.map(x=>[x.key,x]));query('[data-scroll-key138],.bet-grid134').forEach((el,i)=>{const old=grids.get(viewKey(el,i));if(old){el.scrollLeft=old.x;el.scrollTop=old.y;}});
  const anchor=state.anchor&&query('[data-bet-map-key138],[data-scroll-key138],[id]').find((el,i)=>viewKey(el,i)===state.anchor.key),r=anchor?.getBoundingClientRect?.(),y=r?(window.scrollY||0)+r.top-state.anchor.top:state.y;
  if(typeof window.scrollTo==='function')window.scrollTo({left:state.x,top:Math.max(0,y),behavior:'instant'});
 };apply();
}
function sourceFields(x){const c=x.context;if(!c)return {};return {sourcePeriod:c.sourcePeriod,sourceId:c.sourceId,slot:c.slot,sourceKind:c.kind,originDrawPeriod:c.originDrawPeriod,sourceMode:c.sourceMode,referenceMode:c.referenceMode,retrospective:c.referenceMode==='retrospective',manualReference:c.referenceMode==='retrospective'};}
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-practical]');if(!b)return;
 e.preventDefault?.();
 let x;try{x=JSON.parse(b.closest('[data-action-payload]').dataset.actionPayload);}catch{return;}
 if(!x)return;
 let contextFailure=contextError(x.context);if(contextFailure&&b.dataset.practical!=='copy'){showClickFeedback(contextFailure);return;}
 if(x.context?.currentReference91===true&&b.dataset.practical!=='copy'){try{window.FourSourceUI166.prepareCurrent91(x.context.sourcePeriod,x.context.lot);contextFailure=contextError(x.context);if(contextFailure){showClickFeedback(contextFailure);return;}}catch(err){showClickFeedback(err.message);return;}}
 const simulation=/随机实验/.test(x.label),redraw=()=>{
  if(typeof activeTab!=='undefined'&&activeTab==='betting'){refreshExclusions();return;}
  const view=captureView(b);render();restoreView(view);
 };
 const record=(extra={})=>({lot:CUR_LOT,targetPeriod:NEXT,sourcePeriod:DR.at(-1)?.p,game:x.game,arm:simulation?'simulation':/系统固定|系统独立/.test(x.label)?'fixed':'manual',label:x.label,retrospective:/事后核对/.test(x.label),action:x.action,pool:x.pool.slice(),savedAt:new Date().toISOString(),...extra,...sourceFields(x)});
 if(b.dataset.practical==='save'){
  if(typeof winCurOff==='function'&&winCurOff()>0){showClickFeedback('历史回看不保存为新预测');return;}
  UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push(record({method:'save'}));saveData();redraw();showClickFeedback('✅ 已保存，录入目标期开奖后自动核对');return;
 }
 if(b.dataset.practical==='copy'){
  if(!contextFailure&&(typeof winCurOff!=='function'||winCurOff()===0)){UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push(record({method:'copy'}));saveData();}
  navigator.clipboard.writeText(PredictionReview.format(x.context?.lot||CUR_LOT,x.game,x.pool,x.action)).then(()=>showClickFeedback('✅ 已复制 '+x.pool.length+'项')).catch(()=>showClickFeedback('❌ 复制失败，请手动复制'));return;
 }
 if(typeof winCurOff==='function'&&winCurOff()>0){alert('历史回看仅核对，请回到当前期应用。');return;}
 if(b.dataset.practical==='exclude-combination'||b.dataset.practical==='exclude'&&x.game==='lx'&&x.pool.length>1){
  const max=ComboLimits.save(UP,x.game,x.pool);UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push(record({arm:'manual',label:x.label+' · 排除整组',action:'exclude-combination',maxHits:max}));saveData();redraw();showClickFeedback('已排除整组：最多包含其中'+max+'项，不逐个排除');return;
 }
 const exclude=b.dataset.practical==='exclude',key=x.game==='z2'?(exclude?'z2_excl_nums':'z2_pick_pool'):x.game==='pt'?(exclude?'pt_excl_zods':'pt_force_zods'):x.game==='lx'?(exclude?'lx_excl_zods':'lx_force_zods'):['z3','z3in2','normal'].includes(x.game)?(exclude?'zm3_excl_nums':'zm3_pick_pool'):(exclude?'te_excl_nums':'te_pick_pool');
 if(!exclude&&key==='zm3_pick_pool'){
  const merge=mergeNormalPool(x.pool),note=merge.error||merge.note,feedback=b.closest('.practical-exclude135')?.querySelector('[data-practical-result139]');
  if(feedback)feedback.textContent=note;
  if(merge.added?.length){
   UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push(record({action:'track',pool:merge.next,key,previous:merge.previous}));
   UP[key]=merge.next;saveData({preferencesOnly:true});redraw();
  }
  showClickFeedback(note);return;
 }
 if(exclude&&key==='zm3_excl_nums'){
  const choice=mergeNormalExclusions(x.pool,UP[key],UP.zm3_pick_pool);
  if(!choice.requested.length){showClickFeedback('没有可排除的有效号码');return;}
  const remain=choice.remaining.length,feedback=b.closest('.practical-exclude135')?.querySelector('[data-practical-result139]');
  const note='正码排除已合并 · 本组 '+choice.requested.length+' 码，新增 '+choice.added.length+' 码，累计 '+choice.next.length+
   ' 码 · 扣除后剩 '+remain+' 码'+(remain<3?'，不足3码':'');
  if(feedback)feedback.textContent=note;
  const journal=UP.practical_actions||[];
  if(choice.added.length||!journal.some(r=>r.lot===CUR_LOT&&r.targetPeriod===NEXT&&r.action==='exclude'&&r.label===x.label&&
    validNumbers(r.pool).slice().sort((a,b)=>a-b).join()===choice.requested.slice().sort((a,b)=>a-b).join())){
   journal.push(record({action:'exclude',pool:choice.requested,exclusionPool:choice.next}));
   UP.practical_actions=journal;
  }
  UP[key]=choice.next;
  saveData({preferencesOnly:true});redraw();showClickFeedback(note);return;
 }
 const old=(UP[key]||[]).slice();let ns=x.pool.slice();
 if(!exclude&&x.game!=='lx'&&x.game!=='pt'){
  const allowed=getPracticeContext()[x.game==='te'?'teAllowed':'z3Allowed'];if(!simulation)ns=ns.filter(allowed);if(!ns.length){alert('此集合与你的排除条件冲突，没有可选号码。');return;}
 }
 if(x.game==='lx'&&!exclude&&!ComboLimits.allowed(ns,UP.lx_grp_limits||[])){showClickFeedback('此组合不满足每组最少／最多限制');return;}
 if(x.game==='lx'||x.game==='pt'){
  const opposite=UP[x.game==='pt'?(exclude?'pt_force_zods':'pt_excl_zods'):(exclude?'lx_force_zods':'lx_excl_zods')]||[];
  if(ns.some(z=>opposite.includes(z))||exclude&&new Set(old.concat(ns)).size>=12){alert('与连肖已有条件冲突，或会排除全部生肖；请先调整条件。');return;}
 }
 const added=exclude?ns.filter(n=>!old.includes(n)):ns;
 const actionLabel=key==='zm3_excl_nums'?'正码':key==='te_excl_nums'?'特码':'';
 const note=exclude?(added.length?'已新增排除 '+actionLabel+' '+added.length+' 项':'这组'+actionLabel+'已在排除清单内'):'已选用 '+ns.length+' 项';
 const feedback=b.closest('.practical-exclude135')?.querySelector('[data-practical-result139]');
 if(feedback)feedback.textContent=note;
 if(!added.length){showClickFeedback(note);return;}
 UP.practical_actions=UP.practical_actions||[];UP.practical_actions.push(record({action:exclude?'exclude':'track',pool:added,key,previous:old}));UP[key]=exclude||simulation?[...new Set(old.concat(ns))]:ns;
 if(typeof activeTab!=='undefined'&&activeTab==='betting')saveData({preferencesOnly:true});else saveData();
 redraw();showClickFeedback(note);
});
function upload(){const box=document.getElementById('tabContent');if(!box||document.getElementById('direct-image-upload'))return;const el=document.createElement('div');el.id='direct-image-upload';el.innerHTML='<button type="button" id="visible-image-upload">📝 人工录入资料／网址交集</button><small> 核对彩种、期数、玩法后保存集合或应用。</small>';el.querySelector('button').onclick=()=>{activeTab='img';render();};box.prepend(el);}
window.PracticalActions={buttons,excludeButtons,routeButtons,captureView,restoreView,refreshExclusions,mergeNormalPool,mergeNormalExclusions};
document.addEventListener('DOMContentLoaded',()=>{const base=window.render;window.render=function(){const r=base.apply(this,arguments);upload();return r;};upload();});
})();
