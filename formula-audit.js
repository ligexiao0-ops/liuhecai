(function(root){'use strict';
function run(rows,make,action='track',game='te',position=null){
 let n=0,h=0,b=0;const events=[];
 for(let i=0;i<rows.length-1;i++){
  const a=rows[i],next=rows[i+1];
  if(root.DrawCalendar160?!root.DrawCalendar160.recordsConsecutive(a,next):next.p!==a.p+1||root.Accuracy142&&root.Accuracy142.day(a)>=root.Accuracy142.day(next))continue;
  let pool;
  try{pool=[...new Set(make(a,rows.slice(0,i+1),i))].filter(n=>Number.isInteger(n)&&n>=1&&n<=49);}catch{continue;}
  if(!pool.length)continue;
  const actual=position!==null?next.n[position]:game==='normal'?next.n:next.t;
  if(!actual)continue;
  const hit=Array.isArray(actual)?actual.some(n=>pool.includes(n)):pool.includes(actual);
  const success=action==='exclude'?!hit:hit;
  n++;h+=Number(success);
  let miss=1;for(let j=0;j<6;j++)miss*=Math.max(0,49-pool.length-j)/(49-j);
  const base=position!==null?null:game==='normal'?1-miss:pool.length/49;
  if(base!==null)b+=action==='exclude'?1-base:base;
  events.push({source:a.p,target:next.p,success,actual,pool});
 }
 return {n,h,rate:n?h/n:null,baseline:n&&position===null?b/n:null,events};
}
const normalMath=new Set(['M1','M2','M5','M10','M11','M19','M20','M21','M22','M23','M24','M25','M26']);
const undefinedTargets=new Set(['M7','M8','M9','M16','M18','M28','M29','M32']);
const positions={M3:3,M4:3,M13:1};
function scope(formula){
 if(undefinedTargets.has(formula.id))return null;
 const position=positions[formula.id]??null;
 return {position,game:position!==null||normalMath.has(formula.id)||formula.predict==='ping_tail'?'normal':'te'};
}
root.FormulaAudit={run,scope};if(typeof module!=='undefined')module.exports=root.FormulaAudit;if(typeof document==='undefined')return;
let key='',definitions=[],stats=[];const all=()=>Array.from({length:49},(_,i)=>i+1),byZ=zs=>all().filter(n=>zs.includes(gz(n))),fmt=n=>String(n).padStart(2,'0'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function refreshRates(){for(const z of Object.keys(VF_ZOD_WV)){const r=run(DR,a=>gz(a.t)===z?all().filter(n=>VF_ZOD_WV[z].includes(gwv(n))):[]);VF_ZOD_WV_RATE[z]=r.n?100*r.rate:null;}for(const t of Object.keys(VF_TAIL_NUMS)){const r=run(DR,a=>a.t%10===+t?Object.values(VF_TAIL_NUMS[t]).flat():[]);VF_TAIL_RATE[t]=r.n?100*r.rate:null;}for(const g of Object.keys(VF_GROUP_NEXT)){const r=run(DR,a=>VF_GROUPS[g].includes(a.t)?Object.values(VF_GROUP_NEXT[g]).flat():[]);VF_GROUP_RATE[g]=r.n?100*r.rate:null;}}
function build(){const k=CUR_LOT+'|'+DR.map(r=>r.p+':'+r.d+':'+r.n+':'+r.t+':'+r.drop).join('|')+'|'+JSON.stringify([VF_ZOD_WV,VF_TAIL_NUMS,VF_GROUP_NEXT,VF_MATH_FORMULAS.map(f=>f.desc)]);if(k===key)return;key=k;definitions=[];for(const mf of VF_MATH_FORMULAS){const target=scope(mf);definitions.push({id:mf.id,label:'运算 '+mf.id+' · '+mf.cat,title:mf.desc,description:mf.desc,action:'track',...target,unresolved:!target,make:(a,prefix)=>{if(!target||mf.needsHistory&&prefix.length<mf.needsHistory)return [];const v=mf.fn(a,prefix);if(v==null)return [];const f={tail:n=>n%10===+v,ping_tail:n=>n%10===+v,zodiac:n=>gz(n)===v,family:n=>gfam(n)===v,he:n=>ghe(n)===v,head:n=>Math.floor(n/10)===+v}[mf.predict];return f?all().filter(f):[];}});}
for(const f of VF_KILL_ZOD_FORMULAS)definitions.push({label:'杀码 '+f.id,title:f.desc,description:f.desc,action:'exclude',make:a=>{if(Accuracy142.day(a)<'2026-02-17'||Accuracy142.day(a)>'2026-12-30')return [];const v=f.fn(a);return v==null?[]:byZ([ZOD_ORDER[(v-1)%12]]);}});
definitions.push({label:'落球第6位杀肖',action:'exclude',make:a=>byZ([gz((a.drop||a.n)[5])])},{label:'正码最大／最小杀肖',action:'exclude',make:a=>byZ([gz(Math.min(...a.n)),gz(Math.max(...a.n))])},{label:'梅花易数',make:a=>calcMeihuaForPeriod(a.p)?.predNums||[]},{label:'中间号码参考（7码排序中位尾数±3）',make:a=>{const ns=a.n.concat(a.t).sort((x,y)=>x-y),m=ns[3];const tails=Array.from({length:7},(_,i)=>(m%10+i-3+10)%10);return all().filter(n=>tails.includes(n%10));}});
for(const [field,label] of [['afterOne','一减'],['afterTwo','二减'],['afterThree','三减'],['finalPool','三减二加最终']])definitions.push({label,make:(a,prefix,i)=>calcFilterStrategyAt(i)?.[field]||[]});
for(const f of VF_NUM_RULES){if((f.watchPeriods||1)!==1)continue;definitions.push({label:'号码关联 '+f.id+' · '+f.desc,make:a=>{const ns=f.teOnly?[a.t]:a.n.concat(a.t),trigger=f.teTail?f.teTail.includes(a.t%10):(f.trigger||[]).some(n=>ns.includes(n));if(!trigger)return [];return [...(f.watch||[]),...all().filter(n=>(f.watchTail||[]).includes(n%10))];}});}
const clean=Accuracy142.cohort(DR).rows;
stats=definitions.map(d=>run(clean,d.make,d.action||'track',d.game||'te',d.position??null));}
const scopeLabel=d=>d.unresolved?'目标未定义':d.position!=null?'档案第'+(d.position+1)+'位正码':d.game==='normal'?'六正码任一':'特码';
function latestMath(period){build();return definitions.flatMap((d,i)=>{const event=d.id&&stats[i].events.find(e=>e.target===period);return event?[{label:d.title,scope:scopeLabel(d)+' · '+event.pool.join('、'),event}]:[];});}
function panel(){build();const last=DR.at(-1);if(!last)return '';let html='<section class="card"><h3>验证公式 · '+esc(LOTTERIES[CUR_LOT].name)+'</h3><p class="muted">依据'+periodLabel160(last.p)+'期 → 预测'+periodLabel160(nextRecordPeriod160(last))+'期；上期复盘为'+(DR.length>1?periodLabel160(DR.at(-2).p):'—')+'→'+periodLabel160(last.p)+'。准确率按每期当时数据重算。</p>';const families=[['运算公式',d=>d.label.startsWith('运算 ')],['杀码公式',d=>d.label.startsWith('杀码 ')],['其它规律',d=>!/^运算 |^杀码 /.test(d.label)]];for(const [name,accept] of families){const ids=definitions.map((d,i)=>accept(d)?i:-1).filter(i=>i>=0);html+='<details class="formula-family"><summary><b>'+name+' · '+ids.length+'条</b>（展开）</summary>';for(const i of ids){const d=definitions[i],s=stats[i],previous=s.events.find(e=>e.target===last.p);let pool=[];try{pool=[...new Set(d.make(last,DR,DR.length-1))].filter(n=>n>=1&&n<=49);}catch(_){}html+='<article class="formula-signal '+(s.n&&s.rate>=s.baseline?'signal-good':'signal-warn')+'"><b>'+esc(d.title||d.label)+'</b> <small>'+scopeLabel(d)+'</small><p><strong class="'+(previous?(previous.success?'good':'bad'):'warn')+'">'+(previous?(previous.success?'✓ 核对第'+periodLabel160(last.p)+'期：准':'✗ 核对第'+periodLabel160(last.p)+'期：错'):'核对第'+periodLabel160(last.p)+'期：未触发')+'</strong> · <b>准确率 '+(s.n?(100*s.rate).toFixed(1)+'%（'+s.h+'/'+s.n+'）':'暂无样本')+'</b></p><div>'+(d.action==='exclude'?'排除：':'推荐：')+(pool.length?(typeof CandidateDisplay!=='undefined'?CandidateDisplay.summary(pool):pool.map(fmt).join('、')):(d.unresolved?'原规则的目标或运算方向待确认':'本期未触发／输入不足'))+'</div>'+(d.position==null&&!d.unresolved?PracticalActions.buttons(pool,d.game==='normal'?'z3':'te','原公式·'+(d.title||d.label),d.action||'track'):'')+'<details><summary>历史核对／基准</summary><p>同范围随机基准 '+(s.n?(100*s.baseline).toFixed(1)+'%':'—')+'；历史描述不代表已证明预测优势。</p>'+s.events.slice(-8).reverse().map(e=>'<span style="margin:4px;color:'+(e.success?'#176b44':'#b22')+'">'+e.source+'→'+e.target+' '+(e.success?'准':'错')+'</span>').join('')+'</details></article>';}html+='</details>';}return html+'</section>';}
function family(type){build();const last=DR.at(-1),rows=[];let indices=[];const prefixes={math_formulas:'运算 ',kill_zod:'杀码 ',drop_order:'落球',meihua:'梅花',filter:'减',num_rules:'号码关联 '};
if(type==='drop_order')indices=definitions.map((d,i)=>/落球|正码最大/.test(d.label)?i:-1).filter(i=>i>=0);
else if(type==='filter')indices=definitions.map((d,i)=>/一减|二减|三减/.test(d.label)?i:-1).filter(i=>i>=0);
else if(prefixes[type])indices=definitions.map((d,i)=>d.label.startsWith(prefixes[type])?i:-1).filter(i=>i>=0);
let total={n:0,h:0};const grouped=new Map();for(const i of indices){const d=definitions[i],s=stats[i];total.n+=s.n;total.h+=s.h;for(const e of s.events)grouped.set(e.target,(grouped.get(e.target)??true)&&e.success);let pool=[];try{pool=d.make(last,DR,DR.length-1);}catch(_){}if(pool.length)rows.push({label:d.title||d.label,pool,game:d.game==='normal'?'z3':'te',action:d.action,positional:d.position!=null});}
const make={zod_to_tezod:a=>byZ(VF_ZOD_TO_TEZOD[gz(a.t)]||[]),zod_wv:a=>all().filter(n=>(VF_ZOD_WV[gz(a.t)]||[]).includes(gwv(n))),tail_nums:a=>Object.values(VF_TAIL_NUMS[a.t%10]||{}).flat(),group:a=>{const g=Object.keys(VF_GROUPS).find(g=>VF_GROUPS[g].includes(a.t));return Object.values(VF_GROUP_NEXT[g]||{}).flat();}}[type];if(make){const s=run(DR,make);total={n:s.n,h:s.h};const pool=[...new Set(make(last))];if(pool.length)rows.push({label:'依据'+periodLabel160(last.p)+'期 特'+fmt(last.t)+' '+gz(last.t),pool});}return {stats:total,group:{n:grouped.size,h:[...grouped.values()].filter(Boolean).length},current:rows};}
root.FormulaAudit={run,scope,panel,refreshRates,family,latestMath};
})(typeof window==='undefined'?globalThis:window);
