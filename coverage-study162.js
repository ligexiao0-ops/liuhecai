(function(root){
'use strict';
const numbers=Array.from({length:49},(_,i)=>i+1),animals=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
const rules=[
 {key:'unseen',label:'近6期七球均未开出的号码',kind:'normal',select:n=>n===0},
 {key:'repeated',label:'近6期七球开出至少2次的号码',kind:'normal',select:n=>n>=2},
 {key:'quiet',label:'近6期只出现0–2期的生肖',kind:'linked',select:n=>n<=2},
 {key:'active',label:'近6期出现至少4期的生肖',kind:'linked',select:n=>n>=4}
];
function any(size,draw){
 let none=1;for(let i=0;i<draw;i++)none*=(49-size-i)/(49-i);
 return 1-none;
}
function partition(rows,day,calendar){
 const numberCount=new Map(numbers.map(n=>[n,0])),animalCount=new Map(animals.map(z=>[z,0]));
 const animalSizes=new Map(animals.map(z=>[z,0]));
 const zodiacSupported=day>=calendar.horseStart&&day<calendar.goatStart&&
  rows.every(r=>r.day>=calendar.horseStart&&r.day<calendar.goatStart);
 if(zodiacSupported)for(const n of numbers){
  const z=calendar.zodiacFor(n,day);animalSizes.set(z,animalSizes.get(z)+1);
 }
 for(const r of rows){
  const all=[...r.n,r.t];
  for(const n of all)numberCount.set(n,numberCount.get(n)+1);
  if(zodiacSupported)for(const z of new Set(all.map(n=>calendar.zodiacFor(n,r.day))))animalCount.set(z,animalCount.get(z)+1);
 }
 return rules.map(rule=>{
  const linked=rule.kind==='linked';
  if(linked&&!zodiacSupported)return null;
  const counts=linked?animalCount:numberCount,domain=linked?animals:numbers;
  const pool=domain.filter(value=>rule.select(counts.get(value)));
  return {rule,pool,base:pool.reduce((sum,v)=>sum+(linked?any(animalSizes.get(v),7):6/49),0)};
 });
}
function summarize(tests){
 const n=tests.length;
 if(!n)return {n:0,hit:0,expected:0,size:0,lift:null,band:null};
 const hit=tests.reduce((s,r)=>s+r.hit,0),expected=tests.reduce((s,r)=>s+r.expected,0),size=tests.reduce((s,r)=>s+r.size,0);
 const lift=(hit-expected)/size;
 const residual=tests.reduce((s,r)=>s+(r.hit-r.expected-lift*r.size)**2,0);
 const band=n>1?1.96*Math.sqrt(n*residual/(n-1))/size:null;
 return {n,hit,expected,size,lift,band};
}
function analyze(input,calendar=root.DrawCalendar160){
 const clean=new Map(),conflicts=new Set();
 for(const r of input||[]){
  const day=calendar.day(r.d||r.date),issue=calendar.issue(r.p,day);
  if(!day||!issue||!calendar.validNumbers(r.n,r.t))continue;
  const old=clean.get(issue),signature=String([...r.n].sort((a,b)=>a-b))+'|'+r.t;
  if(old&&(old.signature!==signature||old.day!==day))conflicts.add(issue);
  clean.set(issue,{...r,day,issue,signature});
 }
 const rows=[...clean.values()].filter(r=>!conflicts.has(r.issue)).sort((a,b)=>a.issue-b.issue),verified=[];
 const contiguous=seq=>seq.every((r,i)=>!i||calendar.isNextIssue(seq[i-1].issue,r.issue)&&seq[i-1].day<r.day);
 for(let i=6;i<rows.length;i++){
  const window=rows.slice(i-6,i+1);
  if(contiguous(window))verified.push(window);
 }
 const tests=new Map(rules.map(rule=>[rule.key,[]])),split=Math.floor(verified.length*.7);
 verified.forEach((seq,i)=>{
  const draw=seq.at(-1);
  const groups=partition(seq.slice(0,6),draw.day,calendar);
  for(const g of groups){
   if(!g?.pool.length)continue;
   const seen=g.rule.kind==='normal'?draw.n:[...new Set(draw.n.concat(draw.t).map(n=>calendar.zodiacFor(n,draw.day)))];
   tests.get(g.rule.key).push({size:g.pool.length,hit:g.pool.filter(v=>seen.includes(v)).length,
    expected:g.base,recent:i>=split});
  }
 });
 const last=rows.slice(-6),latest=last.at(-1);
 const current=last.length===6&&contiguous(last)?partition(last,latest.day,calendar):[];
 const items=rules.map(rule=>{
  const all=tests.get(rule.key),early=summarize(all.filter(r=>!r.recent)),recent=summarize(all.filter(r=>r.recent)),total=summarize(all);
  const direction=Math.sign(early.lift),stable=early.n>=25&&recent.n>=15&&direction===Math.sign(recent.lift)&&
   Math.abs(early.lift)>=.015&&Math.abs(recent.lift)>=.015&&Math.abs(total.lift)>total.band;
  return {rule,total,early,recent,signal:stable?direction:0,pool:current.find(x=>x?.rule.key===rule.key)?.pool||[]};
 });
 return {n:verified.length,latest,items};
}
const pct=(x)=>Number.isFinite(x)?(x*100).toFixed(1)+'%':'—';
function rate(row){return row.size?pct(row.hit/row.size)+' / '+pct(row.expected/row.size):'—';}
function render(input){
 const report=analyze(input);
 const significant=report.items.filter(r=>r.signal);
 const result=significant.length?significant.map(r=>r.rule.label+'的出现率在前后段均偏'+(r.signal>0?'高':'低')).join('；')+
  '。可把它用于候选池复核，单期仍有误排风险。':'目前没有规则在前段和近期都达到验证门槛。保留候选池，暂不据此排除。';
 return '<section class="card" id="coverage-study162"><h3>42码规律核验 · 正码与连肖</h3><p><b>'+result+'</b></p>'+
  '<p>每次只用目标期开奖前连续6期。共有 '+report.n+' 期可回看。表内为实开覆盖率 / 同范围随机基准。</p>'+
  '<div style="overflow:auto"><table><thead><tr><th>规则</th><th>前段</th><th>近期</th><th>累计命中</th></tr></thead><tbody>'+
  report.items.map(r=>'<tr><th>'+r.rule.label+'</th><td>'+r.early.n+'期 '+rate(r.early)+'</td><td>'+r.recent.n+'期 '+rate(r.recent)+'</td><td>'+
  r.total.hit+'/'+r.total.size+'（随机期望 '+r.total.expected.toFixed(1)+'）</td></tr>').join('')+'</tbody></table></div>'+
  '<details><summary>查看最近6期形成的候选范围</summary>'+report.items.map(r=>'<p>'+r.rule.label+' · '+r.pool.length+'项　'+
  (r.pool.length?(root.CandidateDisplay?.pool(r.pool)||r.pool.join('、')):'—')+'</p>').join('')+
  '<small>号码只核对6个正码，生肖按7球去重。此处衡量范围覆盖，整组全中以固定时点复盘表为准。</small></details></section>';
}
root.CoverageStudy162={analyze,render};if(typeof module!=='undefined')module.exports=root.CoverageStudy162;
})(typeof window==='undefined'?globalThis:window);
