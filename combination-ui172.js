(function(root){'use strict';
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configs=new Map(),historyCache=new Map();let records=[],stamp=0;
function get(lot,issue){const k=lot+'|'+issue;if(!configs.has(k))configs.set(k,{rankings:[],loaded:false,busy:false,at:0,status:'等待真实来源'});return configs.get(k);}
function historical(lot){return (root.MoneyHistory170Data?.rows||[]).filter(r=>r.lot===lot&&r.directZodiac?.length===12).map(r=>({lot,source:r.source,issue:r.issue,preDraw:true,capturedAt:r.collectedAt,zodiacs:r.directZodiac.map(x=>x.value)}));}
function allSources(lot){return root.FourSourceUI166?.selectedFor172?.(lot)||[];}
function rerender(lot,issue){try{if(CUR_LOT===lot&&DrawCalendar160.issue(NEXT)===issue&&['lx','zm3'].includes(activeTab))render();}catch{}}
async function load(lot,issue,day,force=false){
 const c=get(lot,issue);if(c.busy||!force&&c.loaded)return;c.busy=true;c.at=Date.now();c.status='正在核验独立来源';
 const fetchJSON=async url=>{const r=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 const loads=await Promise.allSettled([root.FourSourceUI166?.loadFor172?.(),...((lot==='xa'||lot==='gc')?['A','B']:lot==='la'?['B']:[]).map(async source=>{
  const data=await root.BettingData71?.readDetail155(lot,source,issue,force);if(!data||data.result)return null;
  const snaps=data.snapshots.filter(s=>s.resultSeenAtCollection===false&&!s.historicalRead&&!s.reviewOnly&&s.zodiacs?.length===12&&new Set(s.zodiacs.map(x=>x.z)).size===12&&Number.isFinite(Date.parse(s.collectedAt))&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(0,10)===day&&new Date(Date.parse(s.collectedAt)+28800000).toISOString().slice(11,16)>='19:00'&&Date.parse(s.collectedAt)<Date.parse(day+'T21:30:00+08:00')).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt));
  const s=snaps[0];return s?{lot,source,issue,preDraw:true,capturedAt:s.collectedAt,zodiacs:s.zodiacs.map(x=>x.z)}:null;
 })]);
 const [obs,...rank]=loads;stamp++;
 const nr=rank.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);if(nr.length)c.rankings=nr;c.loaded=true;c.busy=false;c.status='真实来源：'+(nr.length?nr.map(r=>r.source+'站').join('、'):'尚无本期符合19点后及开奖前的A/B完整生肖榜')+'；'+('可用资料 '+allSources(lot).length+' 栏（含历史）')+'；幸运肖无经核验的逐期原始档时不计分。';historyCache.clear();rerender(lot,issue);
}
function settings(){return {blockSources:['S2','S4'].filter(s=>UP['lx_source172_'+s]!==false)};}
function context(game){const lot=CUR_LOT,issue=DrawCalendar160.issue(NEXT),day=recordDay160(NEXT),c=get(lot,issue),rankings=[...historical(lot),...c.rankings],sourceRows=allSources(lot);if(!c.loaded&&!c.busy)load(lot,issue,day).catch(()=>{c.busy=false;c.loaded=true;c.status='来源读取失败，未以假数据补齐';rerender(lot,issue);});return {ctx:root.Combination172.context({game,previous:LAST,targetIssue:issue,targetDate:day,lot,rankings,sourceRows,settings:settings()}),lot,issue,day,c,rankings,sourceRows};}
function panel(x,group){if(!x)return '';const {ctx,lot,issue,c,rankings,sourceRows}=x,size=ctx.game==='lx'?5:3,keys=[lot,issue,ctx.game,DR.length,DR.at(-1)?.p,DR.at(-1)?.n?.join(),stamp,c.at,JSON.stringify(sourceRows.map(e=>[e.r.key,e.conflict]))].join('|');let h=historyCache.get(keys);if(!h){h=root.Combination172.study({rows:DR,lot,game:ctx.game,size,rankings,sourceRows,limit:60});historyCache.set(keys,h);if(historyCache.size>8)historyCache.delete(historyCache.keys().next().value);}
 let html='<section class="card" id="combo-evidence172" style="border:1px solid #31917e"><b>整组评分依据及回测</b><p>'+E(c.status)+'（'+h.issues+'期完整候选组枚举）。历史结构比例不等于下一期中奖概率。</p><button data-combo172-refresh>↻ 刷新组合资料</button>';
 if(ctx.game==='lx'){html+='<p><b>用户自定规则（默认开启，可关闭，不当作客观概率）</b></p>'+['S2','S4'].map(src=>'<label style="margin-right:8px"><input type="checkbox" data-combo172-source="'+src+'" '+(settings().blockSources.includes(src)?'checked':'')+'> '+(src==='S2'?'慈善网':'第四站')+'（实见 '+(ctx.groups[src]?.length||0)+'/6组）完整三连肖冲突</label>').join('')+'<p><label><input type="checkbox" data-combo172-prev '+(UP.lx_prior172!==false?'checked':'')+'> 与上期七球至少一个相同生肖（个人规则）</label></p>';}
 html+=group?.length===size?root.Combination172.panel(ctx,group,h):'<p>严格限制内无完整当前组合；仍保留独立单项评分，不放宽你的条件。</p>';return html+'</section>';}
function allowed(x,group){if(!x)return true;const z=group.map(g=>typeof g==='string'?g:g.z);const prior=x.ctx.features.find(f=>f.key==='prevZ');if(UP.lx_prior172!==false&&prior&&!prior.set.some(v=>z.includes(v)))return false;return root.Combination172.evaluate(x.ctx,z).allowed;}
if(root.document){document.addEventListener('click',e=>{if(!e.target.closest('[data-combo172-refresh]'))return;const lot=CUR_LOT,issue=DrawCalendar160.issue(NEXT);load(lot,issue,recordDay160(NEXT),true);render();});document.addEventListener('change',e=>{const s=e.target.closest('[data-combo172-source]'),p=e.target.closest('[data-combo172-prev]');if(!s&&!p)return;if(s)UP['lx_source172_'+s.dataset.combo172Source]=s.checked;else UP.lx_prior172=p.checked;saveData({preferencesOnly:true});render();});}
root.CombinationUI172={context,panel,allowed};
})(window);
