(function(){'use strict';let page=0,archivePage=0,archiveLot='';const names={z3:'三中三',lx:'连肖',te:'特码',pt:'平特肖',z2:'二中二',z3in2:'三中二',normal:'正码范围',tc:'特串'};
const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function intersections(draws){
 if(archiveLot!==CUR_LOT){archiveLot=CUR_LOT;archivePage=0;}
 const pasted=(UP.intersectionHistory||[]).filter(r=>r.lot===CUR_LOT&&Array.isArray(r.result?.all)).map(r=>({
  p:Number(r.targetPeriod),pool:r.result.all,groups:r.result.sets?.length||0,date:r.createdAt,game:r.game,label:'粘贴交集'
 }));
 const sites=(UP.sourceIntersectionHistory||[]).filter(r=>r.lot===CUR_LOT&&Array.isArray(r.pool)).map(r=>({
  p:Number(r.period),pool:r.pool,groups:r.items?.length||0,date:r.savedAt,game:'te',label:'外部资料交集'
 }));
 const items=pasted.concat(sites).filter(r=>Number.isInteger(r.p)&&r.p>0).sort((a,b)=>b.p-a.p||String(b.date||'').localeCompare(String(a.date||'')));
 const pages=Math.max(1,Math.ceil(items.length/12));
 archivePage=Math.min(archivePage,pages-1);
 return '<details id="archive-intersections143"><summary>交集原记录 '+items.length+' 份</summary>'+
  (items.length?items.slice(archivePage*12,archivePage*12+12).map(r=>{
   const result=PredictionReview.score({game:r.game,pool:r.pool},draws.get(Number(r.p)),gz);
   return '<p>第'+r.p+'期 · '+r.label+' · '+r.groups+'组来源<br>'+safe(r.pool.join('、')||'空集')+
    ' · '+(result?(result.success?'准':'错')+'，命中 '+safe(result.hits.join('、')||'无'):'待开奖核对')+
    (r.date?'<br><small>保存于 '+safe(new Date(r.date).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}))+'</small>':'')+'</p>';
  }).join('')+'<button type="button" data-archive-page143="-1"'+(!archivePage?' disabled':'')+'>上一页</button> '+(archivePage+1)+'/'+pages+' <button type="button" data-archive-page143="1"'+(archivePage>=pages-1?' disabled':'')+'>下一页</button>':'<p>当前彩种暂无已读取的交集原记录。</p>')+'</details>';
}
function show(){const open=document.getElementById('archive-intersections143')?.open;document.getElementById('record-vault-panel')?.remove();if(!['rev','zm3','lx','te','rec','img','external'].includes(activeTab))return;const records=PredictionReview.unique((UP.practice_forecasts||[]).concat(UP.practical_actions||[]).filter(r=>r.lot===CUR_LOT&&Array.isArray(r.pool))),rows=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR,byPeriod=new Map(rows.map(r=>[r.p,r])),groups=new Map();for(const r of records){if(['exclude','exclude-combination'].includes(r.action))continue;const key=[r.game,r.pool.length,r.modelVersion||'旧版',r.arm||'自选'].join('|'),g=groups.get(key)||{r,n:0,hit:0,waiting:0};const s=PredictionReview.score(r,byPeriod.get(r.targetPeriod),gz);if(s){g.n++;if(s.success)g.hit++;}else g.waiting++;groups.set(key,g);}const list=[...groups.values()],pages=Math.max(1,Math.ceil(list.length/12));page=Math.min(page,pages-1);let h='<section class="card" id="record-vault-panel" style="font-size:11px"><b>🗂 本机历史记录：'+records.length+'条</b> <button data-vault-export>导出本彩全部记录</button><p id="record-vault-status"></p>'+intersections(byPeriod)+'<details><summary>历史成绩 · 按玩法、范围、版本、来源分开</summary><p>只核对真实保存的原记录，未保存不补造；三中三只中1／2个仍为未中。若浏览器已彻底清除数据且没有备份，无法凭空恢复。</p><table style="width:100%"><tr><th>玩法／范围</th><th>版本／来源</th><th>整组准确率</th></tr>';
for(const g of list.slice(page*12,page*12+12))h+='<tr><td>'+(names[g.r.game]||'其他')+' '+g.r.pool.length+'项</td><td>'+(String(g.r.modelVersion||'').replace(/[^\d]/g,'')||'旧版')+'／'+(g.r.arm==='fixed'?'系统固定':g.r.arm==='filtered'?'条件方案':'自选')+'</td><td>'+(g.n?(g.hit/g.n*100).toFixed(1)+'% '+g.hit+'/'+g.n:'待开奖')+'（待核'+g.waiting+'）</td></tr>';
h+='</table><button data-vault-page="-1">上一页</button> '+(page+1)+'/'+pages+' <button data-vault-page="1">下一页</button></details></section>';document.getElementById('tabContent')?.insertAdjacentHTML('beforeend',h);document.getElementById('record-vault-status').textContent=RecordVault.lastMessage;if(open)document.getElementById('archive-intersections143').open=true;}
document.addEventListener('click',e=>{if(e.target.closest('[data-vault-export]'))RecordVault.exportAll();const archive=e.target.closest('[data-archive-page143]');if(archive){const y=scrollY;archivePage=Math.max(0,archivePage+Number(archive.dataset.archivePage143));show();scrollTo(0,y);return;}const b=e.target.closest('[data-vault-page]');if(b){page=Math.max(0,page+Number(b.dataset.vaultPage));const y=scrollY;show();scrollTo(0,y);}});const base=window.render;window.render=function(){const r=base.apply(this,arguments);show();return r;};show();
})();
