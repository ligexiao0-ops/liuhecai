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
function mark(items,hits=[]){
 const hit=new Set(hits||[]);
 return (items||[]).map(value=>{
  const selected=hit.has(value);
  return '<span class="focus153-value'+(selected?' focus153-hit':'')+'"'+(selected?' title="命中"':'')+'>'+
   root.CandidateDisplay.pool([value])+(selected?'<span class="focus153-tick" aria-label="命中">✓</span>':'')+'</span>';
 }).join('');
}
function actualHits(v,k){
 const g=v.grade;
 if(!g)return [];
 if(k==='pool')return g.normalHits;
 if(k==='triple')return g.tripleHits;
 if(k==='special')return g.hits.special?[g.actualSpecial]:[];
 if(k==='specialZodiacs')return g.hits.specialZodiacs?[g.actualZodiac]:[];
 return g[k]||[];
}
const chosen=new Map();
const key=v=>v.trigger+'|'+v.stamp;
const checkKey=c=>'check|'+c.source+'|'+c.stamp;
function timeline(data){
 return data.versions.map(v=>({id:key(v),stamp:v.stamp,source:v.trigger,version:v})).concat(
  (data.checks||[]).map(c=>({
   id:checkKey(c),stamp:c.stamp,source:c.source,check:c,
   version:data.versions.find(v=>v.stamp===c.versionStamp&&v.trigger===c.versionSource)
  })).filter(x=>x.version)
 ).sort((a,b)=>b.stamp.localeCompare(a.stamp));
}
function tableRows(v){
 const picks=new Set(v.sets.pool.concat(v.sets.special));
 const lookup=(n)=>{
  if(v.attributes?.[n])return v.attributes[n];
  if(v.stamp?.startsWith('2026')&&typeof gz==='function'&&typeof gwv==='function'&&typeof gwx==='function'&&typeof gfam==='function'){
   const head=Math.floor(n/10),tail=n%10,sum=head+tail;
   return {n,zodiac:gz(n),wave:gwv(n),element:gwx(n),head,tail,sum,sumParity:sum%2?'合单':'合双',parity:n%2?'单':'双',size:n<=24?'小':'大',family:gfam(n)};
  }
  return null;
 };
 const rows=[...picks].sort((a,b)=>a-b).map(n=>lookup(n)).filter(Boolean);
 if(!rows.length)return '';
 const types=n=>[v.sets.triple.includes(n)?'主三码':v.sets.pool.includes(n)?'8 码池':'',v.sets.special.includes(n)?'特码':''].filter(Boolean).join('、');
 return '<div class="bet-research151-attributes"><h4>三中三与特码 · 号码属性</h4>'+
  '<table style="width:100%;font-size:12px;table-layout:fixed;text-align:left"><colgroup><col style="width:43px"><col style="width:81px"><col></colgroup>'+
  '<thead><tr><th>号码</th><th>入选项目</th><th>属性</th></tr></thead><tbody>'+
  rows.map(a=>'<tr><th>'+mark([a.n],[...actualHits(v,'pool'),...actualHits(v,'special')])+'</th><td>'+types(a.n)+'</td><td>'+
   [a.zodiac+'肖',a.wave+'波',a.element,a.size+a.parity,a.sumParity+' '+a.sum,a.head+'头 '+a.tail+'尾',a.family+'肖']
    .map(esc).join(' · ')+'</td></tr>').join('')+'</tbody></table></div>';
}
function evidenceRows(v){
 if(!v.evidence?.length)return '';
 return '<h4>A/B 排名结构与同窗口历史</h4><p>以实采所在 5 分钟窗口核对旧期，同一期每站取时间最接近的一份有效资料。纯前五或纯后五会降权，样本中从未全中的结构会进一步降权。</p>'+
  v.evidence.map(e=>'<p><b>'+esc(e.source)+'站</b> · 生肖榜同窗口 '+e.linked+' 期'+
   (e.linked?'，前五全中 '+e.top5+'/'+e.linked+'，后五全中 '+e.bottom5+'/'+e.linked:'')+
   '<br>本版五连肖名次 '+list(e.five)+' · 四连肖 '+list(e.four)+' · 三连肖 '+list(e.three)+
   '<br>号码榜同窗口 '+e.number+' 期 · 主三码名次 '+list(e.triple)+' · 12 码名次 '+list(e.special)+' · 特肖名次 '+list(e.zSpecial)+'</p>').join('');
}
function outcome(grade,k){
 if(!grade)return '待开奖';
 const hit=grade.hits[k]?'准':'错';
 if(k==='pool'||k==='triple'){
  const ns=k==='pool'?grade.normalHits:grade.tripleHits;
  return hit+' · 中 '+ns.length+' 个正码'+(ns.length?'（'+mark(ns,ns)+'）':'');
 }
 if(['three','four','five'].includes(k))return hit+' · 中 '+grade[k].length+' 肖'+(grade[k].length?'（'+list(grade[k])+'）':'');
 return hit;
}
function detail(v,stats,check=null){
 const tag=v.forReview?' · 收尾观察':v.drawDay&&v.drawDay!==stamp(v.stamp).slice(0,10)?' · 开奖前其他日期':'';
 return (check?'<p><b>'+esc(stamp(check.stamp))+' · '+esc(check.source)+'站检查</b> · 榜单未变，沿用下方版本。源站 '+esc(check.updated||'未标时')+'</p>':'')+
  '<p><b>'+esc(stamp(v.stamp))+' · '+esc(v.trigger)+'站触发'+tag+'</b></p>'+
  '<dl class="bet-research150-sets" style="margin:0">'+Object.entries(labels).map(([k,label])=>
   '<dt><b>'+label+'</b></dt><dd style="margin:0 0 8px">'+mark(v.sets[k],actualHits(v,k))+
   '<br><small>'+outcome(v.grade,k)+' · 随机基准 '+pct(v.baselines[k])+'</small></dd>').join('')+'</dl>'+
  (v.grade?'<p>开奖结果 · 特码 '+mark([v.grade.actualSpecial],[v.grade.actualSpecial])+'（'+esc(v.grade.actualZodiac)+'）</p>':'')+
  tableRows(v)+'<details><summary>本版依据、概率与历史成绩</summary>'+
  '<p>号码、特肖与连肖分别评分，按榜单当前名次及金额占比、同站升降、最近 '+v.historyN+
   ' 期实际开奖的平滑频率综合评分。'+(v.model===151?'结合两站的同窗口名次表现与号码属性分布。四连和三连从五连中按整组表现延伸。':'三组连肖来自同一生肖排序。')+'特肖单独选出。</p>'+
  evidenceRows(v)+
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
 const stored=chosen.get(group),rows=timeline(research),current=rows.find(x=>x.id===stored)||rows[0];
 return '<section id="bet-research150" class="card"><h3>随榜参考 · 第'+raw.period+
  '期</h3><p>A、B 站触发的各版均由服务器保存。组合独立于你的选号、必选和排除设置。</p>'+
  '<label>查看留存版本 <select data-bet-research150="'+esc(group)+'"><option value="">跟随最新</option>'+
  rows.map(row=>'<option value="'+esc(row.id)+'"'+(row.id===stored?' selected':'')+'>'+
   esc(stamp(row.stamp))+' · '+esc(row.source)+'站'+(row.check?' · 未变':'')+'</option>').join('')+'</select></label>'+
  '<div data-bet-research150-result>'+detail(current.version,research.stats,current.check)+'</div></section>';
}
let active=null;
root.BettingResearch150={render(raw){active=raw;return render(raw);},colorNumbers:mark,markZodiacs:mark,attributes:tableRows};
const style=document.createElement('style');
style.textContent='.focus153-value{display:inline-flex;align-items:center;vertical-align:middle;white-space:nowrap;margin-right:2px}.focus153-hit{outline:2px solid #d18108;outline-offset:-1px;border-radius:6px;padding:0 2px}.focus153-tick{font-size:10px;font-weight:800;color:#855014;margin:0 1px}';
document.head.appendChild(style);
document.addEventListener('change',e=>{
 const select=e.target.closest?.('[data-bet-research150]');
 if(!select||!active||select.dataset.betResearch150!==active.lot+'|'+active.issue)return;
 if(select.value)chosen.set(select.dataset.betResearch150,select.value);
 else chosen.delete(select.dataset.betResearch150);
 const data=active.research,rows=timeline(data),selected=rows.find(row=>row.id===select.value)||rows[0];
 select.closest('section').querySelector('[data-bet-research150-result]').innerHTML=detail(selected.version,data.stats,selected.check);
});
})(window);
