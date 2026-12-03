(function(root){
'use strict';
const WIDTH=10,MINIMUM=24,ALPHA=.05/8;
const chinaTime=value=>{
 const t=Date.parse(value);
 return Number.isFinite(t)?new Date(t+28800000).toISOString().slice(0,19):'';
};
const ball=n=>Number.isInteger(n)&&n>=1&&n<=49;
const validDraw=r=>Array.isArray(r?.n)&&r.n.length===6&&new Set(r.n.concat(r.t)).size===7&&r.n.concat(r.t).every(ball);
const day=(value,year)=>/^\d{2}\/\d{2}$/.test(value||'')?year+'-'+value.replace('/','-'):String(value||'').slice(0,10);
const signature=r=>[...r.n].sort((a,b)=>a-b).concat(r.t).join(',');
function validRank(s,date,from,to,lastAt=0){
 const local=chinaTime(s?.collectedAt);
 return !s?.resultSeenAtCollection&&local.slice(0,10)===date&&local.slice(11)>=from&&local.slice(11)<to&&
  Date.parse(s.collectedAt)>lastAt&&day(s.websiteUpdatedAt)===date&&Array.isArray(s.numbers)&&
  s.numbers.length===49&&new Set(s.numbers).size===49&&s.numbers.every(ball);
}
function outcome(s,draw){
 const pool=s.numbers.slice(0,WIDTH);
 return {normal:draw.n.filter(n=>pool.includes(n)),special:pool.includes(draw.t)};
}
function upperTail(wins,total){
 if(!total)return 1;
 let probability=2**(-total),sum=0;
 for(let i=0;i<=total;i++){
  if(i>=wins)sum+=probability;
  probability*= (total-i)/(i+1);
 }
 return Math.min(1,sum);
}
function measure(rows,game){
 const n=rows.length,score=x=>game==='z3'?x.normal.length:Number(x.special);
 const before=rows.reduce((a,r)=>a+score(r.before),0),after=rows.reduce((a,r)=>a+score(r.after),0);
 const wins=rows.filter(r=>score(r.after)>score(r.before)).length,losses=rows.filter(r=>score(r.after)<score(r.before)).length;
 const hit=x=>game==='z3'?x.normal.length>=3:x.special;
 return {n,before,after,wins,losses,baseHits:rows.filter(r=>hit(r.before)).length,changedHits:rows.filter(r=>hit(r.after)).length,p:upperTail(wins,wins+losses)};
}
function analyze(periods,game,target,draws=[]){
 if(!['z3','te'].includes(game))return null;
 const byDraw=new Map();
 for(const row of draws){
  if(!validDraw(row))continue;
  const period=Number(row.p??row.period);
  if(!byDraw.has(period))byDraw.set(period,[]);
  byDraw.get(period).push(row);
 }
 const pairs={early:[],last:[],closing:[]},seen=new Set();
 for(const row of (periods||[]).slice().sort((a,b)=>a.issue-b.issue)){
  const {issue,period,result,changeWindows:w}=row;
  if(!validDraw(result)||!w||!Number.isInteger(issue)||issue%1000!==period||
   !(period<target)||seen.has(issue)||day(result.date)!==w.date)continue;
  const official=byDraw.get(period)||[];
  if(official.some(r=>signature(r)!==signature(result)||day(r.date||r.d,String(issue).slice(0,4))!==w.date))continue;
  if(!validRank(w.baseline,w.date,'21:00:00','21:01:01'))continue;
  seen.add(issue);
  const before=outcome(w.baseline,result),afterBaseline=Date.parse(w.baseline.collectedAt);
  for(const [key,from,to] of [['early','21:01:00','21:16:00'],['last','21:01:00','21:30:00'],['closing','21:30:00','21:31:01']]){
   const snap=w[key];
   if(validRank(snap,w.date,from,to,afterBaseline))pairs[key].push({
    period,date:w.date,collectedAt:snap.collectedAt,websiteUpdatedAt:snap.websiteUpdatedAt,before,after:outcome(snap,result)
   });
  }
 }
 const early=measure(pairs.early,game),split=Math.floor(early.n/2);
 const first=measure(pairs.early.slice(0,split),game),second=measure(pairs.early.slice(split),game);
 const expected=(game==='z3'?6:1)*WIDTH/49;
 const adjust=early.n>=MINIMUM&&[first,second].every(m=>m.after>m.before&&m.before<m.n*expected)&&early.p<=ALPHA;
 return {weight:adjust ? .5 : 1,early,last:measure(pairs.last,game),closing:measure(pairs.closing,game),pairs,minimum:MINIMUM,expected};
}
function escape(value){
 return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function render(report,game,heading){
 if(!report)return '';
 const rate=m=>m.n?m.baseHits+'/'+m.n+' → '+m.changedHits+'/'+m.n:'无配对';
 const normal=game==='z3',metric=normal?'前10码至少中 3 正码':'中特';
 const count=v=>normal?(v.normal.map(n=>String(n).padStart(2,'0')).join('、')||'0 个'):(v.special?'中':'未中');
 const summary=(label,m)=>'<li>'+label+' · '+m.n+' 期 · '+metric+' '+rate(m)+
  (normal&&m.n?' · 平均中正码 '+(m.before/m.n).toFixed(2)+' → '+(m.after/m.n).toFixed(2):'')+'</li>';
 return '<div><b>'+escape(heading)+'</b><ul>'+
  summary('21:00 → 截至 21:15 实采',report.early)+summary('21:00 → 21:30 前末次变化',report.last)+
  summary('21:00 → 21:30 固定留档',report.closing)+'</ul><p>'+
  (report.weight<1?'早段配对达到校正条件。21:00 号码榜热度分降为原来一半。':
   report.early.n<report.minimum?'早段配对尚少于 '+report.minimum+' 期，保留现有评分。':'前后两组的核对未达到校正条件，保留现有评分。')+'</p>'+
  (report.pairs.early.length?'<details><summary>最近 8 期实采和命中明细</summary>'+
   report.pairs.early.slice(-8).reverse().map(r=>'<p>第'+r.period+'期 · '+escape(r.date)+' · 实采 '+escape(chinaTime(r.collectedAt).slice(11))+
    ' · 源站 '+escape(r.websiteUpdatedAt)+'<br>21:00 '+count(r.before)+' → 更新后 '+count(r.after)+'</p>').join('')+'</details>':'')+'</div>';
}
const api={analyze,render};
root.BettingCalibration149=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
