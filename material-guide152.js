(function(root){
'use strict';
const keys=['te','specialZodiac','normal','z3','z3in2','z2','lx','pt','p7','exclude'];
const games={
 te:['特码与属性','只核对特码。大小、单双、波色、五行、合数、头尾都换成具体号码集合，再比较范围大小。'],
 specialZodiac:['特肖','只核对特码的生肖。根据当年号码表换算覆盖码数，同样三肖可能覆盖 12 或 13 码。'],
 normal:['平码范围','只核对 6 个正码，至少覆盖 1 个。另记中码数量，避免把大范围天然较高的覆盖率当成预测优势。'],
 z3:['三中三／复式','只核对 6 个正码。单组三码全中；8 码池至少中三个。主三码和池子分开留成绩。'],
 z3in2:['三中二','系统按所选三码中至少两个正码记覆盖，另记实际中 2 个还是 3 个。'],
 z2:['二中二','指定的两个号码均在 6 个正码内。多个两数组分别核对。'],
 lx:['连肖','用 7 球的去重生肖核对，整组全出现才算中。三连、四连、五连分开比较。'],
 pt:['资料平特一肖','资料录入的平特一肖按正码或特码任一球出现该肖核对。大数据的仅正码平肖另看。'],
 p7:['平特号码范围','网站明确写平特号码范围时，用 7 球核对至少中 1 个，单列成绩。'],
 exclude:['排除与交集','先分清杀的是正码、特码还是生肖。排除按其适用范围计算，特码杀项取剩余码再与同类资料取交集。']
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function choose(n,k){
 if(k<0||k>n)return 0;
 let value=1;
 for(let i=1;i<=k;i++)value=value*(n-i+1)/i;
 return value;
}
function coverage(width,drawCount,min){
 let count=0;
 for(let i=min;i<=Math.min(width,drawCount);i++)count+=choose(width,i)*choose(49-width,drawCount-i);
 return count/choose(49,drawCount);
}
const pct=x=>(100*x).toFixed(x<.01?3:1)+'%';
function classify(v){
 return v.action==='exclude'?'exclude':v.game==='te'&&v.kind==='生肖'?'specialZodiac':v.game;
}
function format(v){
 return v.values.map(x=>typeof x==='number'&&v.kind==='号码'?String(x).padStart(2,'0'):String(x)).join('、');
}
function panel({lot,target,activePeriod,sources,extract,draws,history,zodiac}){
 const current=sources.filter(s=>s.lot===lot&&+s.period===target);
 const stats=new Map(keys.map(k=>[k,{now:new Map(),raw:0,n:0,h:0,periods:new Set()}]));
 const seen=new Set();
 let pending=0;
 for(const row of current){
  for(const entry of row.entries){
   const claim=extract(entry);
   if(!claim){if(entry.status==='pending')pending++;continue;}
   const bucket=stats.get(classify(claim));if(!bucket)continue;
   const id=JSON.stringify([claim.action,claim.pool.slice().sort()]);
   const group=bucket.now.get(id)||{claim,title:entry.title,hosts:new Set()};
   let host='';
   try{host=new URL(entry.url||row.url).hostname;}catch{}
   if(host)group.hosts.add(host);
   bucket.raw++;
   bucket.now.set(id,group);
  }
 }
 const dr=new Map((draws||[]).filter(r=>r.n?.length===6&&new Set(r.n.concat(r.t)).size===7).map(r=>[Number(r.p),r]));
 const stored=(history||[]).slice();
 for(const source of sources){
  if(source.lot!==lot||+source.period>=target||!dr.has(+source.period))continue;
  for(const entry of source.entries){
   const c=extract(entry);
   if(c)stored.push({...c,lot,period:+source.period,source:source.url,title:entry.title});
  }
 }
 for(const r of stored){
  if(r.lot!==lot||r.period>=target||!r.pool?.length||!dr.has(r.period))continue;
  const bucket=stats.get(classify(r));if(!bucket)continue;
  const id=JSON.stringify([r.source,r.title,r.period,r.game,r.action,r.pool.slice().sort()]);
  if(seen.has(id))continue;
  seen.add(id);
  const audit=root.SourceJournal.grade(r,dr.get(r.period),zodiac);
  if(!audit)continue;
  bucket.n++;bucket.h+=audit.success?1:0;bucket.periods.add(r.period);
 }
 const validCount=[...stats.values()].reduce((a,g)=>a+g.now.size,0);
 const summary=validCount?'本期有 '+validCount+' 组可核对内容，来自 '+current.filter(s=>s.entries.some(e=>extract(e))).length+' 个入口。可按玩法查看重合和分歧。':'当前预测期缺少已验证的网页正文，待来源补齐后再做同类交叉验证。';
 let h='<section class="card" id="material-guide152"><h3>玩法分析与本期资料方案</h3><p><b>第'+target+'期</b> · '+esc(summary)+
  (pending?' 另有 '+pending+' 项待更新。':'')+(activePeriod!==target?' 上方历史资料与这里的本期方案分开。':'')+'</p>'+
  '<ol><li>先对齐彩种、期号和实采时间。以 20:30 和 21:00 的大数据分别做对照，保留各自的原版。</li>'+
  '<li>按玩法比对同口径的范围、组合和排除项。两站同一组合只列一次，来源重合供核查。</li>'+
  '<li>录入开奖后按原版复盘。比同宽随机基准，并同时记录命中次数和分母。</li></ol>'+
  '<button data-material-betting152>查看该彩种随榜参考</button>';
 for(const k of keys){
  const bucket=stats.get(k),[label,note]=games[k];
  const repeated=[...bucket.now.values()].filter(v=>v.hosts.size>=2).sort((a,b)=>b.hosts.size-a.hosts.size).slice(0,3);
  h+='<details><summary><b>'+label+'</b> · 当前 '+bucket.now.size+' 组</summary><p>'+note+'</p>'+
   (bucket.n?'<p>网页归档及个人留存复核 '+bucket.h+'/'+bucket.n+'（'+pct(bucket.h/bucket.n)+'），涉及 '+bucket.periods.size+
    ' 期。按逐条内容计算，同一资料去重。历史回读也列入这个口径。</p>':'<p>当前无已保存并完成开奖核对的样本。</p>')+
   (repeated.length?'<p>来源重合 '+repeated.map(v=>esc(v.title+'【'+format(v.claim)+'】')+'（'+v.hosts.size+' 域名）').join(' · ')+'</p>':'')+
   '</details>';
 }
 const examples=[['12 个特码',12/49],['3 肖覆盖 12 码',12/49],['8 码池至少中 3 个正码',coverage(8,6,3)],
  ['主三码全中',coverage(3,6,3)],['指定三码至少中二',coverage(3,6,2)],['二中二',coverage(2,6,2)]];
 return h+'<details><summary>同宽随机基准与解释</summary><p>按 49 个号码等概率、6 个正码不放回计算。多组或多版本分别核对，重叠组合的概率不能直接相加。</p><ul>'+
  examples.map(([label,rate])=>'<li>'+label+' '+pct(rate)+'</li>').join('')+'</ul></details></section>';
}
root.MaterialGuide152={panel};
document.addEventListener('click',e=>{if(e.target.closest?.('[data-material-betting152]'))switchTab('betting');});
})(window);
