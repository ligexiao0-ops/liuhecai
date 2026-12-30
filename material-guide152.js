(function(root){
'use strict';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const supported=['xa','gc'];
const selection=new Map();
const cache=new Map();
const fixedDrafts64=new Map();
const padded64=xs=>xs.map(n=>String(n).padStart(2,'0')).join('、');
function parseFixed64(text){
 const tokens=String(text??'').trim().split(/[\s,，、;；]+/).filter(Boolean);
 if(!tokens.length||tokens.some(x=>!/^\d{1,2}$/.test(x)||+x<1||+x>49))return null;
 return [...new Set(tokens.map(Number))];
}
function fixedContext173(game,row,reference,data){
 return {lot:data.lot,targetPeriod:+data.period,sourcePeriod:+data.period,slot:row.slot,kind:game==='z3'?'normal':game==='lx'?'zodiac':'special',
 referenceMode:'current',sourceSettled:!!data.result||!!reference.grade||!!data.conflict,observer:!!row.closing,validUntil:Date.parse(reference.day+'T21:30:00+08:00')};
}
function fixedZodiac173(pool,row,reference,data,label){
 if(!Array.isArray(pool)||!pool.length)return '';
 return root.PracticalActions?.routeButtons?.(pool,'zodiac','固定时点 '+row.slot+' · '+label,fixedContext173('lx',row,reference,data),{compact:true})||'';
}
function fixedControls64(pool,game,row,reference,data,kindLabel){
 if(!Array.isArray(pool)||!pool.length)return '';
 const id=[data.lot,data.period,row.slot,game,kindLabel||game,reference.stamp].join('|');
 const draft=fixedDrafts64.get(id)??padded64(pool);
 const context=fixedContext173(game,row,reference,data);
 const current=context.lot===CUR_LOT&&context.targetPeriod===Number(NEXT)&&!context.sourceSettled&&!context.observer&&
  (Number.isFinite(context.validUntil)&&Date.now()<context.validUntil)&&(typeof winCurOff!=='function'||winCurOff()===0);
 return '<div class="fixed64-controls" data-fixed64-id="'+esc(id)+'" data-fixed64-game="'+game+'" data-fixed64-context="'+esc(JSON.stringify(context))+'">'+
  '<input type="text" inputmode="text" aria-label="'+(game==='z3'?'正码':'特码')+'操作号码" data-fixed64-input value="'+esc(draft)+'" style="min-width:110px;width:100%;max-width:260px;font-size:12px" /> '+
  '<button type="button" data-fixed64-op="copy">复制</button> <button type="button" data-fixed64-op="paste">粘贴</button> '+
  '<button type="button" data-fixed64-op="exclude"'+(current?'':' disabled aria-disabled="true"')+'>'+(game==='z3'?'排除正码':'排除特码')+'</button>'+
  '<div style="display:flex;flex-wrap:wrap;gap:3px">'+[['z3','正码'],['te','特码'],['lx','连肖']].map(([g,l])=>'<button type="button" data-fixed64-op="pick-'+g+'"'+(current?'':' disabled')+'>✅'+l+'</button> '+(g===game?'':'<button type="button" data-fixed64-op="exclude-'+g+'"'+(current?'':' disabled')+'>🚫'+l+'</button>')).join('')+'</div>'+
  '<small data-fixed64-status role="status" style="display:block"></small></div>';
}
const base=['https://network-check-production-92cd.up.railway.app','https://688638.top'];
const validPeriod=p=>Number.isInteger(p)&&!!DrawCalendar160.issue(p);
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
function timeRow(row,data){
 const numbers=root.BettingResearch150.colorNumbers,zodiacs=root.BettingResearch150.markZodiacs;
 const v=row.reference,sets=v?.sets,g=v?.grade;
 const hits=(k,detail='')=>g?'<small class="focus153-verdict">'+(g.hits[k]?'准':'错')+detail+'</small>':'';
 const line=(label,content,verdict='')=>'<div class="focus153-line"><small>'+label+'</small> '+content+verdict+'</div>';
 const title=sets?'<div class="focus153-plays">'+
  '<div>'+['five','four','three'].map((k,i)=>line(['五连','四连','三连'][i],zodiacs(sets[k],g?.[k]),hits(k,g?' '+g[k].length+'/'+sets[k].length:''))+fixedZodiac173(sets[k],row,v,data,['五连','四连','三连'][i])).join('')+'</div>'+
  '<div>'+line('8码池',numbers(sets.pool,g?.normalHits),hits('pool',g?' 中'+g.normalHits.length:''))+fixedControls64(sets.pool,'z3',row,v,data)+
  line('主三码',numbers(sets.triple,g?.tripleHits),hits('triple',g?' 中'+g.tripleHits.length:''))+fixedControls64(sets.triple,'z3',row,v,data,'主三码')+'</div>'+
  '<div>'+line('特码',numbers(sets.special,g?.hits.special?[g.actualSpecial]:[]),hits('special'))+fixedControls64(sets.special,'te',row,v,data)+'</div>'+
  '<div>'+line('特肖',zodiacs(sets.specialZodiacs,g?.hits.specialZodiacs?[g.actualZodiac]:[]),hits('specialZodiacs'))+fixedZodiac173(sets.specialZodiacs,row,v,data,'特肖')+'</div>'+
  '</div><details><summary>查看号码属性</summary>'+root.BettingResearch150.attributes(v)+'</details>':
  '<small>暂无这个时点的有效推荐留档。</small>';
 return '<tr data-focus153-slot="'+esc(row.slot)+'"><th scope="row"><b>'+esc(row.slot)+'</b>'+(row.closing?' <small>收尾核对</small>':'')+
  (row.captures||[]).map(c=>'<div class="focus153-capture"><b>'+esc(c.source)+'站 '+esc(beijing(c.stamp))+'</b>'+
   '<small>'+esc(c.changes.join('、'))+'</small>'+declineText(c)+'</div>').join('')+'</th><td>'+title+'</td></tr>';
}
function table(data){
 const numbers=root.BettingResearch150.colorNumbers,draw=data.result;
 const headline=draw?'<p class="focus153-draw"><b>'+esc(data.day)+' 开奖</b> '+numbers(draw.n,draw.n)+
  ' <b>特</b> '+numbers([draw.t],[draw.t])+'</p>':'<p>第'+DrawCalendar160.label(data.period)+'期待开奖核对</p>';
 const plans=data.recommendations?.current||[];
 const day=draw?.date||plans.map(row=>row.reference?.day).filter(Boolean).sort().at(-1);
 if(!plans.length)return headline+'<p>暂无固定时点推荐数据。</p>';
 return headline+
  '<div class="focus153-scroll"><table class="focus153"><thead><tr><th scope="col">时点／实采</th><th scope="col">连肖、三中三、特码、特肖</th></tr></thead><tbody>'+
  plans.map(row=>{
   const v=row.reference?.day===day?row.reference:null;
   return timeRow({...row,reference:v,captures:v?[{source:v.sources.map(s=>s.source).join('＋'),stamp:v.stamp,changes:[v.day+' 已留档']}]:[]},data);
  }).join('')+'</tbody></table></div>';
}
const reviewKinds=[['pool','8码池 ≥3'],['triple','主三码'],['three','三连肖'],['four','四连肖'],
 ['five','五连肖'],['special','12码中特'],['specialZodiacs','3肖中特']];
const percentage=p=>Number.isFinite(p)?(p*100).toFixed(1)+'%':'—';
function reviewRow(row){
 const g=row?.grade;
 if(!g)return '<td colspan="7">缺该时点的有效推荐档案</td>';
 const counts={pool:'中'+g.normalHits.length+'码',triple:g.tripleHits.length+'/3',three:g.three.length+'/3',
  four:g.four.length+'/4',five:g.five.length+'/5'};
 const match={pool:g.normalHits,triple:g.tripleHits,three:g.three,four:g.four,five:g.five,
  special:g.hits.special?[g.actualSpecial]:[],specialZodiacs:g.hits.specialZodiacs?[g.actualZodiac]:[]};
 return reviewKinds.map(([id])=>'<td class="'+(g.hits[id]?'focus162-good':'focus162-miss')+'"><b>'+
  (g.hits[id]?'准':'错')+'</b>'+(counts[id]?' '+counts[id]:'')+
  (match[id]?.length?'<br>'+esc(match[id].map(v=>typeof v==='number'?String(v).padStart(2,'0'):v).join('、')):'')+'</td>').join('');
}
function reviews(data){
 const r=data.recommendations;
 if(!r?.history?.length)return '<section><h4>固定时点成绩</h4><p>暂无已开奖且有有效推荐留档的样本。</p></section>';
 const headings=reviewKinds.map(([,label])=>'<th scope="col">'+label+'</th>').join('');
 const rows=r.slots.map(slot=>'<tr><th scope="row">'+slot+'</th>'+reviewKinds.map(([k])=>{
  const x=r.stats[slot][k];
  return '<td>'+(x.n?x.hit+'/'+x.n+'<br><small>随机 '+percentage(x.baseline)+'</small>':'缺档')+'</td>';
 }).join('')+'</tr>').join('');
 const history=r.history.slice(0,15).map(issue=>{
  const title=DrawCalendar160.label(issue.period)+'期 · '+esc(issue.day);
  const draw=issue.result,numbers=root.BettingResearch150.colorNumbers;
  return '<details data-fixed-issue162="'+issue.issue+'"><summary>'+title+' · '+(issue.conflict?'开奖号待核对':Object.keys(issue.slots).length+'个时点有档')+'</summary>'+
   (draw&&!issue.conflict?'<p>正码 '+numbers(draw.n)+'　特码 '+numbers([draw.t])+'</p>':'')+
   '<div class="focus153-scroll"><table class="focus153"><thead><tr><th scope="col">时点</th>'+headings+'</tr></thead><tbody>'+
   r.slots.map(slot=>'<tr><th scope="row">'+esc(slot)+'</th>'+reviewRow(issue.slots[slot])+'</tr>').join('')+
   '</tbody></table></div></details>';
 }).join('');
 return '<section id="fixed-review162"><h4>固定时点成绩 · '+r.history.filter(d=>Object.keys(d.slots).length).length+'期有可核对档案</h4>'+
  '<p>分母按各时点的有效开奖。8码池至少中3个正码，主三码及连肖须整组全中。下方可查近15期的命中项与未命中项。</p>'+
  '<div class="focus153-scroll"><table class="focus153"><thead><tr><th scope="col">时点</th>'+headings+'</tr></thead><tbody>'+rows+
  '</tbody></table></div>'+history+'</section>';
}
async function request(lot,period){
 let last;
 for(const host of base){
  try{
   const url=host+'/api/betting/focus?'+new URLSearchParams({lot,issue:DrawCalendar160.issue(period)});
   const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   const data=await r.json();
   if(data.lot!==lot||Number(data.issue)!==DrawCalendar160.issue(period)||!Array.isArray(data.rows))throw Error('归档期号不符');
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
 const list=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:typeof DR!=='undefined'?DR:[];
 const local=new Map(list.filter(r=>DrawCalendar160.validNumbers(r.n,r.t)).map(r=>[DrawCalendar160.issue(r.p,r.d),r]));
 const numbers=r=>r.n.slice().sort((a,b)=>a-b).join(',')+'|'+r.t;
 const conflict=(issue,result)=>{
  const row=local.get(issue);
  return !!row&&!!result&&(numbers(row)!==numbers(result)||DrawCalendar160.day(row.d)!==result.date);
 };
 const currentConflict=conflict(data.issue,data.result);
 const plan=data.recommendations,history=plan?.history.map(r=>conflict(r.issue,r.result)?{...r,conflict:true,slots:{}}:r);
 if(!currentConflict&&!history?.some(r=>r.conflict))return data;
 const audit=currentConflict&&data.audit?{...data.audit,rows:data.audit.rows.map(row=>({...row,stations:row.stations.map(s=>{
  if(!s.mapping)return s;
  const {number,zodiac}=s.mapping;
  return {...s,mapping:{...s.mapping,number:number?{...number,normalHits:null,specialHit:null,actualSpecial:null}:null,
   zodiac:zodiac?{...zodiac,sevenHits:null,specialHit:null,actualSpecial:null}:null}};
 })}))}:data.audit;
 const stats=plan&&Object.fromEntries(plan.slots.map(slot=>[slot,Object.fromEntries(reviewKinds.map(([k])=>{
  const samples=history.flatMap(r=>r.slots[slot]?[r.slots[slot]]:[]);
  return [k,{hit:samples.filter(x=>x.grade.hits[k]).length,n:samples.length,
   baseline:samples.length?samples.reduce((s,x)=>s+x.baselines[k],0)/samples.length:null}];
 }))]));
 const recommendations=plan&&{...plan,history,stats,current:currentConflict?plan.current.map(row=>({...row,
  reference:row.reference?{...row.reference,grade:null}:null})):plan.current};
 return {...data,result:currentConflict?null:data.result,audit,recommendations,conflict:currentConflict,rows:currentConflict?data.rows.map(row=>({...row,
  captures:row.captures.map(c=>({...c,declines:[]})),reference:row.reference?{...row.reference,grade:null}:null
 })):data.rows};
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
  const open=[...node.querySelectorAll('[data-fixed-issue162][open]')].map(d=>d.dataset.fixedIssue162);
  node.innerHTML=(view.conflict?'<p role="status">来源开奖与系统录入有冲突，暂停该期命中核对。</p>':'')+
   reviews(view)+table(view)+(root.BettingAudit154?.render(view,betting?'bet':'material')||'');
  node.querySelectorAll('[data-fixed-issue162]').forEach(d=>{if(open.includes(d.dataset.fixedIssue162))d.open=true;});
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
   choices.map(p=>'<option value="'+p+'"'+(p===period?' selected':'')+'>'+DrawCalendar160.label(p)+'期'+(p===target?'（本期）':'')+'</option>').join('')+
   '</select></label> <small>推荐时点 19:00、19:30、20:00、20:30、21:00 · ✓ 表示命中</small>'+
   '<div data-focus153-output><p>正在读取推荐和复盘留档…</p></div>':
   '<p>这个彩种暂无可用于该表的 A/B 榜单留档。</p>')+'</section>';
 queueMicrotask(()=>update(document.getElementById('material-guide152')));
 return html;
}
function auditPanel(lot,period){
 if(!supported.includes(lot)||!validPeriod(period))return '';
 queueMicrotask(()=>update(document.getElementById('bet-focus154')));
 return '<section class="card" id="bet-focus154" data-lot="'+esc(lot)+'" data-period="'+period+'"><h3>固定时点推荐与逐期复盘</h3><div data-focus153-output><p>正在读取采集核查…</p></div></section>';
}
root.MaterialGuide152={panel,auditPanel,parseFixed64,fixedControls64};
document.addEventListener('input',e=>{
 const field=e.target.closest?.('[data-fixed64-input]'),box=field?.closest('[data-fixed64-id]');
 if(box){fixedDrafts64.set(box.dataset.fixed64Id,field.value);if(fixedDrafts64.size>300)fixedDrafts64.delete(fixedDrafts64.keys().next().value);}
});
document.addEventListener('click',async e=>{
 const button=e.target.closest?.('[data-fixed64-op]');if(!button)return;
 const box=button.closest('[data-fixed64-id]'),field=box.querySelector('[data-fixed64-input]'),status=box.querySelector('[data-fixed64-status]');
 const op=button.dataset.fixed64Op;
 if(op==='paste'){
  try{field.value=await navigator.clipboard.readText();field.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='已粘贴到本行；不改变原始推荐档案。';}
  catch{field.focus();status.textContent='请在输入框长按粘贴，或使用 Ctrl+V。';}return;
 }
 const pool=parseFixed64(field.value);if(!pool){status.textContent='请输入1–49的号码，以空格或顿号分隔。';return;}
 if(op==='copy'){
  try{await navigator.clipboard.writeText(padded64(pool));status.textContent='已复制 '+pool.length+' 码';}
  catch{field.select();status.textContent='已选中文字，请手动复制。';}return;
 }
 if(op==='exclude'||/^(pick|exclude)-(z3|te|lx)$/.test(op)){
  const context=JSON.parse(box.dataset.fixed64Context),game=op==='exclude'?box.dataset.fixed64Game:op.split('-')[1],operation=op.startsWith('pick')?'pick':'exclude';
  if(context.lot!==CUR_LOT||context.targetPeriod!==Number(NEXT)||context.sourceSettled||context.observer||
    (!Number.isFinite(context.validUntil)||Date.now()>=context.validUntil)||typeof winCurOff==='function'&&winCurOff()>0){status.textContent='只允许对当前未开奖期应用排除。';return;}
  const wrapper=document.createElement('span');wrapper.innerHTML=PracticalActions.routeButtons(pool,'number','固定时点 '+context.slot+' · 手工操作',context);
  const group=[...wrapper.querySelectorAll('[data-action-payload]')].find(x=>JSON.parse(x.dataset.actionPayload).game===game);
  const action=group?.querySelector('[data-practical="'+operation+'"]');if(!action||action.disabled){status.textContent='本期操作不可用（连肖最多5肖），请重新核对。';return;}
  wrapper.hidden=true;box.appendChild(wrapper);action.click();
  const feedback=wrapper.querySelector('[data-practical-result139]')?.textContent;
  wrapper.remove();
  if(box.isConnected)status.textContent=feedback||'请查看操作反馈；原推荐档案保持不变。';
 }
});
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
const style=document.createElement('style');style.textContent="\n.focus162-good{color:#146243}.focus162-miss{color:#9b302a}#fixed-review162 details{margin:6px 0}#fixed-review162 th,#fixed-review162 td{min-width:78px}.focus153-scroll{overflow:auto;max-width:100%}.focus153{border-collapse:collapse;width:100%;font-size:12px}\n.focus153 th,.focus153 td{vertical-align:top;text-align:left;border-bottom:1px solid #d5e0eb;padding:6px}\n.focus153 thead th{background:#edf4fc;color:#225078}.focus153 tbody th{width:24%;min-width:82px}\n.focus153 .focus153-window th{background:#edf4fc;color:#225078}.focus153-capture{margin-top:5px;font-weight:400}.focus153-capture small{display:block;color:#466076}\n.focus153-capture .focus153-opened{color:#79541d}.focus153-plays{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 10px}\n.focus153-line{margin:2px 0}.focus153-line>small:first-child{color:#345874;font-weight:700;white-space:nowrap}\n.focus153-verdict{color:#444b63;margin-left:4px;white-space:nowrap}.focus153-draw{margin:7px 0}\n@media(max-width:600px){.focus153-plays{grid-template-columns:1fr}.focus153 tbody th{width:31%;min-width:76px}.focus153 th,.focus153 td{padding:5px 4px}}";
document.head.appendChild(style);
})(window);
