/* Independent descriptive special-ball attribute study; frozen local records,
 * never fabricated past directions or a forecast of numerical odds. */
(function(root){'use strict';
const RULE='179.1',WINDOW=60,MIN=12,PRIOR=20,TEST=60,MIN_COND=8;
const NUMS=Array.from({length:49},(_,i)=>i+1);
const WAVE={红:[1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46],蓝:[3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48],绿:[5,6,11,16,17,21,22,27,28,32,33,38,39,43,44,49]};
const ELEMENT={金:[4,5,12,13,26,27,34,35,42,43],木:[8,9,16,17,24,25,38,39,46,47],水:[1,14,15,22,23,30,31,44,45],火:[2,3,10,11,18,19,32,33,40,41,48,49],土:[6,7,20,21,28,29,36,37]};
const wild=new Set([...'鼠虎兔龙蛇猴']);
const lookup=(groups,n)=>Object.keys(groups).find(k=>groups[k].includes(n))||null;
const calendar=()=>root.DrawCalendar160 || (typeof require==='function'?require('./draw-calendar160.js'):null);
const dims=[
  {key:'size',label:'大小',get:n=>n<=24?'小':'大'},
  {key:'parity',label:'单双',get:n=>n%2?'单':'双'},
  {key:'sumParity',label:'合数单双',get:n=>(Math.floor(n/10)+n%10)%2?'合单':'合双'},
  {key:'domestic',label:'家禽/野兽',get:(n,d)=>{const z=calendar()?.zodiacFor(n,d);return z?wild.has(z)?'野兽':'家禽':null;}},
  {key:'wave',label:'波色',get:n=>lookup(WAVE,n)},
  {key:'element',label:'五行',get:(n,d)=>d>='2026-02-17'&&d<'2027-02-06'?lookup(ELEMENT,n):null},
  {key:'tail',label:'尾数',get:n=>String(n%10)+'尾'},
  {key:'zodiac',label:'生肖',get:(n,d)=>calendar()?.zodiacFor(n,d)||null}
];
const clean=n=>Number.isInteger(n)&&n>=1&&n<=49;
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>Number.isFinite(x)?(x*100).toFixed(1)+'%':'—';
const plus=x=>Number.isFinite(x)?(x>=0?'+':'')+(x*100).toFixed(1)+'pp':'—';
const iso=x=>new Date(x).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
function normalize(rows){
  const c=calendar(),map=new Map(),dups=new Set();
  for(const r of rows||[]){
    const d=c?.day(r.d),p=c?.issue(r.p,d),n=r.t;
    if(!p||!d||Math.floor(p/1000)!==Number(d.slice(0,4))||!clean(n)||!c.validNumbers(r.n,n))continue;
    if(map.has(p))dups.add(p);
    map.set(p,{p,d,t:n});
  }
  for(const p of dups)map.delete(p);
  const sorted=[...map.values()].sort((a,b)=>a.p-b.p);
  return sorted.filter((r,i)=>i===0||r.d>sorted[i-1].d);
}
function baseFor(dim,day){
 const counts={};
 for(const n of NUMS){const a=dim.get(n,day);if(a==null)return null;counts[a]=(counts[a]||0)+1;}
 return Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v/49]));
}
function choose(dim,history,day){
 const base=baseFor(dim,day);
 if(!base)return {key:dim.key,label:dim.label,value:null,why:'映射待核对'};
 const window=history.slice(-WINDOW),known=window.map(r=>({r,v:dim.get(r.t,r.d)})).filter(x=>x.v!=null);
 const prev=known.at(-1),conditional=[];
 if(prev&&window.at(-1)?.p===prev.r.p){
   for(let i=1;i<window.length;i++){
      const a=window[i-1],b=window[i],v=dim.get(b.t,b.d);
      if(calendar().isNextIssue(a.p,b.p)&&dim.get(a.t,a.d)===prev.v&&v!=null)conditional.push(v);
   }
 }
 const use=conditional.length>=MIN_COND&&known.length>=MIN;
 const sample=use?conditional:known.map(x=>x.v);
 const count={};
 for(const v of sample)if(v in base)count[v]=(count[v]||0)+1;
 const vals=Object.keys(base).map(v=>({v,base:base[v],share:((count[v]||0)+PRIOR*base[v])/(sample.length+PRIOR)}));
 vals.sort((a,b)=>b.share-a.share||b.base-a.base||a.v.localeCompare(b.v,'zh-CN'));
 const top=vals[0];
 return {key:dim.key,label:dim.label,value:top.v,base:top.base,sample:sample.length,
   observed:(count[top.v]||0),why:known.length<MIN?'样本不足·基准平滑观察':use?'上期同属性后续分布':'最近已开奖属性频率',model:top.share};
}
function evaluate(rows,dim){
 let n=0,hit=0,expected=0;
 for(let i=Math.max(MIN,rows.length-TEST);i<rows.length;i++){
   const row=rows[i],prior=rows.slice(0,i);
   if(!calendar().isNextIssue(prior.at(-1).p,row.p))continue;
   const a=choose(dim,prior,row.d),actual=dim.get(row.t,row.d);
   if(a.value==null||actual==null)continue;
   n++;hit+=a.value===actual?1:0;expected+=a.base;
 }
 return {n,hit,rate:n?hit/n:null,base:n?expected/n:null,edge:n?(hit-expected)/n:null};
}
function research(rows,target){
 const normalized=normalize(rows),period=calendar()?.issue(target.p,target.d),day=calendar()?.day(target.d);
 if(!period||!day)return null;
 const history=normalized.filter(r=>r.p<period&&r.d<day);
 const prev=history.at(-1);
 const complete=!!prev&&calendar().isNextIssue(prev.p,period);
 return {rule:RULE,period,day,asOf:prev?.p||null,asOfDay:prev?.d||null,complete,rows:dims.map(dim=>({...choose(dim,history,day),test:evaluate(history,dim)}))};
}
const key=lot=>'te-attribute-review179:'+lot;
function read(lot,storage){
 try{const x=JSON.parse(storage.getItem(key(lot))||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch(_){return {};}
}
function captureAllowed(lot,result,allRows,now,windowMode,preDraw){
 if(windowMode||!result?.complete||!Number.isFinite(now)||allRows.some(r=>{
 const p=calendar().issue(r.p,r.d);return p&&p>=result.period;
 }))return false;
 const early=Date.parse(result.day+'T20:00:00+08:00'),late=Date.parse(result.day+'T21:20:00+08:00');
 if(!Number.isFinite(early)||now>=late)return false;
 // Daily Macau number and date must agree; HK is not a daily draw and needs explicit calendar confirmation.
 if(lot==='xa'||lot==='la'){
  if(calendar().stepDay(result.asOfDay,1)!==result.day||calendar().periodOn(result.day)!==result.period%1000)return false;
 }else if(lot==='gc'){
  if(root.BettingSlots82?.confirmedHongKongDay(result.period)!==result.day)return false;
 }else return false;
 // Any same-source indication the issue is already settled overrides the early calendar gate.
 if(preDraw?.lot===lot&&(Number(preDraw.issue)>result.period||
 Number(preDraw.issue)===result.period&&preDraw.resultSeenAtCollection===true))return false;
 if(now<early)return true;
 // A later save is allowed ONLY on a fresh, same-issue actual observation explicitly marked not yet drawn.
 // It is not inferred from an absent local result, cached rank data, or the device time alone.
 const at=Date.parse(preDraw?.collectedAt||''),updated=calendar().day(preDraw?.websiteUpdatedAt);
 const atDay=Number.isFinite(at)?new Date(at+28800000).toISOString().slice(0,10):null;
 return preDraw?.lot===lot&&Number(preDraw.issue)===result.period&&
 preDraw.resultSeenAtCollection===false&&['A','B'].includes(preDraw.sourceId)&&
 atDay===result.day&&updated===result.day&&now-at>=0&&now-at<=180000;
}
function freeze(lot,result,rows,{now=Date.now(),storage=root.localStorage,windowMode=false,preDraw=null}={}){
 if(!storage||!result)return {record:null,state:'unavailable'};
 let existing=read(lot,storage);
 if(existing[result.period])return {record:existing[result.period],state:'frozen'};
 if(!captureAllowed(lot,result,rows,now,windowMode,preDraw))return {record:null,state:'not-frozen'};
 if(!result.rows.some(r=>r.value!=null))return {record:null,state:'unavailable'};
 const record={...result,lot,savedAt:new Date(now).toISOString(),captureBasis:now<Date.parse(result.day+'T20:00:00+08:00')?'early-calendar':'same-issue-live-pre-draw'};
 try{
   storage.setItem(key(lot),JSON.stringify({...existing,[result.period]:record}));
   const verify=read(lot,storage)[result.period];
   return verify?{record:verify,state:'saved'}:{record:null,state:'storage-error'};
 }catch(_){return {record:null,state:'storage-error'};}
}
function audit(record,allRows){
 const draw=normalize(allRows).find(x=>x.p===record.period&&x.d===record.day);
 if(!draw)return {waiting:true,rows:[],hit:0,n:0};
 const rows=dims.map(dim=>{
   const obs=(record.rows||[]).find(r=>r.key===dim.key),actual=dim.get(draw.t,draw.d);
   return {key:dim.key,label:dim.label,value:obs?.value??null,actual,hit:obs?.value!=null&&actual!=null?obs.value===actual:null};
 });
 const ready=rows.filter(r=>r.hit!==null);
 return {waiting:false,draw,rows,n:ready.length,hit:ready.filter(r=>r.hit).length};
}
function renderStudy(record){
 return '<div style="overflow-x:auto"><table style="min-width:460px;width:100%;font-size:12px"><thead><tr><th>属性</th><th>观察方向</th><th>历史信号／样本</th><th>近60期滚动核对</th><th>随机覆盖基准</th></tr></thead><tbody>'+
 record.rows.map(r=>{const t=r.test||{};return '<tr><td>'+safe(r.label)+'</td><td><strong style="color:#245892">'+safe(r.value||'待核对')+'</strong></td><td>'+safe(r.why)+'<br><small>实际频次 '+(r.sample?r.observed+'/'+r.sample:'—')+'</small></td><td>'+(t.n?t.hit+'/'+t.n+' '+pct(t.rate):'样本不足')+'</td><td>'+pct(t.base)+'<br><small>差值 '+plus(t.edge)+'</small></td></tr>';}).join('')+'</tbody></table></div>';
}
function renderAudit(record,a){
 if(a.waiting)return '<p>第'+safe(record.period)+'期尚无同彩种、同日期开奖结果，待核对。</p>';
 return '<h4>第'+safe(record.period)+'期 冻结记录复盘：'+a.hit+'/'+a.n+'项一致</h4><p>开奖号：<strong>'+String(a.draw.t).padStart(2,'0')+'</strong>　保存：'+safe(iso(record.savedAt))+'</p><div style="overflow-x:auto"><table style="min-width:320px;width:100%;font-size:12px"><tr><th>属性</th><th>当时观察方向</th><th>实际</th><th>核对</th></tr>'+
 a.rows.map(r=>'<tr><td>'+safe(r.label)+'</td><td>'+safe(r.value||'未记录')+'</td><td>'+safe(r.actual||'待核对')+'</td><td>'+(r.hit===null?'—':r.hit?'<b style="color:#167249">✓ 一致</b>':'<b style="color:#b32632">✗ 不一致</b>')+'</td></tr>').join('')+'</table></div>';
}
function panel({lot,targetPeriod,targetDate,rows,windowMode=false,mode='te',now=Date.now(),storage=root.localStorage,preDraw=null}){
 if(!['xa','la','gc','xgc'].includes(lot)||!calendar())return '';
 try{
   const result=mode==='te'?research(rows,{p:targetPeriod,d:targetDate}):null;
   const recs=()=>Object.values(read(lot,storage)).filter(r=>r&&r.lot===lot&&Array.isArray(r.rows)).sort((a,b)=>b.period-a.period);
   let h='<section class="card" id="te-attribute-review179" style="border:2px solid #6ba9ae;color:#20384c"><h3 style="color:#166b60">🎯 特码八项属性观察 · 开奖后逐期核对</h3>';
   h+='<p style="font-size:11px">每项独立显示历史研究方向（不是必出，不可视为可靠预测），不使用投注金额，也不自动修改排除设定。固定取最近60期；同属性后续样本≥8时用转移分布，否则用历史频率，按49码覆盖率平滑。回测每期仅使用此前记录；随机基准按该期选中属性所含号码数/49，不能只看百分比。</p>';
   if(mode==='te'&&result){
     const f=freeze(lot,result,rows,{now,storage,windowMode,preDraw}),shown=f.record||result;
     h+='<p>第<strong>'+safe(shown.period)+'</strong>期 · 数据截至 '+safe(shown.asOf||'无')+'期　'+(f.record?'📌 本设备已冻结 '+safe(iso(f.record.savedAt)):'⚠️ 本期未存档（未满足开奖前保存条件、日历未确认、回退窗口或保存失败时不补录）')+'</p>';
     h+=renderStudy(shown);
     h+='<p style="font-size:11px">“观察方向”不是多个条件必须同时成立；实际结果只按单项核对。北京时间20:00前仅完整期号及明确日历可保存；20:00至21:20须有3分钟内同彩同期源站实读且明确尚未开奖（可先在大数据点击即时获取）；21:20后不补录。港彩必须有明确日历。开奖前首次保存后不覆盖，未保存不计成绩。</p>';
   }
   const records=recs(),settled=records.map(r=>({r,a:audit(r,rows)})).filter(x=>!x.a.waiting);
   const newest=settled[0];
   if(newest)h+=renderAudit(newest.r,newest.a);
   else h+='<p>尚无已开奖的真实冻结记录；不会事后填造。历史滚动核对与真实冻结成绩分开。</p>';
   if(settled.length){
     const by=dims.map(dim=>{const x=settled.flatMap(s=>s.a.rows.filter(r=>r.key===dim.key&&r.hit!==null));return {label:dim.label,n:x.length,hit:x.filter(r=>r.hit).length};});
     h+='<details><summary>本设备累计真实核对（'+settled.length+'期）</summary><div style="display:flex;flex-wrap:wrap;gap:5px">'+by.map(x=>'<span style="padding:5px;background:#eef5f9;border-radius:5px">'+safe(x.label)+' '+x.hit+'/'+x.n+'</span>').join('')+'</div>'+settled.slice(1,60).map(x=>'<details><summary>'+safe(x.r.period)+'期 · '+x.a.hit+'/'+x.a.n+'项</summary>'+renderAudit(x.r,x.a)+'</details>').join('')+'</details>';
   }
   h+='<p style="font-size:11px;color:#756033">仅本设备留档。跨设备或清理缓存可能缺记录；缺失不补造。各维有重叠，合计不是中奖概率。</p></section>';
   return h;
 }catch(e){return '<section class="card" id="te-attribute-review179"><h3>特码属性观察</h3><p>当前数据不能验证，暂不生成或保存观察。</p></section>';}
}
const api={dims,normalize,baseFor,choose,evaluate,research,freeze,audit,panel};
root.TeAttributeReview179=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
