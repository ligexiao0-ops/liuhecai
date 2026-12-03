(function(root){
'use strict';
const labels={five:'五连肖',four:'四连肖',three:'三连肖',pool:'三中三 · 8 码池',triple:'主三码',special:'特码 · 12 码',specialZodiacs:'特肖 · 3 肖'};
const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>escapes[c]);
const pct=n=>Number.isFinite(n)?(n*100).toFixed(2)+'%':'—';
const stamp=value=>{
 const time=Date.parse(value);
 return Number.isFinite(time)?new Date(time+28800000).toISOString().slice(0,19).replace('T',' '):'';
};
const list=items=>items.map(n=>typeof n==='number'?String(n).padStart(2,'0'):esc(n)).join('、');
const chosen=new Map();
const key=v=>v.trigger+'|'+v.stamp;
function outcome(grade,k){
 if(!grade)return '待开奖';
 const hit=grade.hits[k]?'准':'错';
 if(k==='pool'||k==='triple'){
  const ns=k==='pool'?grade.normalHits:grade.tripleHits;
  return hit+' · 中 '+ns.length+' 个正码'+(ns.length?'（'+list(ns)+'）':'');
 }
 if(['three','four','five'].includes(k))return hit+' · 中 '+grade[k].length+' 肖'+(grade[k].length?'（'+list(grade[k])+'）':'');
 return hit;
}
function detail(v,stats){
 const tag=v.forReview?' · 收尾观察':v.drawDay&&v.drawDay!==stamp(v.stamp).slice(0,10)?' · 开奖前其他日期':'';
 return '<p><b>'+esc(stamp(v.stamp))+' · '+esc(v.trigger)+'站触发'+tag+'</b></p>'+
  '<dl class="bet-research150-sets" style="margin:0">'+Object.entries(labels).map(([k,label])=>
   '<dt><b>'+label+'</b></dt><dd style="margin:0 0 8px">'+list(v.sets[k])+
   '<br><small>'+outcome(v.grade,k)+' · 随机基准 '+pct(v.baselines[k])+'</small></dd>').join('')+'</dl>'+
  (v.grade?'<p>开奖结果 · 特码 '+list([v.grade.actualSpecial])+'（'+esc(v.grade.actualZodiac)+'）</p>':'')+
  '<details><summary>本版依据、概率与历史成绩</summary>'+
  '<p>号码、特肖与连肖分别评分，按榜单当前名次及金额占比、同站升降、最近 '+v.historyN+
   ' 期实际开奖的平滑频率综合排序。三组连肖来自同一生肖排序，特肖单独选出。</p>'+
  '<p>'+v.sources.map(x=>esc(x.source)+'站实采 '+esc(stamp(x.stamp))+'，源站更新 '+esc(x.updated||'未标时')+
   (x.flat?'，连肖参考独立平特榜':'，连肖参考生肖榜')).join('<br>')+'</p>'+
  '<p>三中三只核对 6 个正码，8 码池至少中 3 个，主三码必须全中。连肖核对 7 球的去重生肖，特肖只核对特码生肖。</p>'+
  '<p>同彩种按实际开奖日、21:30 前的最后一版计分，每期计一次。随机基准按等概率开奖计算。</p>'+
  (stats?.pool?.n?'<ul>'+Object.entries(labels).map(([k,label])=>'<li>'+label+' '+stats[k].hit+'/'+stats[k].n+
   '（'+pct(stats[k].hit/stats[k].n)+'），同期平均随机基准 '+pct(stats[k].baseline)+'</li>').join('')+'</ul>':
   '<p>完整复盘样本累积中。</p>')+'</details>';
}
function render(raw){
 const research=raw?.research;
 const versions=research?.versions||[];
 if(!raw)return '';
 const group=raw.lot+'|'+raw.issue;
 if(!versions.length)return '<section id="bet-research150" class="card"><h3>随榜参考 · 第'+raw.period+
  '期</h3><p>本期尚无提前留存的新版组合。已保存的原始榜单可继续核对。</p></section>';
 const stored=chosen.get(group),current=versions.find(v=>key(v)===stored)||versions[0];
 return '<section id="bet-research150" class="card"><h3>随榜参考 · 第'+raw.period+
  '期</h3><p>A、B 站触发的各版均由服务器保存。组合独立于你的选号、必选和排除设置。</p>'+
  '<label>查看留存版本 <select data-bet-research150="'+esc(group)+'"><option value="">跟随最新</option>'+
  versions.map(v=>'<option value="'+esc(key(v))+'"'+(key(v)===stored?' selected':'')+'>'+
   esc(stamp(v.stamp))+' · '+esc(v.trigger)+'站</option>').join('')+'</select></label>'+
  '<div data-bet-research150-result>'+detail(current,research.stats)+'</div></section>';
}
let active=null;
root.BettingResearch150={render(raw){active=raw;return render(raw);}};
document.addEventListener('change',e=>{
 const select=e.target.closest?.('[data-bet-research150]');
 if(!select||!active||select.dataset.betResearch150!==active.lot+'|'+active.issue)return;
 if(select.value)chosen.set(select.dataset.betResearch150,select.value);
 else chosen.delete(select.dataset.betResearch150);
 const data=active.research,activeVersion=data.versions.find(v=>key(v)===select.value)||data.versions[0];
 select.closest('section').querySelector('[data-bet-research150-result]').innerHTML=detail(activeVersion,data.stats);
});
})(window);
