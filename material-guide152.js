(function(root){
'use strict';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const supported=['xa','gc'];
const selection=new Map();
const cache=new Map();
const base=['https://network-check-production-92cd.up.railway.app','https://688638.top'];
const validPeriod=p=>Number.isInteger(p)&&p>=1&&p<=366;
const beijing=value=>{
 const stamp=Date.parse(value);
 return Number.isFinite(stamp)?new Date(stamp+28800000).toISOString().slice(11,19):'';
};
function key(lot,period){return lot+'|'+period;}

function declineText(c){
 const observed=(c.declines||[]).flatMap(d=>{
  const hit=d.items.filter(x=>x.hit);
  if(!hit.length)return [];
  return [esc(d.board)+' '+hit.map(x=>esc(x.z)+' '+x.from+'→'+x.to).join('、')];
 });
 return observed.length?'<small class="focus153-opened">开出降位肖 '+observed.join('<br>')+
  (c.comparedAt?'<br>对照 '+esc(beijing(c.comparedAt)):'')+'</small>':'';
}
function timeRow(row){
 const numbers=root.BettingResearch150.colorNumbers,zodiacs=root.BettingResearch150.markZodiacs;
 const v=row.reference,sets=v?.sets,g=v?.grade;
 const hits=(k,detail='')=>g?'<small class="focus153-verdict">'+(g.hits[k]?'准':'错')+detail+'</small>':'';
 const line=(label,content,verdict='')=>'<div class="focus153-line"><small>'+label+'</small> '+content+verdict+'</div>';
 const title=sets?'<div class="focus153-plays">'+
  '<div>'+['five','four','three'].map((k,i)=>line(['五连','四连','三连'][i],zodiacs(sets[k],g?.[k]),hits(k,g?' '+g[k].length+'/'+sets[k].length:''))).join('')+'</div>'+
  '<div>'+line('8码池',numbers(sets.pool,g?.normalHits),hits('pool',g?' 中'+g.normalHits.length:''))+
  line('主三码',numbers(sets.triple,g?.tripleHits),hits('triple',g?' 中'+g.tripleHits.length:''))+'</div>'+
  '<div>'+line('特码',numbers(sets.special,g?.hits.special?[g.actualSpecial]:[]),hits('special'))+'</div>'+
  '<div>'+line('特肖',zodiacs(sets.specialZodiacs,g?.hits.specialZodiacs?[g.actualZodiac]:[]),hits('specialZodiacs'))+'</div>'+
  '</div>':'<small>这次变化已留档，暂无当时的方案。</small>';
 return '<tr data-focus153-slot="'+esc(row.slot)+'"><th scope="row"><b>'+esc(row.slot)+'</b>'+(row.closing?' <small>收尾核对</small>':'')+
  row.captures.map(c=>'<div class="focus153-capture"><b>'+esc(c.source)+'站 '+esc(beijing(c.stamp))+'</b>'+
   '<small>'+esc(c.changes.join('、'))+'</small>'+declineText(c)+'</div>').join('')+'</th><td>'+title+'</td></tr>';
}
function table(data){
 const numbers=root.BettingResearch150.colorNumbers,draw=data.result;
 const headline=draw?'<p class="focus153-draw"><b>'+esc(data.day)+' 开奖</b> '+numbers(draw.n,draw.n)+
  ' <b>特</b> '+numbers([draw.t],[draw.t])+'</p>':'<p>'+esc(data.day)+'</p>';
 if(!data.rows.length)return headline+'<p>原有固定时点和 21:00–21:15 暂无已采到的榜单变化。</p>';
 return headline+
  '<div class="focus153-scroll"><table class="focus153"><thead><tr><th scope="col">时点／实采</th><th scope="col">连肖、三中三、特码、特肖</th></tr></thead><tbody>'+
  data.rows.map((row,i)=>{const onset=row.slot>='21:00'&&row.slot<='21:15'&&(i===0||data.rows[i-1].slot<'21:00');return (onset?'<tr class="focus153-window"><th colspan="2" scope="colgroup">21:00–21:15 变榜</th></tr>':'')+timeRow(row);}).join('')+'</tbody></table></div>';
}
async function request(lot,period){
 let last;
 for(const host of base){
  try{
   const url=host+'/api/betting/focus?'+new URLSearchParams({lot,issue:DrawCalendar160.issue(period)});
   const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   const data=await r.json();
   if(data.lot!==lot||data.period!==period||!Array.isArray(data.rows))throw Error('归档期号不符');
   return data;
  }catch(e){last=e;}
 }
 throw last||Error('稍后再试');
}
function refreshDelay(){
 const time=beijing(new Date().toISOString());
 return time>='21:00:00'&&time<'21:17:00'?30000:180000;
}
function targetSection(panel){
 return panel?.isConnected&&panel.dataset.lot===CUR_LOT;
}
function reviewData(data){
 if(!data.result)return data;
 const list=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:typeof DR!=='undefined'?DR:[];
 const local=list.filter(r=>Number(r.p)===data.period&&r.n?.length===6);
 const numbers=r=>r.n.slice().sort((a,b)=>a-b).join(',')+'|'+r.t;
 if(!local.some(r=>numbers(r)!==numbers(data.result)))return data;
 const audit=data.audit?{...data.audit,rows:data.audit.rows.map(row=>({...row,stations:row.stations.map(s=>{
  if(!s.mapping)return s;
  const {number,zodiac}=s.mapping;
  return {...s,mapping:{...s.mapping,number:number?{...number,normalHits:null,specialHit:null,actualSpecial:null}:null,
   zodiac:zodiac?{...zodiac,sevenHits:null,specialHit:null,actualSpecial:null}:null}};
 })}))}:null;
 return {...data,result:null,audit,conflict:true,rows:data.rows.map(row=>({...row,
  captures:row.captures.map(c=>({...c,declines:[]})),reference:row.reference?{...row.reference,grade:null}:null
 }))};
}
function update(panel){
 if(!targetSection(panel))return;
 const [lot,period]=[panel.dataset.lot,+panel.dataset.period];
 const out=panel.querySelector('[data-focus153-output]');
 if(!out||!supported.includes(lot))return;
 const id=key(lot,period),entry=cache.get(id);
 const paint=(el,data)=>{
  const node=el.querySelector('[data-focus153-output]');
  if(!node||node.__focusData154===data)return;
  node.__focusData154=data;
  const betting=el.id==='bet-focus154',view=reviewData(data);
  node.innerHTML=(view.conflict?'<p role="status">来源开奖与系统录入有冲突，暂停该期命中核对。</p>':'')+
   (betting?'':table(view))+(root.BettingAudit154?.render(view,betting?'bet':'material')||'');
 };
 if(entry?.data)paint(panel,entry.data);
 if(entry?.error&&!entry.data)out.innerHTML='<p role="status">采集档案读取未完成，请稍后刷新。</p>'+(entry.data?table(entry.data):'');
 if(entry?.busy||entry&&Date.now()-entry.at<refreshDelay())return;
 cache.set(id,{...entry,busy:true,at:Date.now()});
 const sameContext=el=>targetSection(el)&&el.dataset.lot===lot&&+el.dataset.period===period;
 request(lot,period).then(data=>{
  const previous=entry?.data;
  if(previous&&JSON.stringify(data)===JSON.stringify(previous))data=previous;
  cache.set(id,{data,at:Date.now()});
  for(const name of ['material-guide152','bet-focus154']){
   const current=document.getElementById(name);
   if(sameContext(current))paint(current,data);
  }
 }).catch(()=>{
  cache.set(id,{data:entry?.data,error:true,at:Date.now()});
  for(const name of ['material-guide152','bet-focus154']){
   const current=document.getElementById(name);
   if(!sameContext(current))continue;
   if(entry?.data)paint(current,entry.data);
   else current.querySelector('[data-focus153-output]').innerHTML='<p role="status">采集档案读取未完成，请稍后刷新。</p>';
  }
 });
 if(cache.size>40)cache.delete(cache.keys().next().value);
}
function panel({lot,target,activePeriod,draws}){
 const recent=(draws||[]).map(d=>+d.p).filter(validPeriod).sort((a,b)=>b-a).slice(0,12);
 const period=selection.get(lot)||(validPeriod(activePeriod)?activePeriod:target);
 const choices=[...new Set([target,period,...recent])].filter(validPeriod);
 const html='<section class="card" id="material-guide152" data-lot="'+esc(lot)+'" data-period="'+period+'">'+
  '<h3>玩法分析与本期资料方案</h3>'+
  (supported.includes(lot)?'<label>期号 <select data-material-period153>'+
   choices.map(p=>'<option value="'+p+'"'+(p===period?' selected':'')+'>'+p+'期'+(p===target?'（本期）':'')+'</option>').join('')+
   '</select></label> <small>原有固定时点 · 21:00–21:15 每 3 分钟检查 · 有变化才列出 · ✓ 表示命中</small>'+
   '<div data-focus153-output><p>正在读取变榜留档…</p></div>':
   '<p>这个彩种暂无可用于该表的 A/B 榜单留档。</p>')+'</section>';
 queueMicrotask(()=>update(document.getElementById('material-guide152')));
 return html;
}
function auditPanel(lot,period){
 if(!supported.includes(lot)||!validPeriod(period))return '';
 queueMicrotask(()=>update(document.getElementById('bet-focus154')));
 return '<section id="bet-focus154" data-lot="'+esc(lot)+'" data-period="'+period+'"><div data-focus153-output><p>正在读取采集核查…</p></div></section>';
}
root.MaterialGuide152={panel,auditPanel};
document.addEventListener('change',e=>{
 if(!e.target.matches?.('[data-material-period153]'))return;
 const box=e.target.closest('#material-guide152'),period=+e.target.value;
 if(!box||!validPeriod(period))return;
 selection.set(box.dataset.lot,period);
 box.dataset.period=period;
 box.querySelector('[data-focus153-output]').innerHTML='<p>正在读取变榜留档…</p>';
 update(box);
});
setInterval(()=>{
 if(!document.hidden)for(const id of ['material-guide152','bet-focus154'])update(document.getElementById(id));
},30000);
const style=document.createElement('style');style.textContent="\n.focus153-scroll{overflow:auto;max-width:100%}.focus153{border-collapse:collapse;width:100%;font-size:12px}\n.focus153 th,.focus153 td{vertical-align:top;text-align:left;border-bottom:1px solid #d5e0eb;padding:6px}\n.focus153 thead th{background:#edf4fc;color:#225078}.focus153 tbody th{width:24%;min-width:82px}\n.focus153 .focus153-window th{background:#edf4fc;color:#225078}.focus153-capture{margin-top:5px;font-weight:400}.focus153-capture small{display:block;color:#466076}\n.focus153-capture .focus153-opened{color:#79541d}.focus153-plays{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 10px}\n.focus153-line{margin:2px 0}.focus153-line>small:first-child{color:#345874;font-weight:700;white-space:nowrap}\n.focus153-verdict{color:#444b63;margin-left:4px;white-space:nowrap}.focus153-draw{margin:7px 0}\n@media(max-width:600px){.focus153-plays{grid-template-columns:1fr}.focus153 tbody th{width:31%;min-width:76px}.focus153 th,.focus153 td{padding:5px 4px}}";
document.head.appendChild(style);
})(window);
