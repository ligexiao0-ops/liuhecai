(function(root){
'use strict';
const balls=Array.from({length:49},(_,i)=>i+1);
const cutoff='2026-02-17';
let chineseCalendar;
const pct=n=>Number.isFinite(n)?(100*n).toFixed(1)+'%':'—';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function day(row){
 const input=String(row?.date||row?.d||'');
 const short=input.match(/^(\d{1,2})\/(\d{1,2})$/);
 const value=short?'2026-'+short.slice(1).map(x=>x.padStart(2,'0')).join('-'):input.slice(0,10);
 const stamp=Date.parse(value+'T12:00:00+08:00');
 return /^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===value?value:null;
}
function lunarDay(row){
 const date=day(row);
 if(!date)return null;
 try{
  chineseCalendar??=new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Asia/Shanghai',day:'numeric'});
  const parts=chineseCalendar.formatToParts(new Date(date+'T12:00:00+08:00'));
  const n=Number(parts.find(p=>p.type==='day')?.value);
  return Number.isInteger(n)&&n>=1&&n<=30?n:null;
 }catch{return null;}
}
function valid(row){
 return Number.isInteger(row?.p)&&Array.isArray(row.n)&&row.n.length===6&&
  row.n.concat(row.t).every(n=>balls.includes(n))&&new Set(row.n.concat(row.t)).size===7&&!!day(row);
}
function cohort(history){
 const groups=new Map();
 for(const row of history)if(Number.isInteger(row?.p)){
  if(!groups.has(row.p))groups.set(row.p,[]);
  groups.get(row.p).push(row);
 }
 const rows=[],conflicts=[];
 for(const [p,group] of groups){
  const first=group[0],key=r=>JSON.stringify([day(r),r.n,r.t]);
  if(group.some(r=>!valid(r)||key(r)!==key(first)))conflicts.push(p);
  else rows.push(first);
 }
 rows.sort((a,b)=>a.p-b.p);
 return {rows,conflicts};
}
function adjacent(a,b){
 return !!a&&(root.DrawCalendar160?root.DrawCalendar160.recordsConsecutive(a,b):b.p===a.p+1&&day(a)<day(b));
}
function summarize(tests){
 const n=tests.length,h=tests.filter(x=>x.ok).length;
 return {n,h,rate:n?h/n:null,baseline:n?tests.reduce((sum,t)=>sum+t.base,0)/n:null,tests};
}
function divide(tests){
 const cut=Math.floor(tests.length*.7);
 return {...summarize(tests),early:summarize(tests.slice(0,cut)),late:summarize(tests.slice(cut))};
}
function distinct(values){return [...new Set(values)];}
function killStudy(clean,formulas,zod,order){
 const tests=[],byFormula=new Map(formulas.map(f=>[f.id,[]]));
 const predictions=row=>formulas.map(f=>{
  const code=f.fn(row),value=order[code-1];
  return {id:f.id,description:f.desc,value:value||null};
 });
 for(let i=1;i<clean.rows.length;i++){
  const source=clean.rows[i-1],target=clean.rows[i];
  if(!adjacent(source,target)||day(source)<cutoff||day(target)>'2027-02-05')continue;
  const actual=zod(target.t),checks=predictions(source);
  const hits=checks.filter(check=>check.value),bad=hits.filter(check=>check.value===actual);
  for(const check of hits)byFormula.get(check.id).push({ok:check.value!==actual,base:1-balls.filter(n=>zod(n)===check.value).length/49,period:target.p});
  const pool=distinct(hits.map(check=>check.value));
  if(!pool.length)continue;
  tests.push({period:target.p,actual,number:target.t,checks,bad,pool,full:hits.length===formulas.length,
   ok:bad.length===0,base:1-balls.filter(n=>pool.includes(zod(n))).length/49});
 }
 const latest=clean.rows.at(-1),current=latest&&day(latest)>=cutoff&&day(latest)<='2027-02-05'?predictions(latest):[];
 return {full:divide(tests.filter(test=>test.full)),active:divide(tests),current,latest,
  formulas:formulas.map(f=>({...f,...divide(byFormula.get(f.id))})),conflicts:clean.conflicts};
}
function series(history,attrs,{lag=6,min=8}={}){
 const clean=cohort(history),rows=clean.rows;
 const attributes=Object.entries(attrs).map(([name,fn])=>{
  const domain=distinct(balls.map(fn));
  const chance=Object.fromEntries(domain.map(v=>[v,balls.filter(n=>fn(n)===v).length/49]));
  const counts=Array.from({length:7},()=>new Map());
  const tests=Array.from({length:8},()=>[]);
  const inputs=row=>row.n.slice().sort((a,b)=>a-b).concat(row.t).map(fn);
  const get=(i,v)=>{
   const bucket=counts[i].get(v);
   if(!bucket||bucket.n<min)return null;
   const rates=domain.map(value=>({value,edge:((bucket.h[value]||0)+12*chance[value])/(bucket.n+12)-chance[value]}));
   return rates;
  };
  const top=rates=>rates?.slice().sort((a,b)=>b.edge-a.edge)[0]?.value;
  const predict=row=>{
   const rates=inputs(row).map((v,i)=>get(i,v)),normalRates=rates.slice(0,6).filter(Boolean);
   const blended=normalRates.length>=3?domain.map((value,i)=>({value,edge:normalRates.reduce((sum,row)=>sum+row[i].edge,0)/normalRates.length})):null;
   return [...rates.map(top),top(blended)];
  };
  const systemTests=[[],[],[]];
  const hotRules=values=>{
   if(values.length<15)return [null,null,null];
   const freq=(xs,v)=>xs.filter(x=>x===v).length;
   const hot=(len,min)=>domain.filter(v=>freq(values.slice(-len),v)>=min);
   const recent=values.slice(-Math.min(values.length,100));
   const lastSeen=v=>recent.lastIndexOf(v);
   const miss=domain.slice().sort((a,b)=>lastSeen(a)-lastSeen(b))[0];
   return [hot(lag,2),hot(15,2),[miss]];
  };
  let segment=[];
  for(let i=0;i<rows.length;i++){
   const row=rows[i],back=rows[i-1];
   const season=!['生肖','五行'].includes(name)||day(row)>=cutoff&&day(row)<='2027-02-05';
   if(!season){segment=[];continue;}
   const actual=fn(row.t);
   if(adjacent(back,row)&&segment.length){
    const choices=predict(back);
    choices.forEach((value,k)=>{
     if(value===undefined)return;
     tests[k].push({period:row.p,value,actual,ok:value===actual,base:chance[value]});
    });
    if(name==='生肖')hotRules(segment).forEach((pool,k)=>{
     if(!pool?.length||pool.length===domain.length)return;
     const found=pool.includes(actual),width=pool.reduce((a,v)=>a+chance[v],0);
     systemTests[k].push({period:row.p,value:pool.join('、'),actual,ok:k<2?!found:found,base:k<2?1-width:width});
    });
    inputs(back).forEach((v,k)=>{
     const bucket=counts[k].get(v)||{n:0,h:{}};
     bucket.n++;bucket.h[actual]=(bucket.h[actual]||0)+1;
     counts[k].set(v,bucket);
    });
   }else segment=[];
   segment.push(actual);
  }
  const last=rows.at(-1),current=last?predict(last):[];
  return {name,current,rules:tests.map(divide),systemTests:systemTests.map(divide),hot:last?hotRules(segment):[]};
 });
 const group=[6,7].map(index=>{
  const byPeriod=new Map();
  for(const a of attributes)for(const test of a.rules[index].tests){
   if(!byPeriod.has(test.period))byPeriod.set(test.period,[]);
   byPeriod.get(test.period).push({name:a.name,...test});
  }
  return divide([...byPeriod].sort(([a],[b])=>a-b).map(([period,checks])=>({
   period,
   value:checks.map(test=>test.name+' '+test.value).join('、'),
   actual:checks.filter(test=>!test.ok).map(test=>test.name+' '+test.actual).join('、')||'全部符合',
   ok:checks.every(test=>test.ok),
   base:balls.filter(n=>checks.every(test=>attrs[test.name](n)===test.value)).length/49
  })));
 });
 return {clean,attributes,group};
}
function table(headers,rows){
 return '<div style="max-width:100%;overflow-x:auto"><table style="width:100%;min-width:560px"><thead><tr>'+
  headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+
  row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const result=s=>s.n?s.h+'/'+s.n+' · '+pct(s.rate):'暂无样本';
const recent=s=>s.tests.slice(-10).reverse();
const proof=s=>s.n<20||s.late.n<10?'样本不足':s.early.rate>s.early.baseline&&s.late.rate>s.late.baseline?
 '前后段均高于同宽基准，待新期验证':'前后段未同时超过同宽基准';
function killView(report){
 const latest=report.active.tests.at(-1),end=report.latest?.p;
 const current=report.current.filter(r=>r.value),pool=distinct(current.map(r=>r.value));
 const summary=[['十条齐全的整组',report.full],['每期已算出的公式整组',report.active]];
 const actions=pool.length&&end+1===NEXT&&typeof PracticalActions!=='undefined'?
  PracticalActions.buttons(balls.filter(n=>pool.includes(gz(n))),'te','十大杀肖公式排除范围','exclude'):'';
 return '<section class="card" id="kill-accuracy142"><h3>十大杀肖 · 整期回测与逐条失手</h3>'+
  '<p>只核对特肖。每期排除肖取并集，任一公式排到实开特肖，该期整组记错；相同生肖只排一次。原开奖日期转换为农历日供第10条计算。</p>'+
  table(['核对范围','准期／有效期','同宽随机','后30%准期／有效期','验证结论'],summary.map(([label,s])=>[label,result(s),pct(s.baseline),result(s.late),proof(s)]))+
  '<p>十条中缺公式的期数 '+(report.active.n-report.full.n)+'，已触发组另列。'+(latest&&latest.period===end?'最近核对第'+latest.period+'期，实开'+latest.actual+latest.number+'，整组'+(latest.ok?'准':'错 · 失手 #'+latest.bad.map(x=>x.id).join('、#'))+'。':'')+'</p>'+
  (end&&pool.length?'<p><b>第'+(end+1)+'期公式排除范围</b> 【'+esc(pool.join('、'))+'】 · '+current.length+'条已计算 '+actions+'</p>':'')+
  table(['编号','公式','本期排除肖','历史准期／有效期','同宽随机','后30%','最近一期'],report.formulas.map(f=>[
   '#'+f.id,f.desc,report.current.find(r=>r.id===f.id)?.value||'输入不足',result(f),pct(f.baseline),result(f.late),
   latest?.period===end?(latest.checks.find(c=>c.id===f.id)?.value?(latest.bad.some(c=>c.id===f.id)?'错':'准'):'缺资料'):'待核对'
  ]))+
  '<details><summary>逐期查看整组结果和失手公式</summary>'+table(['目标期','各公式排除','实开特肖','整组核对','失手公式'],report.active.tests.slice().reverse().map(t=>[
   t.period,t.checks.map(c=>'#'+c.id+' '+(c.value||'缺')).join(' / '),t.actual+t.number,t.ok?'准':'错',t.bad.map(c=>'#'+c.id+' '+c.value).join('、')||'—'
  ]))+'</details></section>';
}
const posNames=['升序第1正码','升序第2正码','升序第3正码','升序第4正码','升序第5正码','升序第6正码','上期特号','六位置综合'];
function attributesView(report,mode){
 const render=(name,current,s)=>[name,current??'未触发',result(s),pct(s.baseline),result(s.late),proof(s)];
 const all=report.attributes.flatMap(a=>a.rules.map((s,i)=>[a.name,i,a.current[i],s]));
 const summary=all.filter(([,i])=>mode==='pa'?i===7:i===6).map(([name,,value,s])=>render(name,value,s));
 const detailRows=all.filter(([,i])=>mode==='pa'?i<6:i===6).map(([name,i,value,s])=>render(name+' · '+posNames[i],value,s));
 const te=report.attributes.find(row=>row.name==='生肖');
 const hotLabels=['近6期出现≥2次 · 排除特肖','近15期出现≥2次 · 排除特肖','近100期最久未出 · 观察特肖'];
 const heads=['规则','当前取值','历史准期／有效期','同宽随机','后30%','验证结论'];
 const selected=all.filter(([,i])=>mode==='pa'?i===7:i===6);
 const combined=report.group[mode==='pa'?1:0];
 return '<section class="card" id="attribute-accuracy142"><h3>'+ (mode==='pa'?'正码→特码 · 逐期准确率':'特码分析 · 逐期准确率')+
  '</h3><p>属性候选由此前条件分布计算，每期用当时已有结果，缺期不跨接。按候选实际对应码数计算随机基准。后30%按时间顺序核对。</p>'+
  table(heads,summary.concat([render('当期已触发属性整组','任一项错则整期错',combined)]))+(mode==='tea'?'<h4>特码生肖热度与遗漏</h4>'+table(heads,te.systemTests.map((s,i)=>render(hotLabels[i],te.hot[i]?.join('、')||undefined,s))):'')+
  (mode==='pa'?'<details><summary>六个正码位置各属性准确率</summary>'+table(heads,detailRows)+'</details>':'')+
  '<details><summary>最近逐期核对</summary>'+selected.concat([['已触发属性整组',null,null,combined]]).map(([name,,,s])=>'<h4>'+esc(name)+'</h4>'+table(['目标期','预测取值','核对结果','判定'],recent(s).map(t=>[t.period,t.value,t.actual,t.ok?'准':'错']))).join('')+'</details>'+
  (report.clean.conflicts.length?'<p>已跳过疑似冲突或无效期 '+esc(report.clean.conflicts.join('、'))+'。</p>':'')+'</section>';
}
const cache=new Map();
function panel(mode){
 if(!['pa','tea','te'].includes(mode))return '';
 const key=JSON.stringify([CUR_LOT,mode,DR.map(r=>[r.p,r.d||r.date,r.n,r.t]),mode==='te'?VF_KILL_ZOD_FORMULAS.map(f=>f.desc):null]);
 if(cache.has(key))return cache.get(key);
 const attrs={'大小':gsz,'单双':gpar,'合数单双':ghe,'家野':gfam,'五行':gwx,'波色':gwv,'生肖':gz,'尾数':n=>n%10,'合数值':n=>Math.floor(n/10)+n%10};
 const html=mode==='pa'?attributesView(series(DR,attrs),mode):mode==='tea'?attributesView(series(DR,attrs),mode)+killView(killStudy(cohort(DR),VF_KILL_ZOD_FORMULAS,gz,ZOD_ORDER)):killView(killStudy(cohort(DR),VF_KILL_ZOD_FORMULAS,gz,ZOD_ORDER));
 cache.set(key,html);
 if(cache.size>7)cache.delete(cache.keys().next().value);
 return html;
}
root.Accuracy142={panel,day,lunarDay,cohort,killStudy,series};
if(typeof module!=='undefined')module.exports=root.Accuracy142;
})(typeof window==='undefined'?globalThis:window);
