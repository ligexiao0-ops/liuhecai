(function(root){
'use strict';
const dataSets=new Map(),chosen=new Map(),opened=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const time=s=>{
 const at=Date.parse(s);
 return Number.isFinite(at)?new Date(at+28800000).toISOString().slice(11,19):'';
};
function boardStatus(v){
 if(!v)return '无榜单';
 if(v.ranks===null)return '有榜单，待比较';
 if(v.ranks)return '排名变 '+v.ranks+' 项'+(v.amounts?' · 金额变 '+v.amounts+' 项':'');
 return v.amounts?'排名未变 · 金额变 '+v.amounts+' 项':'排名和金额均未变';
}
function cell(slot,station){
 if(!station.board)return '<td><b class="audit154-missing">'+({failed:'读取失败',missed:'错过时点',unverified:'有运行回执，缺对应榜单',pending:'待采集',missing:'未采到'})[station.status]+'</b>'+
  (station.log?'<small>'+esc(station.log)+'</small>':'')+'</td>';
 return '<td><b>'+esc(time(station.at))+(station.status==='after'?' · 已见开奖':'')+'</b>'+
  '<small>49码 '+boardStatus(station.number)+'</small><small>12生肖 '+boardStatus(station.zodiac)+'</small>'+
  '<button type="button" data-audit154-slot="'+esc(slot)+'" data-audit154-station="'+esc(station.source)+'">查看完整排名</button></td>';
}
const join=xs=>esc(xs?.join('、')||'无');
function mapping(check){
 const m=check.mapping;
 if(!m)return '<p>上期同站同刻的完整榜单或开奖结果不足，暂无映射。</p>';
 const numbers=root.BettingResearch150.colorNumbers,animals=root.BettingResearch150.markZodiacs;
 let out='<p>上期同站同刻实采 '+esc(m.priorDay)+' '+esc(time(m.priorAt))+'</p>';
 if(m.number){
  const n=m.number;
  out+='<p><b>号码映射</b> '+numbers(n.pool,n.normalHits)+(n.normalHits?
   ' · 覆盖正码 '+n.normalHits.length+' 个':'')+'</p>'+
   '<p><b>特码单名次</b> '+numbers(n.specialNumber==null?[]:[n.specialNumber],n.specialHit?[n.specialNumber]:[])+
   (n.actualSpecial==null?'':' · 实开 '+numbers([n.actualSpecial])+ ' · '+(n.specialHit?'中':'未中'))+'</p>';
 }
 if(m.zodiac){
  const z=m.zodiac;
  out+='<p><b>生肖映射</b> '+animals(z.pool,z.sevenHits)+(z.sevenHits?' · 七球去重命中 '+z.sevenHits.length+' 肖':'')+'</p>'+
   '<p><b>特肖单名次</b> '+animals(z.specialZodiac?[z.specialZodiac]:[],z.specialHit?[z.specialZodiac]:[])+
   (z.actualSpecial?' · 实开 '+esc(z.actualSpecial)+' · '+(z.specialHit?'中':'未中'):'')+'</p>';
 }
 return out;
}
function ranks(field,board,previous,draw){
 if(!board[field])return '<p>此时点缺完整'+(field==='numbers'?'49码榜':'12生肖榜')+'。</p>';
 const number=field==='numbers',key=number?'n':'z',old=new Map((previous?.[field]||[]).map((x,i)=>[x[key],i+1]));
 const normalSet=new Set(draw?number?draw.n:draw.n.map(n=>gz(n)):[]);
 const special=draw?number?draw.t:gz(draw.t):null;
 const fmt=root.BettingResearch150[number?'colorNumbers':'markZodiacs'];
 const rows=board[field].map((r,i)=>{
  const rank=i+1,v=r[key],from=old.get(v),isN=normalSet.has(v),isT=v===special;
  const move=from===undefined?'—':from===rank?'—':from+'→'+rank;
  return '<tr><th scope="row">'+rank+'</th><td>'+fmt([v],isN||isT?[v]:[])+'</td><td>'+esc(move)+'</td>'+
   '<td>'+esc(Number.isFinite(r.money)?r.money.toLocaleString('zh-CN'):'—')+'</td><td class="audit154-role">'+
   [isN?number?'正码':'正码肖':'',isT?number?'特码':'特肖':''].filter(Boolean).join('、')+'</td></tr>';
 }).join('');
 const title=number?'49码排名':'12生肖排名';
 return '<h4>'+title+'</h4><div class="audit154-ranks" tabindex="0" aria-label="'+title+'"><table><thead><tr>'+
  '<th>名次</th><th>'+(number?'号码':'生肖')+'</th><th>名次变化</th><th>金额</th><th>实开</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function detail(data,station,slot){
 const board=data.audit.boards[station.board],previous=data.audit.boards[station.previousBoard];
 return '<div class="audit154-meta"><b>'+esc(station.source)+'站 '+esc(slot)+'</b> · 实采 '+esc(time(station.at))+
  ' · 源站 '+esc(station.updated||'未标时')+(station.previousAt?' · 对照 '+esc(time(station.previousAt)):'')+'</div>'+
  mapping(station)+ranks('numbers',board,previous,data.result)+ranks('zodiac',board,previous,data.result);
}
function get(data,slot,source){
 return data.audit.rows.find(r=>r.slot===slot)?.stations.find(s=>s.source===source&&s.board);
}
function render(data,where){
 if(!data?.audit?.rows?.length)return '';
 const id=where+'|'+data.lot+'|'+data.issue;
 dataSets.set(id,data);
 if(dataSets.size>35){const old=dataSets.keys().next().value;dataSets.delete(old);chosen.delete(old);opened.delete(old);}
 const pick=chosen.get(id),item=pick?get(data,pick.slot,pick.source):null;
 const open=opened.has(id)?opened.get(id):where==='bet';
 return '<details class="bet-audit154 card" data-audit154="'+esc(id)+'"'+(open?' open':'')+'><summary><b>采集核查 · 49码与12生肖</b></summary>'+
  '<p>第'+data.period+'期 · '+esc(data.day)+' · 每站单独核对。点击时点可展开完整榜单和两类映射。</p>'+
  '<table><thead><tr><th scope="col">时点</th><th scope="col">A站</th><th scope="col">B站</th></tr></thead><tbody>'+
  data.audit.rows.map(r=>'<tr><th scope="row">'+esc(r.slot)+'</th>'+r.stations.map(s=>cell(r.slot,s)).join('')+'</tr>').join('')+
  '</tbody></table><div class="audit154-detail" data-audit154-detail>'+ (item?detail(data,item,pick.slot):'')+'</div></details>';
}
root.BettingAudit154={render};
document.addEventListener('toggle',e=>{if(e.target.dataset?.audit154)opened.set(e.target.dataset.audit154,e.target.open);},true);
document.addEventListener('click',e=>{
 const button=e.target.closest?.('[data-audit154-slot]');
 if(!button)return;
 const box=button.closest('[data-audit154]'),id=box?.dataset.audit154,data=dataSets.get(id);
 if(!data)return;
 const slot=button.dataset.audit154Slot,source=button.dataset.audit154Station,item=get(data,slot,source);
 if(!item)return;
 chosen.set(id,{slot,source});
 box.querySelector('[data-audit154-detail]').innerHTML=detail(data,item,slot);
});
const s=document.createElement('style');s.textContent="\n.bet-audit154 table{border-collapse:collapse;font-size:12px;width:100%}.bet-audit154 th,.bet-audit154 td{padding:4px 5px;text-align:left;border-bottom:1px solid #d5e0eb;vertical-align:top}\n.bet-audit154 thead th{color:#254d75;background:#edf4fc}.bet-audit154 td small{display:block;color:#475c72}\n.bet-audit154 button{margin-top:3px;font-size:11px;padding:2px 6px}.audit154-baseline{color:#415e7b}.audit154-missing{color:#9e4b25}\n.audit154-ranks{max-height:420px;overflow:auto;margin-top:8px}.audit154-ranks thead th{position:sticky;top:0;background:#edf4fc}\n.audit154-role{white-space:nowrap;color:#566a7b}.audit154-detail h4{margin:8px 0 3px}.audit154-meta{margin:5px 0}\n";document.head.appendChild(s);
})(window);
